import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getGameLevel, setGameLevel } from '../core/db';
import { awardStars } from '../core/engine';
import { isLegacyDevice } from '../core/legacyDevice';
import { focusFirst, useBackHandler } from '../core/nav';
import { sfx, speak, stopSpeaking } from '../core/speech';
import { isTVMode } from '../core/tv';
import type { MiniAppProps } from '../core/types';
import Gate from '../screens/parent/Gate';
import { Confetti, HelperAvatar } from '../ui/Art';
import {
  activateBirdAbility,
  BIRD_ROSTER,
  computeLiveXrayHint,
  computeNextRemoteAim,
  CONTINUOUS_PLAY_LIMIT_SEC,
  createInitialSimState,
  GRAVITY_WORLDS,
  GROUND_Y,
  highestUnlockedLevelIdx,
  launchBird,
  predictTrajectoryArc,
  SLING_BIRDS_LEVELS,
  SLING_X,
  SLING_Y,
  stepSlingPhysics,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type BirdType,
  type BlockSpec,
  type BoulderSpec,
  type GhostShotRecord,
  type GravityWorldId,
  type LiveXrayHint,
  type PigSpec,
  type RemoteAimDir,
  type SlingLevel,
  type SlingSimState,
} from './slingBirdsLogic';
import {
  buildLevelAudioBriefing,
  cleanForSpeech,
  getBirdMechanicId,
  planLevelEntryExplainer,
  WORLD_EXPLAINERS,
  type MechanicExplainer,
  type MechanicExplainerId,
  type WorldExplainer,
} from './slingBirdsExplainers';

/* ==================== GENTLE PROCEDURAL PHYSICS AUDIO ==================== */

let physAudioCtx: AudioContext | null = null;
function playPhysTone(
  freqStart: number,
  freqEnd: number,
  dur: number,
  type: OscillatorType = 'triangle',
  vol = 0.15
) {
  try {
    if (typeof window === 'undefined') return;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    if (!physAudioCtx) physAudioCtx = new Ctor();
    if (physAudioCtx.state === 'suspended') void physAudioCtx.resume();
    const t0 = physAudioCtx.currentTime;
    const osc = physAudioCtx.createOscillator();
    const gain = physAudioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t0 + dur);
    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(physAudioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.04);
  } catch {
    // ignore in headless / restricted audio contexts
  }
}

const slingSfx = {
  stretch: (val: number) => {
    playPhysTone(165 + val * 1.9, 185 + val * 2.1, 0.055, 'triangle', 0.085);
  },
  sweetSpot: () => {
    playPhysTone(560, 880, 0.09, 'sine', 0.13);
  },
  launch: () => {
    playPhysTone(190, 520, 0.18, 'triangle', 0.18);
    playPhysTone(320, 140, 0.24, 'sine', 0.12);
  },
  power: () => {
    playPhysTone(480, 960, 0.16, 'triangle', 0.18);
  },
  boom: () => {
    playPhysTone(145, 36, 0.38, 'sawtooth', 0.2);
    playPhysTone(95, 28, 0.42, 'triangle', 0.22);
  },
  pop: () => {
    playPhysTone(380, 880, 0.14, 'sine', 0.18);
  },
};

/* ==================== 30-MINUTE CONTINUOUS PLAY PERSISTENCE ==================== */

interface StoredPlayTimer {
  usedSec: number;
  lastActiveAt: number;
  dayKey: string;
}

function todayString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function loadContinuousPlaySeconds(profileId: string, nowMs = Date.now()): number {
  try {
    const raw = localStorage.getItem(`rlw.slingBirds.timer.${profileId}`);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as StoredPlayTimer;
    if (!parsed || typeof parsed.usedSec !== 'number') return 0;
    // Reset only on a new day OR after a full 30-minute break away from Sling Birds
    if (parsed.dayKey !== todayString()) return 0;
    if (nowMs - (parsed.lastActiveAt || 0) >= CONTINUOUS_PLAY_LIMIT_SEC * 1000) return 0;
    return Math.max(0, Math.floor(parsed.usedSec));
  } catch {
    return 0;
  }
}

export function saveContinuousPlaySeconds(profileId: string, usedSec: number, nowMs = Date.now()) {
  try {
    const payload: StoredPlayTimer = {
      usedSec,
      lastActiveAt: nowMs,
      dayKey: todayString(),
    };
    localStorage.setItem(`rlw.slingBirds.timer.${profileId}`, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

function formatTimerMMSS(remainingSec: number): string {
  const clamped = Math.max(0, Math.floor(remainingSec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

/* ==================== SANDBOX BUILDER TOOLS ==================== */

type SandboxTool = 'wood' | 'ice' | 'stone' | 'tnt' | 'boulder' | 'pig';

function makeDefaultSandboxSpec(world: GravityWorldId, selectedBird: BirdType): {
  blocks: BlockSpec[];
  boulders: BoulderSpec[];
  pigs: PigSpec[];
  level: SlingLevel;
} {
  const blocks: BlockSpec[] = [
    { x: 640, y: 432, w: 20, h: 80, material: 'wood', isKeystone: true },
    { x: 740, y: 432, w: 20, h: 80, material: 'wood', isKeystone: true },
    { x: 690, y: 382, w: 130, h: 18, material: 'wood' },
    { x: 690, y: 356, w: 34, h: 34, material: 'tnt', isKeystone: true },
    { x: 655, y: 332, w: 18, h: 64, material: 'ice' },
    { x: 725, y: 332, w: 18, h: 64, material: 'ice' },
    { x: 690, y: 292, w: 96, h: 16, material: 'stone' },
  ];
  const boulders: BoulderSpec[] = [];
  const pigs: PigSpec[] = [{ x: 690, y: 454 }, { x: 690, y: 266, king: true }];
  return {
    blocks,
    boulders,
    pigs,
    level: buildSandboxLevel(world, selectedBird, blocks, boulders, pigs),
  };
}

function buildSandboxLevel(
  world: GravityWorldId,
  bird: BirdType,
  blocks: BlockSpec[],
  boulders: BoulderSpec[],
  pigs: PigSpec[]
): SlingLevel {
  return {
    id: 999,
    world,
    title: '🧪 Physics Sandbox & Tower Builder',
    birds: [bird, bird, bird, bird, bird, bird],
    blocks,
    boulders,
    pigs: pigs.length > 0 ? pigs : [{ x: 700, y: 454 }],
    recommendedAngle: [35, 50],
    recommendedPower: [75, 95],
    tip: 'Tap on the right side of the field to stack blocks, TNT & piggies, switch Planet Gravity, and fire!',
    xrayWhy: 'Experiment with Earth, Moon, and Heavy Volcano gravity to see how the parabola changes!',
  };
}

/* ==================== 2D CANVAS DRAWING HELPERS ==================== */

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.max(0, Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5));
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawBirdCharacter(
  ctx: CanvasRenderingContext2D,
  birdType: BirdType,
  x: number,
  y: number,
  radius: number,
  angle: number,
  isEggBomb?: boolean,
  fuseActive?: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  if (isEggBomb) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 0.85, radius * 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  const meta = BIRD_ROSTER[birdType];

  if (birdType === 'chuck') {
    // Sleek Yellow Triangle Speedster!
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -radius * 1.15);
    ctx.lineTo(radius * 1.12, radius * 0.95);
    ctx.lineTo(-radius * 1.05, radius * 0.95);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // White belly patch
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(2, radius * 0.45, radius * 0.48, Math.PI, 0);
    ctx.fill();
  } else {
    // Round / Oval Feathered Body
    ctx.fillStyle = fuseActive ? '#dc2626' : meta.color;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    if (birdType === 'matilda') {
      ctx.ellipse(0, 0, radius * 0.92, radius * 1.12, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();

    // Belly
    ctx.fillStyle = meta.bellyColor;
    ctx.beginPath();
    ctx.arc(radius * 0.14, radius * 0.34, radius * 0.54, 0, Math.PI);
    ctx.fill();

    // Crest / Fuse Feather
    if (birdType === 'bomb') {
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -radius);
      ctx.lineTo(3, -radius - 9);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(3, -radius - 10, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = meta.color;
      ctx.beginPath();
      ctx.ellipse(-2, -radius - 3, 5, 3, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Eyes
  const eyeX = radius * 0.28;
  const eyeY = -radius * 0.14;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(eyeX - 4, eyeY, 4.3, 0, Math.PI * 2);
  ctx.arc(eyeX + 4.5, eyeY, 4.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(eyeX - 2.8, eyeY, 2, 0, Math.PI * 2);
  ctx.arc(eyeX + 5.5, eyeY, 2, 0, Math.PI * 2);
  ctx.fill();

  // Determined Eyebrows
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = birdType === 'terence' ? 3.5 : 2.3;
  ctx.beginPath();
  ctx.moveTo(eyeX - 9, eyeY - 6);
  ctx.lineTo(eyeX, eyeY - 3);
  ctx.lineTo(eyeX + 9, eyeY - 6);
  ctx.stroke();

  // Beak (Hal gets a big striped toucan boomerang beak!)
  ctx.fillStyle = '#f97316';
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (birdType === 'hal') {
    ctx.moveTo(radius * 0.55, -2);
    ctx.quadraticCurveTo(radius * 1.75, -4, radius * 1.55, 7);
    ctx.lineTo(radius * 0.5, 6);
    ctx.closePath();
  } else {
    ctx.moveTo(radius * 0.62, -1);
    ctx.lineTo(radius * 1.18, 3);
    ctx.lineTo(radius * 0.62, 7);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawPiggyCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  helmet: boolean,
  king: boolean,
  hpRatio: number
) {
  ctx.save();
  ctx.translate(x, y);

  // Cute Piggy Ears
  ctx.fillStyle = '#4ade80';
  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-radius * 0.68, -radius * 0.68, radius * 0.28, 0, Math.PI * 2);
  ctx.arc(radius * 0.68, -radius * 0.68, radius * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Main Green Body
  ctx.fillStyle = '#4ade80';
  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Helmet or King Crown!
  if (helmet) {
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -2, radius * 1.04, Math.PI * 1.05, Math.PI * 1.95);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (king) {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -radius + 2);
    ctx.lineTo(-14, -radius - 12);
    ctx.lineTo(-5, -radius - 5);
    ctx.lineTo(0, -radius - 15);
    ctx.lineTo(5, -radius - 5);
    ctx.lineTo(14, -radius - 12);
    ctx.lineTo(12, -radius + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Eyes (surprised O-eyes when damaged!)
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-radius * 0.42, -radius * 0.12, radius * 0.24, 0, Math.PI * 2);
  ctx.arc(radius * 0.42, -radius * 0.12, radius * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(-radius * 0.4, -radius * 0.12, radius * 0.11, 0, Math.PI * 2);
  ctx.arc(radius * 0.4, -radius * 0.12, radius * 0.11, 0, Math.PI * 2);
  ctx.fill();

  // Snorty Oval Snout
  ctx.fillStyle = '#86efac';
  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(0, radius * 0.16, radius * 0.42, radius * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#14532d';
  ctx.beginPath();
  ctx.arc(-radius * 0.15, radius * 0.16, radius * 0.09, 0, Math.PI * 2);
  ctx.arc(radius * 0.15, radius * 0.16, radius * 0.09, 0, Math.PI * 2);
  ctx.fill();

  // Goofy grin (or worried O mouth if bruised!)
  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  if (hpRatio < 0.65) {
    ctx.arc(0, radius * 0.58, radius * 0.14, 0, Math.PI * 2);
  } else {
    ctx.arc(0, radius * 0.46, radius * 0.24, 0.2, Math.PI - 0.2);
  }
  ctx.stroke();

  ctx.restore();
}

function gradeColor(grade: GhostShotRecord['grade']): string {
  switch (grade) {
    case 'phenomenal':
      return '#22c55e';
    case 'good':
      return '#4ade80';
    case 'partial':
      return '#fbbf24';
    case 'overshot':
      return '#38bdf8';
    case 'undershot':
      return '#fb7185';
  }
}

/* ==================== MAIN COMPONENT ==================== */

export default function SlingBirds({ profile, theme, onExit, onComplete }: MiniAppProps) {
  const playerName = profile.name || 'Rowan';
  const companionName = theme.helper.name || 'Barnaby';
  const legacy = isLegacyDevice();
  // "pro" keys: the 72 Pro Missions replaced the original 24, so old progress must not unlock them.
  const levelStoreKey = `rlw.slingBirds.pro.level.${profile.id}`;
  const starsStoreKey = `rlw.slingBirds.pro.stars.${profile.id}`;

  const [levelIdx, setLevelIdx] = useState(() => {
    const saved = getGameLevel(levelStoreKey);
    let stars: Record<number, number> = {};
    try {
      stars = JSON.parse(localStorage.getItem(starsStoreKey) || '{}') || {};
    } catch {
      stars = {};
    }
    return Math.max(0, Math.min(highestUnlockedLevelIdx(stars), saved));
  });
  const [sandboxMode, setSandboxMode] = useState(false);
  const [sandboxWorld, setSandboxWorld] = useState<GravityWorldId>('meadow');
  const [sandboxBird, setSandboxBird] = useState<BirdType>('chuck');
  const [sandboxTool, setSandboxTool] = useState<SandboxTool>('wood');
  const [sandboxBlocks, setSandboxBlocks] = useState<BlockSpec[]>(
    () => makeDefaultSandboxSpec('meadow', 'chuck').blocks
  );
  const [sandboxBoulders, setSandboxBoulders] = useState<BoulderSpec[]>([]);
  const [sandboxPigs, setSandboxPigs] = useState<PigSpec[]>(
    () => makeDefaultSandboxSpec('meadow', 'chuck').pigs
  );

  const activeLevel: SlingLevel = useMemo(() => {
    if (sandboxMode) {
      return buildSandboxLevel(sandboxWorld, sandboxBird, sandboxBlocks, sandboxBoulders, sandboxPigs);
    }
    return SLING_BIRDS_LEVELS[levelIdx] || SLING_BIRDS_LEVELS[0];
  }, [sandboxMode, sandboxWorld, sandboxBird, sandboxBlocks, sandboxBoulders, sandboxPigs, levelIdx]);

  const worldMeta = useMemo(
    () => GRAVITY_WORLDS.find((w) => w.id === activeLevel.world) || GRAVITY_WORLDS[0],
    [activeLevel.world]
  );

  const [sim, setSim] = useState<SlingSimState>(() => createInitialSimState(activeLevel));
  const [angleDeg, setAngleDeg] = useState(42);
  const [powerPct, setPowerPct] = useState(86);
  const [isDraggingSling, setIsDraggingSling] = useState(false);
  const [xrayOn, setXrayOn] = useState(false);
  const [showLevelsModal, setShowLevelsModal] = useState(false);
  const [coachBanner, setCoachBanner] = useState<string>(activeLevel.tip);
  const [worldBriefing, setWorldBriefing] = useState<WorldExplainer | null>(null);
  const [newMechanicSpotlight, setNewMechanicSpotlight] = useState<MechanicExplainer | null>(null);

  const seenStoreKey = `rlw.slingBirds.pro.seen.${profile.id}`;
  const seenRef = useRef<{
    worlds: Set<GravityWorldId>;
    mechanics: Set<MechanicExplainerId>;
  } | null>(null);
  if (!seenRef.current) {
    let worlds: GravityWorldId[] = [];
    let mechanics: MechanicExplainerId[] = [];
    try {
      const parsed = JSON.parse(localStorage.getItem(seenStoreKey) || '{}') || {};
      if (Array.isArray(parsed.worlds)) worlds = parsed.worlds;
      if (Array.isArray(parsed.mechanics)) mechanics = parsed.mechanics;
    } catch {
      // ignore
    }
    seenRef.current = {
      worlds: new Set(worlds),
      mechanics: new Set(mechanics),
    };
  }

  const persistSeen = useCallback(() => {
    if (!seenRef.current) return;
    try {
      localStorage.setItem(
        seenStoreKey,
        JSON.stringify({
          worlds: Array.from(seenRef.current.worlds),
          mechanics: Array.from(seenRef.current.mechanics),
        })
      );
    } catch {
      // ignore
    }
  }, [seenStoreKey]);

  // Best stars per level (1..3)
  const [levelStars, setLevelStars] = useState<Record<number, number>>(() => {
    try {
      const raw = localStorage.getItem(starsStoreKey);
      return raw ? JSON.parse(raw) || {} : {};
    } catch {
      return {};
    }
  });

  // 30-Minute Continuous Play Adult Approval Timer!
  const [playSeconds, setPlaySeconds] = useState(() => loadContinuousPlaySeconds(profile.id));
  const [showAdultGate, setShowAdultGate] = useState(false);
  const fiveMinWarnedRef = useRef(false);

  const timeLocked = playSeconds >= CONTINUOUS_PLAY_LIMIT_SEC;
  const remainingSec = Math.max(0, CONTINUOUS_PLAY_LIMIT_SEC - playSeconds);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<SlingSimState>(sim);
  simRef.current = sim;
  const prevGhostCountRef = useRef(0);
  const prevPhaseRef = useRef<SlingSimState['phase']>('aiming');
  const prevPigsPoppedRef = useRef(0);
  const prevShakeRef = useRef(0);
  const lastAnnouncedLevelIdRef = useRef<number | null>(null);

  const unlockedIdx = useMemo(() => highestUnlockedLevelIdx(levelStars), [levelStars]);

  // Never sit on a locked mission (levels must be cleared in order)
  useEffect(() => {
    if (levelIdx > unlockedIdx) setLevelIdx(unlockedIdx);
  }, [levelIdx, unlockedIdx]);

  // Persist campaign level index
  useEffect(() => {
    if (!sandboxMode) {
      setGameLevel(levelStoreKey, levelIdx);
    }
  }, [levelIdx, levelStoreKey, sandboxMode]);

  // Stop speech cleanly on unmount
  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  // Continuous 30-minute timer tick (always active while in Sling Birds!)
  useEffect(() => {
    const id = setInterval(() => {
      if (document.hidden) return;
      setPlaySeconds((prev) => {
        if (prev >= CONTINUOUS_PLAY_LIMIT_SEC) return prev;
        const next = prev + 1;
        saveContinuousPlaySeconds(profile.id, next);
        const rem = CONTINUOUS_PLAY_LIMIT_SEC - next;
        if (rem === 300 && !fiveMinWarnedRef.current) {
          fiveMinWarnedRef.current = true;
          void speak('Five minutes left in Sling Birds before break time!');
        }
        if (next >= CONTINUOUS_PLAY_LIMIT_SEC) {
          stopSpeaking();
          void speak(
            `Thirty minutes of Sling Birds complete! Time to rest your eyes or ask a grown-up to approve more time!`
          );
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [profile.id]);

  // Detect TV mode (Chromecast / Google TV / .tv-mode stage) and track Aiming vs Tools Quick-Bar mode
  const [isTv, setIsTv] = useState(
    () =>
      typeof document !== 'undefined' &&
      (isTVMode() || document.documentElement.classList.contains('tv-mode'))
  );
  const [tvAimMode, setTvAimMode] = useState(true);
  const aimEnteredAtRef = useRef(0);
  const holdStateRef = useRef<{
    dir: RemoteAimDir | null;
    count: number;
    lastAt: number;
    pauseUntil: number;
  }>({ dir: null, count: 0, lastAt: 0, pauseUntil: 0 });

  useEffect(() => {
    const syncTv = () => {
      const next =
        isTVMode() || document.documentElement.classList.contains('tv-mode');
      setIsTv((prev) => (prev === next ? prev : next));
    };
    syncTv();
    window.addEventListener('resize', syncTv);
    return () => window.removeEventListener('resize', syncTv);
  }, []);

  const enterTvAimMode = useCallback(() => {
    aimEnteredAtRef.current = Date.now();
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setTvAimMode(true);
  }, []);

  const enterTvToolsMode = useCallback(() => {
    sfx.tap();
    if (typeof document !== 'undefined') {
      document.body.removeAttribute('data-nav-lock');
    }
    setTvAimMode(false);
    setTimeout(() => {
      if (typeof document === 'undefined') return;
      const btn = document.querySelector<HTMLElement>('[data-tv-quickbar-first]:not([disabled])');
      if (btn) btn.focus();
      else focusFirst();
    }, 30);
  }, []);

  // Lock TV spatial navigation ONLY when actively aiming/flying on canvas with no overlay or Tools Quick-Bar open
  const modalOpen =
    Boolean(worldBriefing) ||
    showLevelsModal ||
    timeLocked ||
    showAdultGate ||
    sim.phase === 'won' ||
    sim.phase === 'lost';
  const navLocked = !modalOpen && (!isTv || tvAimMode);
  useEffect(() => {
    if (navLocked) {
      document.body.setAttribute('data-nav-lock', '1');
    } else {
      document.body.removeAttribute('data-nav-lock');
    }
    return () => {
      document.body.removeAttribute('data-nav-lock');
    };
  }, [navLocked]);

  const handleDismissWorldBriefing = useCallback(() => {
    sfx.tap();
    setWorldBriefing(null);
    enterTvAimMode();
    if (!sandboxMode && !timeLocked && seenRef.current) {
      const followUp = planLevelEntryExplainer(
        activeLevel,
        seenRef.current.worlds,
        seenRef.current.mechanics,
        playerName
      );
      if (followUp.primaryNewMechanic && followUp.immediateSpeech) {
        for (const m of followUp.mechanicsToMarkSeen) {
          seenRef.current.mechanics.add(m);
        }
        persistSeen();
        setNewMechanicSpotlight(followUp.primaryNewMechanic);
        setCoachBanner(
          `🆕 ${followUp.primaryNewMechanic.title} — ${followUp.primaryNewMechanic.whyItMatters}`
        );
        void speak(followUp.immediateSpeech);
        return;
      }
    }
    stopSpeaking();
  }, [activeLevel, enterTvAimMode, persistSeen, playerName, sandboxMode, timeLocked]);

  const handleOpenWorldGuide = useCallback(() => {
    sfx.tap();
    const exp = WORLD_EXPLAINERS[activeLevel.world];
    setWorldBriefing(exp);
    void speak(cleanForSpeech(exp.spokenScript));
  }, [activeLevel.world]);

  const handleExplainLevel = useCallback(() => {
    sfx.tap();
    const speechText = buildLevelAudioBriefing(activeLevel);
    setCoachBanner(`🔊 ${activeLevel.tip} (${activeLevel.xrayWhy})`);
    void speak(speechText);
    if (isTv) enterTvAimMode();
  }, [activeLevel, enterTvAimMode, isTv]);

  const canStepOutToTvTools = isTv && tvAimMode && !modalOpen;

  useBackHandler(
    useCallback(() => {
      if (showAdultGate) {
        setShowAdultGate(false);
        return true;
      }
      if (worldBriefing) {
        handleDismissWorldBriefing();
        return true;
      }
      if (showLevelsModal) {
        setShowLevelsModal(false);
        enterTvAimMode();
        return true;
      }
      if (canStepOutToTvTools) {
        enterTvToolsMode();
        return true;
      }
      return false;
    }, [
      canStepOutToTvTools,
      enterTvAimMode,
      enterTvToolsMode,
      handleDismissWorldBriefing,
      showAdultGate,
      showLevelsModal,
      worldBriefing,
    ]),
    showAdultGate || showLevelsModal || Boolean(worldBriefing) || canStepOutToTvTools
  );

  // Reset simulation when activeLevel changes
  const resetSimulation = useCallback(
    (lvl: SlingLevel = activeLevel) => {
      const fresh = createInitialSimState(lvl);
      setSim(fresh);
      prevGhostCountRef.current = 0;
      prevPhaseRef.current = 'aiming';
      prevPigsPoppedRef.current = 0;
      prevShakeRef.current = 0;
      setCoachBanner(lvl.tip);
      setXrayOn(false);
      // Pre-set angle near middle or 42° so TV D-pad & beginners start comfortable
      setAngleDeg(42);
      setPowerPct(85);
      enterTvAimMode();
    },
    [activeLevel, enterTvAimMode]
  );

  useEffect(() => {
    resetSimulation(activeLevel);
  }, [activeLevel, resetSimulation]);

  // Automatic Audio Explainers at the start of every World & whenever a level requires something new!
  useEffect(() => {
    if (sandboxMode || timeLocked || !seenRef.current) return;
    if (lastAnnouncedLevelIdRef.current === activeLevel.id) return;
    lastAnnouncedLevelIdRef.current = activeLevel.id;

    const plan = planLevelEntryExplainer(
      activeLevel,
      seenRef.current.worlds,
      seenRef.current.mechanics,
      playerName
    );

    if (plan.shouldOpenWorldCard) {
      seenRef.current.worlds.add(activeLevel.world);
      for (const m of plan.mechanicsToMarkSeen) {
        seenRef.current.mechanics.add(m);
      }
      persistSeen();
      setWorldBriefing(plan.worldExplainer);
      setNewMechanicSpotlight(plan.primaryNewMechanic);
      if (plan.immediateSpeech) {
        void speak(plan.immediateSpeech);
      }
      return;
    }

    setWorldBriefing(null);
    setNewMechanicSpotlight(plan.primaryNewMechanic);
    if (plan.mechanicsToMarkSeen.length > 0) {
      for (const m of plan.mechanicsToMarkSeen) {
        seenRef.current.mechanics.add(m);
      }
      persistSeen();
    }
    if (plan.primaryNewMechanic) {
      setCoachBanner(
        `🆕 ${plan.primaryNewMechanic.title} — ${plan.primaryNewMechanic.whyItMatters}`
      );
    }
    if (plan.immediateSpeech) {
      void speak(plan.immediateSpeech);
    }
  }, [activeLevel, persistSeen, playerName, sandboxMode, timeLocked]);

  // 60fps Physics Loop (runs during 'flying' and 'settling', pauses if 30-min timeLocked!)
  useEffect(() => {
    if (timeLocked) return;
    if (sim.phase !== 'flying' && sim.phase !== 'settling') return;

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const elapsed = Math.min(0.05, Math.max(0.008, (now - lastTime) / 1000));
      lastTime = now;
      setSim((curr) => {
        if (curr.phase !== 'flying' && curr.phase !== 'settling') return curr;
        const next = stepSlingPhysics(curr, 1 / 60);
        return elapsed > 0.026 && (next.phase === 'flying' || next.phase === 'settling')
          ? stepSlingPhysics(next, 1 / 60)
          : next;
      });
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [sim.phase, timeLocked]);

  // Sound effects & Voice Coaching on Shot Settle / Pop / Explosion / Win / Loss!
  useEffect(() => {
    const poppedNow = sim.pigs.filter((p) => p.popped).length;
    if (poppedNow > prevPigsPoppedRef.current) {
      slingSfx.pop();
    }
    prevPigsPoppedRef.current = poppedNow;

    if (sim.shakeTimer > prevShakeRef.current + 0.08) {
      slingSfx.boom();
    }
    prevShakeRef.current = sim.shakeTimer;

    // New shot finished! Speak & display diagnostic coaching!
    if (sim.ghostShots.length > prevGhostCountRef.current) {
      prevGhostCountRef.current = sim.ghostShots.length;
      const latest = sim.ghostShots[sim.ghostShots.length - 1];
      if (xrayOn && sim.phase === 'aiming' && sim.queue.length > 0) {
        const nextHint = computeLiveXrayHint(sim);
        setCoachBanner(`${latest.badgeText} · ${nextHint.coachText}`);
      } else {
        setCoachBanner(latest.badgeText);
      }

      // In sandbox mode, replenish bird queue automatically so Rowan can test endlessly!
      if (sandboxMode && sim.phase !== 'won') {
        setSim((s) => ({
          ...s,
          phase: 'aiming',
          queue: [sandboxBird, sandboxBird, sandboxBird],
        }));
      }

      if (sim.phase !== 'won' && sim.phase !== 'lost') {
        if (latest.grade === 'phenomenal') sfx.star();
        else if (latest.grade === 'good') sfx.good();
        else sfx.soft();
        let nextBirdTip = '';
        const nextBird = sim.queue[0];
        if (
          !sandboxMode &&
          nextBird &&
          seenRef.current &&
          !seenRef.current.mechanics.has(getBirdMechanicId(nextBird))
        ) {
          const nb = BIRD_ROSTER[nextBird];
          nextBirdTip = ` Up next is ${nb.name}: ${cleanForSpeech(nb.powerTip)}`;
        }
        void speak(`${latest.coachSpeech}${nextBirdTip}`);
      }
    }

    // Level Won / Lost transitions
    if (sim.phase !== prevPhaseRef.current) {
      prevPhaseRef.current = sim.phase;
      if (sim.phase === 'won') {
        sfx.chest();
        const unused = sim.queue.length;
        const earnedStars = unused >= 2 ? 3 : unused >= 1 ? 2 : 1;
        if (!sandboxMode) {
          awardStars(profile.id, earnedStars + 2);
          setLevelStars((prev) => {
            const best = Math.max(prev[activeLevel.id] || 0, earnedStars);
            const next = { ...prev, [activeLevel.id]: best };
            try {
              localStorage.setItem(starsStoreKey, JSON.stringify(next));
            } catch {
              // ignore
            }
            return next;
          });
          setGameLevel(levelStoreKey, Math.min(SLING_BIRDS_LEVELS.length - 1, levelIdx + 1));
          onComplete?.({ correct: 1, total: 1 });
        }
        const latest = sim.ghostShots[sim.ghostShots.length - 1];
        const winSpeech = latest
          ? `${latest.coachSpeech} Level cleared with ${earnedStars} stars!`
          : `Hooray! All piggies popped — ${earnedStars} stars earned!`;
        void speak(winSpeech);
      } else if (sim.phase === 'lost' && !sandboxMode) {
        sfx.soft();
        const latest = sim.ghostShots[sim.ghostShots.length - 1];
        const tip = latest
          ? `${latest.coachSpeech} Tap Retry or X-Ray Hint to try a fresh angle!`
          : `Out of birds! Check your ghost trails and tap Retry!`;
        setCoachBanner(tip);
        void speak(tip);
      }
    }
  }, [
    sim,
    xrayOn,
    sandboxMode,
    sandboxBird,
    profile.id,
    activeLevel.id,
    starsStoreKey,
    levelStoreKey,
    levelIdx,
    onComplete,
  ]);

  // Live board-aware X-Ray physics guidance (recomputed only while aiming when X-Ray is active)
  const liveXray: LiveXrayHint | null = useMemo(
    () => (xrayOn && sim.phase === 'aiming' ? computeLiveXrayHint(sim) : null),
    [xrayOn, sim]
  );

  const aimStateRef = useRef({ angleDeg, powerPct, xrayOn });
  aimStateRef.current = { angleDeg, powerPct, xrayOn };

  const handleFireOrAbility = useCallback(() => {
    if (timeLocked) return;
    const cur = simRef.current;
    if (cur.phase === 'aiming' && cur.queue.length > 0) {
      slingSfx.launch();
      setSim((s) => launchBird(s, angleDeg, powerPct));
      if (isTv && !tvAimMode) enterTvAimMode();
    } else if (cur.phase === 'flying') {
      const res = activateBirdAbility(cur);
      if (res.triggered) {
        slingSfx.power();
        setSim(res.state);
      }
    }
  }, [angleDeg, enterTvAimMode, isTv, powerPct, timeLocked, tvAimMode]);

  const handleToggleXray = () => {
    sfx.star();
    const next = !xrayOn;
    setXrayOn(next);
    if (next) {
      const hint = computeLiveXrayHint(simRef.current);
      setCoachBanner(hint.coachText);
      void speak(hint.speechText);
    } else {
      setCoachBanner(activeLevel.tip);
    }
    if (isTv) enterTvAimMode();
  };

  // Keyboard & Chromecast TV Remote Natural "Pull-Back" D-Pad Aiming Controls
  useEffect(() => {
    if (!navLocked) return;
    const onKey = (e: KeyboardEvent) => {
      if (
        !isTv &&
        typeof document !== 'undefined' &&
        document.documentElement.classList.contains('tv-mode')
      ) {
        setIsTv(true);
      }

      let dir: RemoteAimDir | null = null;
      if (e.key === 'ArrowUp') dir = 'up';
      else if (e.key === 'ArrowDown') dir = 'down';
      else if (e.key === 'ArrowLeft') dir = 'left'; // Pull band backward = MORE power
      else if (e.key === 'ArrowRight') dir = 'right'; // Ease band forward = LESS power

      if (dir) {
        e.preventDefault();
        if (simRef.current.phase !== 'aiming') return;

        const now = Date.now();
        const hs = holdStateRef.current;
        const isHeldRepeat =
          e.repeat || (hs.dir === dir && now - hs.lastAt < 250);

        // Brief sweet-spot pause during held repeats so Rowan feels 45° / X-Ray center
        if (isHeldRepeat && now < hs.pauseUntil) {
          hs.lastAt = now;
          return;
        }

        const holdCount = isHeldRepeat ? hs.count + 1 : 0;
        hs.dir = dir;
        hs.count = holdCount;
        hs.lastAt = now;

        const res = computeNextRemoteAim({
          angleDeg: aimStateRef.current.angleDeg,
          powerPct: aimStateRef.current.powerPct,
          dir,
          holdCount,
          xrayOn: aimStateRef.current.xrayOn,
          recommendedAngle: liveXray?.angleRange ?? activeLevel.recommendedAngle,
          recommendedPower: liveXray?.powerRange ?? activeLevel.recommendedPower,
        });

        const changed =
          res.angleDeg !== aimStateRef.current.angleDeg ||
          res.powerPct !== aimStateRef.current.powerPct;
        aimStateRef.current.angleDeg = res.angleDeg;
        aimStateRef.current.powerPct = res.powerPct;
        setAngleDeg(res.angleDeg);
        setPowerPct(res.powerPct);

        if (res.hitSweetSpot) {
          hs.pauseUntil = now + 220;
          slingSfx.sweetSpot();
        } else if (changed) {
          slingSfx.stretch(
            dir === 'up' || dir === 'down' ? res.angleDeg : res.powerPct
          );
        }
        return;
      }

      if (
        e.key === 'Enter' ||
        e.key === ' ' ||
        e.key === 'Select' ||
        e.key === 'Accept' ||
        e.keyCode === 23
      ) {
        e.preventDefault();
        if (Date.now() - aimEnteredAtRef.current < 220) return;
        handleFireOrAbility();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    activeLevel.recommendedAngle,
    activeLevel.recommendedPower,
    handleFireOrAbility,
    isTv,
    liveXray,
    navLocked,
  ]);

  // Convert client mouse/touch coordinates to 1000x540 virtual canvas space
  const clientToWorld = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * WORLD_WIDTH,
      y: ((clientY - rect.top) / rect.height) * WORLD_HEIGHT,
    };
  };

  const updateSlingFromPullPoint = (wx: number, wy: number) => {
    // Drag backward from SLING_X, SLING_Y to stretch!
    let dx = SLING_X - wx;
    let dy = wy - SLING_Y;
    // Also allow tapping/dragging forward toward the protractor arc for easy 5-year-old aiming!
    if (dx < -18) {
      dx = wx - SLING_X;
      dy = SLING_Y - wy;
    }
    const dist = Math.max(12, Math.min(105, Math.hypot(dx, dy)));
    const rawDeg = (Math.atan2(dy, Math.max(6, dx)) * 180) / Math.PI;
    setAngleDeg(Math.round(Math.max(4, Math.min(82, rawDeg))));
    setPowerPct(Math.round(Math.max(20, Math.min(100, (dist / 100) * 100))));
  };

  const handleCanvasPointerDown = (clientX: number, clientY: number) => {
    if (timeLocked) return;
    const pt = clientToWorld(clientX, clientY);
    if (!pt) return;

    // Mid-air tap triggers bird superpower!
    if (sim.phase === 'flying') {
      handleFireOrAbility();
      return;
    }

    // In Sandbox Mode, tapping the right side (x > 420) places blocks / TNT / boulders / pigs!
    if (sandboxMode && sim.phase === 'aiming' && pt.x > 420 && pt.y < GROUND_Y - 8) {
      sfx.tap();
      const snapX = Math.round(pt.x / 10) * 10;
      const snapY = Math.min(GROUND_Y - 22, Math.round(pt.y / 10) * 10);
      if (sandboxTool === 'pig') {
        setSandboxPigs((prev) => [...prev, { x: snapX, y: Math.min(GROUND_Y - 16, snapY) }]);
      } else if (sandboxTool === 'boulder') {
        setSandboxBoulders((prev) => [...prev, { x: snapX, y: snapY, radius: 22 }]);
      } else if (sandboxTool === 'tnt') {
        setSandboxBlocks((prev) => [
          ...prev,
          { x: snapX, y: snapY, w: 36, h: 36, material: 'tnt', isKeystone: true },
        ]);
      } else {
        setSandboxBlocks((prev) => [
          ...prev,
          { x: snapX, y: snapY, w: 22, h: 76, material: sandboxTool },
        ]);
      }
      return;
    }

    if (sim.phase === 'aiming' && Math.hypot(pt.x - SLING_X, pt.y - SLING_Y) < 155) {
      setIsDraggingSling(true);
      updateSlingFromPullPoint(pt.x, pt.y);
    }
  };

  const handleCanvasPointerMove = (clientX: number, clientY: number) => {
    if (!isDraggingSling) return;
    const pt = clientToWorld(clientX, clientY);
    if (pt) updateSlingFromPullPoint(pt.x, pt.y);
  };

  const handleCanvasPointerUp = () => {
    if (!isDraggingSling) return;
    setIsDraggingSling(false);
    handleFireOrAbility();
  };

  /* ==================== 2D CANVAS RENDER PASS ==================== */

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Camera screen-shake on big explosions!
    if (sim.shakeTimer > 0) {
      const mag = sim.shakeTimer * 18;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // 1. Sky Gradient
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, worldMeta.skyTop);
    sky.addColorStop(1, worldMeta.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WORLD_WIDTH, GROUND_Y);

    // Planet-specific sky scenery
    if (worldMeta.id === 'moon' || worldMeta.id === 'comet') {
      ctx.fillStyle = '#f8fafc';
      for (let i = 0; i < 30; i++) {
        const sx = (i * 137 + 40) % 960;
        const sy = (i * 73 + 24) % 270;
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 3) + 1, 0, Math.PI * 2);
        ctx.fill();
      }
      if (worldMeta.id === 'moon') {
        // Earth in lunar sky!
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(850, 95, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(842, 88, 14, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Glowing icy comet tail across deep space
        const tail = ctx.createLinearGradient(620, 150, 920, 55);
        tail.addColorStop(0, 'rgba(165, 180, 252, 0)');
        tail.addColorStop(1, 'rgba(224, 242, 254, 0.55)');
        ctx.strokeStyle = tail;
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.moveTo(620, 150);
        ctx.lineTo(910, 58);
        ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(912, 58, 13, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (worldMeta.id === 'reef') {
      // Underwater sunbeams & bubbles
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      for (const bx of [180, 440, 720]) {
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx + 70, 0);
        ctx.lineTo(bx + 150, GROUND_Y);
        ctx.lineTo(bx + 40, GROUND_Y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 18; i++) {
        const bx = (i * 173 + 60) % 940;
        const by = (i * 89 + 40) % 390;
        ctx.beginPath();
        ctx.arc(bx, by, 4 + (i % 5) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (worldMeta.id === 'jupiter') {
      // Gas-giant cloud bands & Great Red Spot
      ctx.fillStyle = 'rgba(180, 83, 9, 0.18)';
      for (const by of [70, 155, 245, 330]) {
        ctx.fillRect(0, by, WORLD_WIDTH, 32);
      }
      ctx.fillStyle = 'rgba(220, 38, 38, 0.34)';
      ctx.beginPath();
      ctx.ellipse(810, 168, 56, 30, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (worldMeta.id === 'mars') {
      // Twin Martian moons Phobos & Deimos
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(820, 86, 16, 0, Math.PI * 2);
      ctx.arc(890, 118, 9, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      for (const cx of [210, 520, 810]) {
        ctx.beginPath();
        ctx.arc(cx, 88, 28, 0, Math.PI * 2);
        ctx.arc(cx + 26, 82, 34, 0, Math.PI * 2);
        ctx.arc(cx + 54, 90, 24, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Distant Rolling Hills
    ctx.fillStyle = worldMeta.hillColor;
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.quadraticCurveTo(240, 340, 500, GROUND_Y);
    ctx.quadraticCurveTo(760, 330, 1000, GROUND_Y);
    ctx.fill();
    ctx.globalAlpha = 1;

    // 2. Ground
    ctx.fillStyle = worldMeta.groundFill;
    ctx.fillRect(0, GROUND_Y, WORLD_WIDTH, WORLD_HEIGHT - GROUND_Y);
    ctx.fillStyle = worldMeta.groundTop;
    ctx.fillRect(0, GROUND_Y, WORLD_WIDTH, 11);

    // Sandbox Placement Zone Guide
    if (sandboxMode) {
      ctx.save();
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2;
      ctx.strokeRect(425, 90, 555, GROUND_Y - 96);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.fillRect(435, 98, 275, 26);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(`👆 Tap Here to Place: ${sandboxTool.toUpperCase()}`, 445, 116);
      ctx.restore();
    }

    // 3. Updraft Wind Zones
    for (const wz of sim.windZones) {
      const wg = ctx.createLinearGradient(0, wz.y + wz.h, 0, wz.y);
      wg.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
      wg.addColorStop(1, 'rgba(186, 230, 253, 0.06)');
      ctx.fillStyle = wg;
      ctx.fillRect(wz.x, wz.y, wz.w, wz.h);

      ctx.strokeStyle = 'rgba(186, 230, 253, 0.7)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([10, 10]);
      for (let k = 0; k < 3; k++) {
        const lx = wz.x + wz.w * (0.25 + k * 0.25);
        ctx.beginPath();
        ctx.moveTo(lx, wz.y + wz.h - 12);
        ctx.lineTo(lx, wz.y + 16);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.fillStyle = '#e0f2fe';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('💨 AIR LIFT', wz.x + 16, wz.y + wz.h - 8);
    }

    // 4. Bouncy Trampoline Pads
    for (const pad of sim.bouncePads) {
      ctx.save();
      ctx.translate(pad.x, pad.y);
      ctx.rotate(pad.angle ?? 0);
      ctx.fillStyle = '#d946ef';
      ctx.strokeStyle = '#fae8ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      drawRoundRect(ctx, -pad.w * 0.5, -8, pad.w, 16, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 5. Color-Coded Ghost Trails of Previous Shots!
    for (const gs of sim.ghostShots) {
      const col = gradeColor(gs.grade);
      if (gs.points.length > 1) {
        ctx.save();
        ctx.strokeStyle = col;
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 7]);
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.moveTo(gs.points[0].x, gs.points[0].y);
        for (let i = 1; i < gs.points.length; i++) {
          ctx.lineTo(gs.points[i].x, gs.points[i].y);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Angle + Power tag near mid-arc
        const mid = gs.points[Math.floor(gs.points.length * 0.42)];
        if (mid) {
          const tag = `#${gs.shotNumber}: ${gs.angleDeg}°·${gs.powerPct}%`;
          ctx.globalAlpha = 0.92;
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          drawRoundRect(ctx, mid.x - 38, mid.y - 24, 78, 20, 8);
          ctx.fill();
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.fillStyle = col;
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(tag, mid.x + 1, mid.y - 10);
        }

        // Impact / Miss Marker!
        if (gs.markerPoint) {
          const mp = gs.markerPoint;
          ctx.globalAlpha = 0.95;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(mp.x, mp.y, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          const sym =
            gs.grade === 'phenomenal' || gs.grade === 'good'
              ? '★'
              : gs.grade === 'partial'
              ? '!'
              : '✖';
          ctx.fillText(sym, mp.x, mp.y + 4);
        }
        ctx.restore();
      }
    }

    // 6. Rainbow Angle Protractor & Trajectory Preview around Slingshot!
    const protractorR = 96;
    ctx.save();
    // Low Laser Band (0-35 deg)
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.38)';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(SLING_X, SLING_Y, protractorR, (-35 * Math.PI) / 180, 0);
    ctx.stroke();
    // 45° Max-Distance Sweet Spot Band (35-55 deg)
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.5)';
    ctx.beginPath();
    ctx.arc(SLING_X, SLING_Y, protractorR, (-55 * Math.PI) / 180, (-35 * Math.PI) / 180);
    ctx.stroke();
    // Sky Lob Band (55-82 deg)
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.38)';
    ctx.beginPath();
    ctx.arc(SLING_X, SLING_Y, protractorR, (-82 * Math.PI) / 180, (-55 * Math.PI) / 180);
    ctx.stroke();

    // X-Ray Recommended Angle Wedge Highlight (uses live board-aware target angle!)
    if (xrayOn) {
      const [minA, maxA] = liveXray?.angleRange ?? activeLevel.recommendedAngle;
      ctx.fillStyle = 'rgba(34, 211, 238, 0.3)';
      ctx.beginPath();
      ctx.moveTo(SLING_X, SLING_Y);
      ctx.arc(SLING_X, SLING_Y, protractorR + 16, (-maxA * Math.PI) / 180, (-minA * Math.PI) / 180);
      ctx.closePath();
      ctx.fill();
    }

    // Degree tick labels (15°, 30°, 45°★, 60°, 75°)
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    for (const deg of [15, 30, 45, 60, 75]) {
      const rad = (-deg * Math.PI) / 180;
      const tx = SLING_X + Math.cos(rad) * (protractorR + 17);
      const ty = SLING_Y + Math.sin(rad) * (protractorR + 17) + 4;
      ctx.fillStyle = deg === 45 ? '#fde047' : 'rgba(255,255,255,0.85)';
      ctx.fillText(deg === 45 ? '45°★' : `${deg}°`, tx, ty);
    }

    // Adjustment Cue Badge from Last Missed Shot!
    const lastShot =
      sim.ghostShots.length > 0 ? sim.ghostShots[sim.ghostShots.length - 1] : null;
    if (sim.phase === 'aiming' && lastShot && lastShot.adjustmentCue !== 'great') {
      const cueLabel =
        lastShot.adjustmentCue === 'up_angle'
          ? '🔼 TILT ANGLE UP!'
          : lastShot.adjustmentCue === 'down_angle'
          ? '🔽 LOWER ANGLE!'
          : lastShot.adjustmentCue === 'more_power'
          ? '⚡ PULL MORE POWER!'
          : lastShot.adjustmentCue === 'less_power'
          ? '🪶 GENTLER POWER!'
          : '⚡ TAP MID-AIR FOR POWER!';
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      drawRoundRect(ctx, SLING_X - 75, SLING_Y - 148, 168, 25, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 11.5px sans-serif';
      ctx.fillText(cueLabel, SLING_X + 9, SLING_Y - 131);
    }
    ctx.restore();

    // Live X-Ray Physics Guide Curve (shows bounce skips, wind lifts, Egg Bomb drops & boomerangs!)
    if (xrayOn && liveXray && sim.phase === 'aiming' && liveXray.guideTrail.length > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.38)';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(liveXray.guideTrail[0].x, liveXray.guideTrail[0].y);
      for (let i = 1; i < liveXray.guideTrail.length; i++) {
        ctx.lineTo(liveXray.guideTrail[i].x, liveXray.guideTrail[i].y);
      }
      ctx.stroke();

      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 3.6;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.moveTo(liveXray.guideTrail[0].x, liveXray.guideTrail[0].y);
      for (let i = 1; i < liveXray.guideTrail.length; i++) {
        ctx.lineTo(liveXray.guideTrail[i].x, liveXray.guideTrail[i].y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Aim target pill near early arc so Rowan can match angle & power right away
      const badgePt =
        liveXray.guideTrail[Math.min(5, Math.floor(liveXray.guideTrail.length * 0.3))];
      if (badgePt) {
        const bx = Math.max(230, Math.min(720, badgePt.x));
        const by = Math.max(66, Math.min(GROUND_Y - 40, badgePt.y - 22));
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        ctx.beginPath();
        drawRoundRect(ctx, bx - 74, by - 14, 148, 24, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#67e8f9';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          `🔍 AIM ${liveXray.bestAngleDeg}° · ${liveXray.bestPowerPct}%`,
          bx,
          by + 2
        );
      }
      ctx.restore();
    }

    // Live Dotted Trajectory Arc while Aiming!
    if (sim.phase === 'aiming' && sim.queue.length > 0) {
      const arcPts = predictTrajectoryArc(angleDeg, powerPct, sim.gravityScale, 18, sim.drag);
      for (let i = 0; i < arcPts.length; i++) {
        const pt = arcPts[i];
        const r = Math.max(2.4, 6.2 - i * 0.2);
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#fde047';
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      if (arcPts.length > 0) {
        const tip = arcPts[arcPts.length - 1];
        ctx.save();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 11, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 7. Wooden Y-Slingshot Back Fork + Queued Birds Waiting on Grass
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 3;
    // Main post
    ctx.beginPath();
    drawRoundRect(ctx, SLING_X - 8, SLING_Y + 8, 16, GROUND_Y - SLING_Y - 6, 6);
    ctx.fill();
    ctx.stroke();
    // Back fork prong
    ctx.beginPath();
    ctx.moveTo(SLING_X + 2, SLING_Y + 14);
    ctx.lineTo(SLING_X + 15, SLING_Y - 14);
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#78350f';
    ctx.stroke();

    // Waiting birds on the grass behind the slingshot
    const waitingBirds = sim.phase === 'aiming' ? sim.queue.slice(1) : sim.queue;
    for (let i = 0; i < waitingBirds.length; i++) {
      const bt = waitingBirds[i];
      const r = Math.min(18, BIRD_ROSTER[bt].radius);
      const wx = Math.max(22, SLING_X - 44 - i * 34);
      const wy = GROUND_Y - r;
      drawBirdCharacter(ctx, bt, wx, wy, r, 0);
    }

    // Loaded Bird in Slingshot Pouch + Taut Elastic Bands!
    if (sim.phase === 'aiming' && sim.queue.length > 0) {
      const loadedType = sim.queue[0];
      const pullDist = (powerPct / 100) * 68;
      const rad = (angleDeg * Math.PI) / 180;
      const bx = SLING_X - Math.cos(rad) * pullDist;
      const by = SLING_Y + Math.sin(rad) * pullDist;

      // TV Remote Active Slingshot Focus Ring & Pull-Back Compass Cue
      if (isTv && tvAimMode) {
        ctx.save();
        const birdR = BIRD_ROSTER[loadedType].radius;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(bx, by, birdR + 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('▲', bx, by - birdR - 14);
        ctx.fillText('▼', bx, by + birdR + 22);
        ctx.fillText('◀', bx - birdR - 16, by + 4);
        ctx.restore();
      }

      // Back elastic band
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(SLING_X + 13, SLING_Y - 10);
      ctx.lineTo(bx, by);
      ctx.stroke();

      drawBirdCharacter(ctx, loadedType, bx, by, BIRD_ROSTER[loadedType].radius, -rad);

      // Front elastic band + leather pouch
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(SLING_X - 11, SLING_Y - 10);
      ctx.lineTo(bx, by);
      ctx.stroke();

      // Live Angle & Power Pill right beside slingshot
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.beginPath();
      drawRoundRect(ctx, SLING_X - 58, GROUND_Y + 14, 126, 26, 10);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`📐 ${angleDeg}° · ⚡ ${powerPct}%`, SLING_X + 5, GROUND_Y + 32);
    }

    // Front Slingshot Fork Prong
    ctx.beginPath();
    ctx.moveTo(SLING_X - 2, SLING_Y + 14);
    ctx.lineTo(SLING_X - 13, SLING_Y - 14);
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#92400e';
    ctx.stroke();

    // 8. Golden Egg Collectible!
    if (sim.goldenEgg && !sim.goldenEgg.collected) {
      ctx.save();
      ctx.translate(sim.goldenEgg.x, sim.goldenEgg.y);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 9. Blocks, Ramps, Seesaw Levers, Pendulums, TNT & Boulders!
    for (const b of sim.blocks) {
      // Pendulum Rope & Anchor
      if (b.ropeAnchor && !b.ropeAnchor.cut) {
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(b.ropeAnchor.x, b.ropeAnchor.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(b.ropeAnchor.x, b.ropeAnchor.y, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Seesaw Fulcrum Triangle underneath pivot plank
      if (b.isPivot) {
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(b.pivotX, b.pivotY + 4);
        ctx.lineTo(b.pivotX - 20, GROUND_Y);
        ctx.lineTo(b.pivotX + 20, GROUND_Y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);

      if (b.shape === 'circle') {
        // Rolling / Swinging Stone Boulder
        ctx.fillStyle = '#64748b';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Crater shading so rotation is visible!
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.arc(-b.radius * 0.3, -b.radius * 0.25, b.radius * 0.32, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const hw = b.w * 0.5;
        const hh = b.h * 0.5;
        if (b.material === 'ice') {
          ctx.fillStyle = 'rgba(125, 211, 252, 0.78)';
          ctx.strokeStyle = '#e0f2fe';
        } else if (b.material === 'wood') {
          ctx.fillStyle = '#d97706';
          ctx.strokeStyle = '#78350f';
        } else if (b.material === 'stone') {
          ctx.fillStyle = '#64748b';
          ctx.strokeStyle = '#334155';
        } else if (b.material === 'tnt') {
          ctx.fillStyle = '#dc2626';
          ctx.strokeStyle = '#fef08a';
        } else {
          ctx.fillStyle = b.isPivot ? '#eab308' : '#475569';
          ctx.strokeStyle = '#cbd5e1';
        }

        ctx.lineWidth = 2.2;
        ctx.beginPath();
        drawRoundRect(ctx, -hw, -hh, b.w, b.h, 4);
        ctx.fill();
        ctx.stroke();

        if (b.material === 'tnt') {
          ctx.fillStyle = '#fef08a';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('TNT', 0, 4);
        }

        // Progressive damage cracks!
        const hpRatio = b.hp / b.maxHp;
        if (!b.isStatic && !b.isPivot && hpRatio < 0.72) {
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-hw * 0.4, -hh * 0.5);
          ctx.lineTo(0, 0);
          ctx.lineTo(hw * 0.35, hh * 0.45);
          if (hpRatio < 0.4) {
            ctx.moveTo(hw * 0.3, -hh * 0.4);
            ctx.lineTo(-hw * 0.2, hh * 0.3);
          }
          ctx.stroke();
        }

        // Engineer X-Ray Keystone Highlight + Load Arrow!
        if (xrayOn && b.isKeystone) {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3.5;
          ctx.strokeRect(-hw - 3, -hh - 3, b.w + 6, b.h + 6);
        }
      }
      ctx.restore();

      if (xrayOn && b.isKeystone) {
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🎯 WEAK SPOT', b.x, b.y - b.h * 0.5 - 8);
      }
    }

    // 10. Silly Green Piggies!
    for (const pig of sim.pigs) {
      if (pig.popped) continue;
      drawPiggyCharacter(
        ctx,
        pig.x,
        pig.y,
        pig.radius,
        pig.helmet,
        pig.king,
        pig.hp / pig.maxHp
      );
    }

    // 10b. Live X-Ray Target Reticle & Mid-Air Superpower Star Marker!
    if (xrayOn && liveXray && sim.phase === 'aiming') {
      if (liveXray.targetPoint) {
        const tp = liveXray.targetPoint;
        ctx.save();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, 28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        drawRoundRect(ctx, tp.x - 42, tp.y - 48, 84, 20, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#67e8f9';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🎯 TARGET', tp.x, tp.y - 34);
        ctx.restore();
      }

      if (liveXray.abilityTapPoint) {
        const ap = liveXray.abilityTapPoint;
        const tapVerb = isTv ? 'OK' : 'TAP';
        const pillText = `⭐ ${tapVerb}: ${ap.label}!`;
        const px = Math.max(110, Math.min(WORLD_WIDTH - 110, ap.x));
        const py = Math.max(54, Math.min(GROUND_Y - 50, ap.y));

        ctx.save();
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ap.x, ap.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('★', ap.x, ap.y + 4.5);

        ctx.fillStyle = 'rgba(234, 88, 12, 0.95)';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        drawRoundRect(ctx, px - 78, py - 38, 156, 23, 11);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11.5px sans-serif';
        ctx.fillText(pillText, px, py - 22);
        ctx.restore();
      }
    }

    // 11. Active Flying Projectiles + In-Flight Breadcrumb Dots!
    for (const p of sim.projectiles) {
      if (p.trail.length > 1) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        for (let i = 0; i < p.trail.length; i++) {
          ctx.beginPath();
          ctx.arc(p.trail[i].x, p.trail[i].y, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (!p.done) {
        drawBirdCharacter(
          ctx,
          p.birdType,
          p.x,
          p.y,
          p.radius,
          p.angle,
          p.isEggBomb,
          p.bombFuseSec !== null
        );
      }
    }

    // 12. Visual Bursts, Explosions & Floating Score / Physics Labels!
    for (const burst of sim.bursts) {
      const t = Math.min(1, burst.age / burst.duration);
      ctx.save();
      ctx.globalAlpha = 1 - t;
      if (burst.kind === 'explosion' || burst.kind === 'shockwave') {
        ctx.strokeStyle = burst.color;
        ctx.lineWidth = 6 * (1 - t);
        ctx.beginPath();
        ctx.arc(burst.x, burst.y, burst.radius * (0.35 + 0.65 * t), 0, Math.PI * 2);
        ctx.stroke();
        if (burst.kind === 'explosion') {
          ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
          ctx.fill();
        }
      } else {
        ctx.fillStyle = burst.color;
        for (let k = 0; k < 6; k++) {
          const ang = (k * Math.PI) / 3;
          const dist = burst.radius * t;
          ctx.beginPath();
          ctx.arc(
            burst.x + Math.cos(ang) * dist,
            burst.y + Math.sin(ang) * dist,
            4.5 * (1 - t * 0.5),
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }
      if (burst.text) {
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3;
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        const ty = burst.y - 16 - t * 28;
        ctx.strokeText(burst.text, burst.x, ty);
        ctx.fillText(burst.text, burst.x, ty);
      }
      ctx.restore();
    }

    // 13. On-Canvas Mid-Air Superpower Prompt & TV Remote D-Pad Compass HUD!
    const primaryProj = sim.projectiles[0];
    const canActivatePower =
      sim.phase === 'flying' &&
      primaryProj &&
      !primaryProj.done &&
      !primaryProj.usedAbility &&
      !primaryProj.hasCollided &&
      primaryProj.birdType !== 'terence';

    if (canActivatePower && primaryProj) {
      const powerLabel = isTv
        ? `⚡ PRESS OK FOR ${BIRD_ROSTER[primaryProj.birdType].powerName.toUpperCase()}!`
        : `⚡ TAP SCREEN: ${BIRD_ROSTER[primaryProj.birdType].powerName.toUpperCase()}!`;
      ctx.save();
      ctx.fillStyle = 'rgba(234, 88, 12, 0.94)';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      drawRoundRect(ctx, WORLD_WIDTH * 0.5 - 200, 14, 400, 32, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(powerLabel, WORLD_WIDTH * 0.5, 35);
      ctx.restore();
    } else if (isTv && sim.phase === 'aiming' && sim.queue.length > 0) {
      ctx.save();
      const hudText = tvAimMode
        ? `🎯 D-PAD:  ▲▼ Tilt (${angleDeg}°)  ·  ◀ Pull Harder (${powerPct}%) ▶  ·  OK = Launch  ·  Back = Tools`
        : '🛠️ TOOLS MENU — Use D-Pad + OK on the right panel (or pick 🎯 Aim Slingshot)';
      ctx.fillStyle = tvAimMode ? 'rgba(15, 23, 42, 0.84)' : 'rgba(30, 64, 175, 0.9)';
      ctx.strokeStyle = tvAimMode ? '#fde047' : '#93c5fd';
      ctx.lineWidth = 2;
      ctx.beginPath();
      drawRoundRect(ctx, 16, 12, 576, 28, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 12.5px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(hudText, 28, 30);
      ctx.restore();
    }

    ctx.restore();
  }, [
    sim,
    angleDeg,
    powerPct,
    xrayOn,
    liveXray,
    worldMeta,
    activeLevel,
    sandboxMode,
    sandboxTool,
    isTv,
    tvAimMode,
  ]);

  const currentLoadedBird = sim.queue[0] ? BIRD_ROSTER[sim.queue[0]] : null;
  const lastGhost =
    sim.ghostShots.length > 0 ? sim.ghostShots[sim.ghostShots.length - 1] : null;
  const wonStars = sim.queue.length >= 2 ? 3 : sim.queue.length >= 1 ? 2 : 1;

  return (
    <div
      className={`screen sling-birds-screen theme-${theme.id}`}
    >
      {sim.phase === 'won' && !legacy && <Confetti />}

      {/* Top Bar with 30-Minute Continuous Play Timer */}
      <header className="topbar sling-topbar" style={{ width: '100%', marginBottom: '6px' }}>
        <button className="back" onClick={onExit} aria-label="Back to Games Island">
          ⬅
        </button>
        <div style={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
          <h2 style={{ margin: 0, fontSize: '21px', fontWeight: 900, color: '#ffffff' }}>
            🐦 Sling Birds: Angles &amp; Physics Lab
          </h2>
          <span style={{ fontSize: '12.5px', color: '#fef08a', fontWeight: 700 }}>
            {activeLevel.title} · {worldMeta.badge} {worldMeta.gravityLabel} · Score: {sim.score}
          </span>
        </div>
        <div className="row align-center gap-6" style={{ flexWrap: 'wrap' }}>
          {/* Mandatory 30-Minute Continuous Play Timer Badge */}
          <span
            aria-label={`Play time remaining before adult check: ${formatTimerMMSS(remainingSec)}`}
            style={{
              background: remainingSec <= 300 ? '#f59e0b' : 'rgba(15, 23, 42, 0.72)',
              color: remainingSec <= 300 ? '#0f172a' : '#bae6fd',
              border: remainingSec <= 300 ? '2px solid #ffffff' : '1.5px solid #38bdf8',
              fontSize: '13px',
              fontWeight: 900,
              padding: '4px 11px',
              borderRadius: '999px',
            }}
          >
            ⏳ {formatTimerMMSS(remainingSec)}
          </span>
          <button
            type="button"
            className="chip-btn"
            style={{ padding: '5px 12px', fontSize: '12.5px' }}
            onClick={() => setSandboxMode((v) => !v)}
          >
            {sandboxMode ? `🎯 Back to ${SLING_BIRDS_LEVELS.length} Missions` : '🧪 Sandbox Builder'}
          </button>
          {!sandboxMode && (
            <>
              <button
                type="button"
                className="chip-btn"
                style={{ padding: '5px 12px', fontSize: '12.5px' }}
                onClick={handleOpenWorldGuide}
                aria-label="World Guide"
              >
                🌍 World Guide
              </button>
              <button
                type="button"
                className="chip-btn"
                style={{ padding: '5px 12px', fontSize: '12.5px' }}
                onClick={() => setShowLevelsModal(true)}
              >
                📋 Levels ({levelIdx + 1}/{SLING_BIRDS_LEVELS.length})
              </button>
            </>
          )}
        </div>
      </header>

      {/* World Gravity Selector OR Sandbox Builder Toolbar */}
      {!sandboxMode ? (
        <div
          className="row justify-center align-center gap-6 sling-world-bar"
          style={{ flexWrap: 'wrap', marginBottom: '6px' }}
          role="group"
          aria-label="Gravity Worlds"
        >
          {GRAVITY_WORLDS.map((w) => {
            const isActive = activeLevel.world === w.id;
            const worldLvls = SLING_BIRDS_LEVELS.filter((l) => l.world === w.id);
            const clearedCnt = worldLvls.filter((l) => (levelStars[l.id] || 0) > 0).length;
            const firstIdx = SLING_BIRDS_LEVELS.findIndex((l) => l.world === w.id);
            const worldLocked = firstIdx > unlockedIdx;
            return (
              <button
                key={w.id}
                type="button"
                className="chip-btn"
                aria-pressed={isActive}
                aria-disabled={worldLocked}
                aria-label={worldLocked ? `${w.name} is locked. Finish the missions before it first.` : undefined}
                onClick={() => {
                  if (worldLocked) {
                    sfx.soft();
                    void speak(`${w.name} is locked! Finish the missions before it first.`);
                    return;
                  }
                  if (firstIdx >= 0) {
                    sfx.tap();
                    // Jump to the furthest unlocked mission in this world
                    let target = firstIdx;
                    SLING_BIRDS_LEVELS.forEach((l, i) => {
                      if (l.world === w.id && i <= unlockedIdx) target = i;
                    });
                    setLevelIdx(target);
                  }
                }}
                style={{
                  padding: '4px 12px',
                  fontSize: '12.5px',
                  fontWeight: 800,
                  opacity: worldLocked ? 0.55 : 1,
                  background: isActive ? w.accent : 'rgba(15, 23, 42, 0.62)',
                  color: isActive ? '#0f172a' : '#f8fafc',
                  border: isActive ? '2px solid #ffffff' : `2px solid ${w.accent}`,
                }}
              >
                {worldLocked ? '🔒' : w.badge} {w.name} · {w.gravityScale}×G ({clearedCnt}/{worldLvls.length})
              </button>
            );
          })}
        </div>
      ) : (
        <div
          className="row justify-center align-center gap-6 sling-world-bar sling-sandbox-bar"
          style={{
            flexWrap: 'wrap',
            marginBottom: '6px',
            background: 'rgba(15, 23, 42, 0.78)',
            padding: '6px 10px',
            borderRadius: '16px',
          }}
        >
          {GRAVITY_WORLDS.filter((w) => w.id !== 'machines').map((w) => (
            <button
              key={`sb-w-${w.id}`}
              type="button"
              className="chip-btn"
              onClick={() => {
                sfx.tap();
                setSandboxWorld(w.id);
                const exp = WORLD_EXPLAINERS[w.id];
                void speak(cleanForSpeech(`${exp.whatIsDifferent} ${exp.whyItMatters}`));
              }}
              style={{
                padding: '3px 10px',
                fontSize: '12px',
                background: sandboxWorld === w.id ? w.accent : '#1e293b',
                color: sandboxWorld === w.id ? '#0f172a' : '#ffffff',
              }}
            >
              {w.badge} {w.gravityScale}×G
            </button>
          ))}
          {(Object.keys(BIRD_ROSTER) as BirdType[]).map((bt) => (
            <button
              key={`sb-b-${bt}`}
              type="button"
              className="chip-btn"
              onClick={() => setSandboxBird(bt)}
              style={{
                padding: '3px 9px',
                fontSize: '12px',
                background: sandboxBird === bt ? '#fde047' : '#334155',
                color: sandboxBird === bt ? '#0f172a' : '#ffffff',
              }}
            >
              🐦 {BIRD_ROSTER[bt].name}
            </button>
          ))}
          {(
            [
              { k: 'wood', l: '🪵 Wood' },
              { k: 'ice', l: '🧊 Ice' },
              { k: 'stone', l: '🪨 Stone' },
              { k: 'tnt', l: '🧨 TNT' },
              { k: 'boulder', l: '⚪ Boulder' },
              { k: 'pig', l: '🐷 Piggy' },
            ] as { k: SandboxTool; l: string }[]
          ).map((t) => (
            <button
              key={`sb-t-${t.k}`}
              type="button"
              className="chip-btn"
              onClick={() => setSandboxTool(t.k)}
              style={{
                padding: '3px 9px',
                fontSize: '12px',
                background: sandboxTool === t.k ? '#38bdf8' : '#1e293b',
                color: sandboxTool === t.k ? '#0f172a' : '#e2e8f0',
              }}
            >
              {t.l}
            </button>
          ))}
          <button
            type="button"
            className="chip-btn"
            style={{ padding: '3px 10px', fontSize: '12px', background: '#dc2626', color: '#fff' }}
            onClick={() => {
              setSandboxBlocks([]);
              setSandboxBoulders([]);
              setSandboxPigs([{ x: 720, y: 454 }]);
            }}
          >
            🧹 Clear Field
          </button>
        </div>
      )}

      <div className="sling-main-deck">
        {/* Interactive 2D Physics Stage Canvas */}
        <div
          className="sling-canvas-wrap"
          style={{
            borderRadius: '22px',
            overflow: 'hidden',
            border: `4px solid ${worldMeta.accent}`,
            boxShadow: '0 10px 28px rgba(0,0,0,0.42)',
            background: '#0f172a',
            touchAction: 'none',
          }}
        >
          <canvas
            ref={canvasRef}
            width={WORLD_WIDTH}
            height={WORLD_HEIGHT}
            aria-label={`Sling Birds physics field for ${activeLevel.title}`}
            style={{ width: '100%', height: 'auto', display: 'block', cursor: 'crosshair' }}
            onMouseDown={(e) => handleCanvasPointerDown(e.clientX, e.clientY)}
            onMouseMove={(e) => handleCanvasPointerMove(e.clientX, e.clientY)}
            onMouseUp={handleCanvasPointerUp}
            onMouseLeave={() => {
              if (isDraggingSling) setIsDraggingSling(false);
            }}
            onTouchStart={(e) => {
              const t = e.touches[0];
              if (t) handleCanvasPointerDown(t.clientX, t.clientY);
            }}
            onTouchMove={(e) => {
              const t = e.touches[0];
              if (t) handleCanvasPointerMove(t.clientX, t.clientY);
            }}
            onTouchEnd={handleCanvasPointerUp}
          />
        </div>

        <div className="sling-side-panel">
          {/* Touch & TV Remote Aiming + Launch + X-Ray Control Deck */}
          <div
            className="row justify-between align-center sling-controls-card"
            style={{
              padding: '8px 12px',
              background: 'rgba(15, 23, 42, 0.86)',
              borderRadius: '18px',
              border:
                isTv && !tvAimMode
                  ? '2.5px solid #fde047'
                  : '2px solid rgba(255,255,255,0.2)',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <div
              className="sling-tv-remote-hint"
              style={
                !tvAimMode
                  ? {
                      background: 'rgba(253, 224, 71, 0.2)',
                      borderColor: '#fde047',
                      color: '#fef08a',
                    }
                  : undefined
              }
            >
              {tvAimMode ? (
                <>
                  🎯 <b>Aiming:</b> ▲▼ Tilt · ◀ Pull Harder · ▶ Gentler · <b>OK</b> Launch ·{' '}
                  <b>Back</b> = Tools
                </>
              ) : (
                <>
                  🛠️ <b>Tools Menu:</b> Choose with D-Pad + <b>OK</b> · Press <b>Back</b> again to
                  Exit
                </>
              )}
            </div>

            {/* 10-Foot TV Digital Angle & Power Gauges (shown in .tv-mode instead of touch +/- buttons) */}
            <div className="sling-tv-gauges">
              <div className="sling-tv-gauge-pill">
                <span style={{ fontSize: '18px', fontWeight: 900, color: '#fde047' }}>
                  📐 {angleDeg}° {angleDeg >= 42 && angleDeg <= 48 ? '⭐' : ''}
                </span>
                <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#cbd5e1' }}>
                  ▲ Higher · ▼ Lower
                </span>
              </div>
              <div className="sling-tv-gauge-pill">
                <span style={{ fontSize: '18px', fontWeight: 900, color: '#38bdf8' }}>
                  ⚡ {powerPct}%
                </span>
                <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#cbd5e1' }}>
                  ◀ Pull Harder · ▶ Ease
                </span>
              </div>
            </div>

            {/* Touch-only +/-5° and +/-10% Dials (hidden in .tv-mode to eliminate remote clutter) */}
            <div className="row align-center gap-10 sling-touch-dials" style={{ flexWrap: 'wrap' }}>
              <div className="row align-center gap-6">
                <button
                  type="button"
                  className="btn"
                  style={{ padding: '7px 12px', fontSize: '14px', borderRadius: '14px' }}
                  onClick={() => setAngleDeg((a) => Math.max(4, a - 5))}
                  disabled={sim.phase !== 'aiming'}
                  aria-label="Decrease angle"
                >
                  🔽 -5°
                </button>
                <span style={{ fontSize: '14px', fontWeight: 900, color: '#fde047', minWidth: '92px' }}>
                  📐 {angleDeg}° {angleDeg >= 42 && angleDeg <= 48 ? '⭐' : ''}
                </span>
                <button
                  type="button"
                  className="btn"
                  style={{ padding: '7px 12px', fontSize: '14px', borderRadius: '14px' }}
                  onClick={() => setAngleDeg((a) => Math.min(82, a + 5))}
                  disabled={sim.phase !== 'aiming'}
                  aria-label="Increase angle"
                >
                  🔼 +5°
                </button>
              </div>

              <div className="row align-center gap-6">
                <button
                  type="button"
                  className="btn"
                  style={{ padding: '7px 12px', fontSize: '14px', borderRadius: '14px' }}
                  onClick={() => setPowerPct((p) => Math.max(20, p - 10))}
                  disabled={sim.phase !== 'aiming'}
                  aria-label="Decrease power"
                >
                  ➖
                </button>
                <span style={{ fontSize: '14px', fontWeight: 900, color: '#38bdf8', minWidth: '88px' }}>
                  ⚡ {powerPct}%
                </span>
                <button
                  type="button"
                  className="btn"
                  style={{ padding: '7px 12px', fontSize: '14px', borderRadius: '14px' }}
                  onClick={() => setPowerPct((p) => Math.min(100, p + 10))}
                  disabled={sim.phase !== 'aiming'}
                  aria-label="Increase power"
                >
                  ➕
                </button>
              </div>
            </div>

            {/* Primary Launch / TV Quick-Bar Actions: Aim Slingshot + Launch + X-Ray + Reset + Exit */}
            <div className="row align-center gap-8" style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                type="button"
                className="btn sling-tv-only"
                data-tv-quickbar-first=""
                data-autofocus={!tvAimMode && !modalOpen ? '' : undefined}
                aria-pressed={tvAimMode}
                onClick={() => {
                  sfx.tap();
                  enterTvAimMode();
                }}
                style={{
                  padding: '8px 13px',
                  fontSize: '13.5px',
                  fontWeight: 900,
                  borderRadius: '15px',
                  background: !tvAimMode ? '#fde047' : '#334155',
                  color: !tvAimMode ? '#0f172a' : '#f8fafc',
                }}
              >
                🎯 Aim Slingshot
              </button>
              <button
                type="button"
                className="btn primary"
                onClick={handleFireOrAbility}
                disabled={
                  timeLocked ||
                  (sim.phase !== 'aiming' && sim.phase !== 'flying') ||
                  (sim.phase === 'aiming' && sim.queue.length === 0)
                }
                style={{
                  padding: '9px 18px',
                  fontSize: '15px',
                  fontWeight: 900,
                  borderRadius: '18px',
                  background: sim.phase === 'flying' ? '#f97316' : undefined,
                }}
              >
                {sim.phase === 'flying'
                  ? '⚡ TAP BIRD POWER!'
                  : `🚀 Launch ${currentLoadedBird ? currentLoadedBird.name : 'Bird'}!`}
              </button>
              <button
                type="button"
                className="btn"
                onClick={handleToggleXray}
                aria-pressed={xrayOn}
                style={{
                  padding: '8px 13px',
                  fontSize: '13.5px',
                  fontWeight: 800,
                  borderRadius: '15px',
                  background: xrayOn ? '#fde047' : undefined,
                  color: xrayOn ? '#0f172a' : undefined,
                }}
              >
                🔍 X-Ray Hint
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  sfx.tap();
                  resetSimulation();
                }}
                style={{ padding: '8px 13px', fontSize: '13.5px', fontWeight: 800, borderRadius: '15px' }}
              >
                ↺ Reset
              </button>
              <button
                type="button"
                className="btn sling-tv-only"
                onClick={onExit}
                aria-label="Exit to Games Island"
                style={{
                  padding: '8px 13px',
                  fontSize: '13.5px',
                  fontWeight: 800,
                  borderRadius: '15px',
                  background: '#475569',
                  color: '#f8fafc',
                }}
              >
                🚪 Exit
              </button>
            </div>
          </div>

          {/* Companion Voice & Visual Shot-Comparison Coach Card */}
          <div
            className="sling-coach-card"
            style={{
              background: 'rgba(255, 255, 255, 0.96)',
              borderRadius: '18px',
              border: `3px solid ${lastGhost ? gradeColor(lastGhost.grade) : '#10b981'}`,
              padding: '10px 14px',
              color: '#0f172a',
              textAlign: 'left',
              boxShadow: '0 6px 16px rgba(0,0,0,0.22)',
            }}
          >
            <div className="row align-center gap-10" style={{ justifyContent: 'flex-start', flexWrap: 'wrap' }}>
              <HelperAvatar
                theme={theme}
                size={44}
                mood={
                  sim.phase === 'won' || lastGhost?.grade === 'phenomenal'
                    ? 'cheer'
                    : 'talking'
                }
              />
              <div style={{ flex: 1, minWidth: '200px' }}>
                <div style={{ fontSize: '13px', fontWeight: 900, color: '#047857' }}>
                  {companionName}’s Physics Coach
                  {currentLoadedBird
                    ? ` · Up Next: ${currentLoadedBird.name} (${currentLoadedBird.powerName} — ${currentLoadedBird.bestAgainst})`
                    : ''}
                </div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#1e293b', marginTop: '2px' }}>
                  {coachBanner}
                </div>
                {newMechanicSpotlight && !sandboxMode && (
                  <div
                    style={{
                      marginTop: '6px',
                      padding: '6px 10px',
                      borderRadius: '12px',
                      background: '#fef3c7',
                      border: '2px solid #f59e0b',
                      fontSize: '12.5px',
                      fontWeight: 800,
                      color: '#78350f',
                    }}
                  >
                    {newMechanicSpotlight.badge} <b>New in This Mission — {newMechanicSpotlight.title}</b>{' '}
                    <span>What changed: {newMechanicSpotlight.whatIsDifferent}</span>{' '}
                    <span>Why it matters: {newMechanicSpotlight.whyItMatters}</span>
                  </div>
                )}
              </div>
              <button
                type="button"
                className="btn"
                onClick={handleExplainLevel}
                aria-label="Explain Level"
                style={{
                  padding: '7px 13px',
                  fontSize: '13px',
                  fontWeight: 900,
                  borderRadius: '14px',
                  background: '#0284c7',
                  color: '#ffffff',
                }}
              >
                🔊 Explain Level
              </button>
            </div>

            {/* Shot-by-Shot Visual Comparison Chips (Shows Rowan which attempts did well vs. missed!) */}
            {sim.ghostShots.length > 0 && (
              <div
                className="row align-center gap-6"
                style={{ justifyContent: 'flex-start', flexWrap: 'wrap', marginTop: '8px' }}
              >
                <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#475569' }}>
                  📊 Your Shots:
                </span>
                {sim.ghostShots.map((gs) => {
                  const col = gradeColor(gs.grade);
                  const icon =
                    gs.grade === 'phenomenal'
                      ? '🌟'
                      : gs.grade === 'good'
                      ? '👍'
                      : gs.grade === 'partial'
                      ? '🔨'
                      : gs.grade === 'overshot'
                      ? '🚀 Over'
                      : '↘️ Short';
                  return (
                    <button
                      key={`gs-chip-${gs.shotNumber}`}
                      type="button"
                      onClick={() => {
                        // Tapping any past shot reloads its angle & power so Rowan can tweak from it!
                        sfx.tap();
                        setAngleDeg(gs.angleDeg);
                        setPowerPct(gs.powerPct);
                        if (isTv) enterTvAimMode();
                      }}
                      title="Tap to copy this shot's angle & power"
                      style={{
                        background: '#0f172a',
                        color: col,
                        border: `2px solid ${col}`,
                        borderRadius: '999px',
                        padding: '2px 10px',
                        fontSize: '12px',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      #{gs.shotNumber}: {gs.angleDeg}° · {gs.powerPct}% ({icon})
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* WORLD START SCIENCE & AUDIO BRIEFING OVERLAY */}
      {worldBriefing && !sandboxMode && !timeLocked && (
        <div
          className="overlay"
          style={{ zIndex: 94 }}
          role="dialog"
          aria-label="World physics briefing"
        >
          <div
            className="card sling-dark-card"
            style={{
              maxWidth: '510px',
              padding: '24px',
              textAlign: 'center',
              borderRadius: '28px',
              background: 'linear-gradient(155deg, #0f172a, #1e293b)',
              border: `4px solid ${worldMeta.accent}`,
              color: '#f8fafc',
            }}
          >
            <div style={{ fontSize: '52px', lineHeight: 1.1, marginBottom: '6px' }}>
              {worldMeta.badge}
            </div>
            <h1 style={{ fontSize: '22px', margin: '0 0 8px', color: worldMeta.accent }}>
              {worldBriefing.headline}
            </h1>
            <div
              style={{
                display: 'inline-block',
                padding: '4px 12px',
                borderRadius: '999px',
                background: 'rgba(255,255,255,0.12)',
                fontSize: '13px',
                fontWeight: 900,
                color: '#fde047',
                marginBottom: '12px',
              }}
            >
              {worldMeta.gravityLabel}
              {worldMeta.drag ? ' · Underwater Drag Active!' : ''}
            </div>

            <div
              style={{
                textAlign: 'left',
                background: 'rgba(15, 23, 42, 0.72)',
                borderRadius: '16px',
                padding: '12px 14px',
                marginBottom: '10px',
                border: '1.5px solid rgba(255,255,255,0.18)',
              }}
            >
              <div style={{ fontSize: '12.5px', fontWeight: 900, color: '#38bdf8' }}>
                🔭 WHAT IS DIFFERENT HERE:
              </div>
              <div style={{ fontSize: '14.5px', fontWeight: 700, marginTop: '3px', lineHeight: 1.35 }}>
                {worldBriefing.whatIsDifferent}
              </div>
            </div>

            <div
              style={{
                textAlign: 'left',
                background: 'rgba(15, 23, 42, 0.72)',
                borderRadius: '16px',
                padding: '12px 14px',
                marginBottom: '16px',
                border: `1.5px solid ${worldMeta.accent}`,
              }}
            >
              <div style={{ fontSize: '12.5px', fontWeight: 900, color: '#4ade80' }}>
                🎯 WHY IT MATTERS FOR YOUR SHOTS:
              </div>
              <div style={{ fontSize: '14.5px', fontWeight: 700, marginTop: '3px', lineHeight: 1.35 }}>
                {worldBriefing.whyItMatters}
              </div>
            </div>

            <div className="row justify-center gap-10" style={{ flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn primary big"
                data-autofocus
                onClick={handleDismissWorldBriefing}
              >
                🚀 Let’s Play!
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  sfx.tap();
                  void speak(cleanForSpeech(worldBriefing.spokenScript));
                }}
              >
                🔊 Hear Again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WIN OVERLAY */}
      {sim.phase === 'won' && !sandboxMode && (
        <div className="overlay" style={{ zIndex: 90 }}>
          <div
            className="card"
            style={{
              maxWidth: '460px',
              padding: '24px',
              textAlign: 'center',
              background: 'linear-gradient(145deg, #ffffff, #ecfdf5)',
              borderRadius: '28px',
              border: '5px solid #22c55e',
              color: '#0f172a',
            }}
          >
            <div style={{ fontSize: '46px', marginBottom: '4px' }}>
              {'⭐'.repeat(wonStars)}
            </div>
            <h1 style={{ fontSize: '24px', margin: '0 0 6px', color: '#15803d' }}>
              Fortress Toppled!
            </h1>
            <p style={{ fontSize: '14.5px', margin: '0 0 10px', color: '#334155', fontWeight: 700 }}>
              Score: <b>{sim.score.toLocaleString()}</b>
              {sim.queue.length > 0
                ? ` (includes +${(sim.queue.length * 10000).toLocaleString()} unused bird bonus!)`
                : ''}
            </p>
            {lastGhost && (
              <p
                style={{
                  fontSize: '13px',
                  background: '#dcfce7',
                  color: '#166534',
                  padding: '8px 12px',
                  borderRadius: '14px',
                  fontWeight: 800,
                  marginBottom: '14px',
                }}
              >
                🎯 Winning Shot: {lastGhost.angleDeg}° at {lastGhost.powerPct}% power!
              </p>
            )}
            <div className="row justify-center gap-10" style={{ flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn primary big"
                data-autofocus
                onClick={() =>
                  setLevelIdx((idx) => Math.min(idx + 1, SLING_BIRDS_LEVELS.length - 1))
                }
              >
                Next Mission ▶
              </button>
              <button type="button" className="btn" onClick={() => resetSimulation()}>
                ↺ Replay
              </button>
              <button type="button" className="btn" onClick={onExit}>
                🗺️ Games Island
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TRY AGAIN OVERLAY */}
      {sim.phase === 'lost' && !sandboxMode && (
        <div className="overlay" style={{ zIndex: 90 }}>
          <div
            className="card"
            style={{
              maxWidth: '450px',
              padding: '24px',
              textAlign: 'center',
              background: '#fffbeb',
              borderRadius: '28px',
              border: '4px solid #f59e0b',
              color: '#0f172a',
            }}
          >
            <div style={{ fontSize: '44px', marginBottom: '4px' }}>🐷📐</div>
            <h2 style={{ margin: '0 0 8px', color: '#b45309' }}>Almost Toppled!</h2>
            <p style={{ fontSize: '14px', color: '#334155', fontWeight: 700, marginBottom: '14px' }}>
              {lastGhost ? lastGhost.coachSpeech : activeLevel.xrayWhy}
            </p>
            <div className="row justify-center gap-10" style={{ flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn primary big"
                data-autofocus
                onClick={() => resetSimulation()}
              >
                🔄 Try Again!
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  resetSimulation();
                  setXrayOn(true);
                }}
              >
                🔍 Retry with X-Ray
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LEVELS MODAL */}
      {showLevelsModal && (
        <div
          className="overlay"
          style={{ zIndex: 92 }}
          onClick={() => {
            setShowLevelsModal(false);
            enterTvAimMode();
          }}
        >
          <div
            className="card sling-dark-card"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '620px',
              maxHeight: '84vh',
              overflowY: 'auto',
              padding: '20px',
              borderRadius: '24px',
              background: '#1e293b',
              color: '#f8fafc',
            }}
          >
            <div className="row justify-between align-center" style={{ marginBottom: '10px' }}>
              <h2 style={{ margin: 0, fontSize: '20px', color: '#fde047' }}>
                📋 Sling Birds Pro Missions ({SLING_BIRDS_LEVELS.length} Levels · {GRAVITY_WORLDS.length} Worlds)
              </h2>
              <button
                type="button"
                className="btn mini"
                onClick={() => {
                  setShowLevelsModal(false);
                  enterTvAimMode();
                }}
              >
                ✕
              </button>
            </div>
            {GRAVITY_WORLDS.map((w) => {
              const lvls = SLING_BIRDS_LEVELS.filter((l) => l.world === w.id);
              return (
                <div key={`mod-${w.id}`} style={{ marginBottom: '14px', textAlign: 'left' }}>
                  <div style={{ fontSize: '13.5px', fontWeight: 900, color: w.accent, marginBottom: '6px' }}>
                    {w.badge} {w.name} ({w.gravityLabel}) — {w.scienceLesson}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {lvls.map((lv) => {
                      const idx = SLING_BIRDS_LEVELS.findIndex((x) => x.id === lv.id);
                      const isCur = idx === levelIdx;
                      const st = levelStars[lv.id] || 0;
                      const locked = idx > unlockedIdx;
                      return (
                        <button
                          key={lv.id}
                          type="button"
                          className="btn"
                          data-autofocus={isCur ? '' : undefined}
                          aria-disabled={locked}
                          aria-label={locked ? `Mission ${lv.id} locked` : `Mission ${lv.id}`}
                          onClick={() => {
                            if (locked) {
                              void speak(`Mission ${lv.id} is locked! Finish mission ${lv.id - 1} first.`);
                              return;
                            }
                            setLevelIdx(idx);
                            setShowLevelsModal(false);
                            enterTvAimMode();
                          }}
                          style={{
                            opacity: locked ? 0.5 : 1,
                            padding: '6px 12px',
                            borderRadius: '14px',
                            fontSize: '13px',
                            background: isCur ? '#fde047' : st > 0 ? '#065f46' : '#334155',
                            color: isCur ? '#0f172a' : '#ffffff',
                          }}
                        >
                          <b>#{lv.id}</b> {locked ? '🔒' : st > 0 ? '⭐'.repeat(st) : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MANDATORY 30-MINUTE CONTINUOUS PLAY ADULT APPROVAL LOCK & GATE */}
      {timeLocked && !showAdultGate && (
        <div
          className="overlay lock-screen"
          style={{ zIndex: 110 }}
          role="alertdialog"
          aria-label="30 minute Sling Birds break timer"
        >
          <div
            className="card"
            style={{
              maxWidth: '470px',
              padding: '26px',
              textAlign: 'center',
              borderRadius: '28px',
            }}
          >
            <div style={{ fontSize: '56px', marginBottom: '6px' }}>⏰🐦</div>
            <h1 style={{ fontSize: '25px', margin: '0 0 8px' }}>30-Minute Sling Break!</h1>
            <p style={{ fontSize: '15px', margin: '0 0 18px', lineHeight: 1.4 }}>
              Awesome physics experimenting, {playerName}! You’ve played Sling Birds for{' '}
              <b>30 minutes</b> straight. Time to rest your eyes or ask a grown-up to approve 30
              more minutes!
            </p>
            <div className="row justify-center gap-10" style={{ flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn primary"
                data-autofocus
                onClick={() => setShowAdultGate(true)}
              >
                🔒 Grown-Up Approve (+30 mins)
              </button>
              <button type="button" className="btn" onClick={onExit}>
                🗺️ Back to Games Island
              </button>
            </div>
          </div>
        </div>
      )}

      {showAdultGate && (
        <Gate
          onPass={() => {
            saveContinuousPlaySeconds(profile.id, 0);
            setPlaySeconds(0);
            fiveMinWarnedRef.current = false;
            setShowAdultGate(false);
            sfx.good();
            void speak('Approved! Enjoy thirty more minutes of Sling Birds!');
          }}
          onCancel={() => setShowAdultGate(false)}
        />
      )}
    </div>
  );
}
