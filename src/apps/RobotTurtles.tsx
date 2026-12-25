import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getGameLevel, setGameLevel } from '../core/db';
import { awardStars } from '../core/engine';
import { useBackHandler } from '../core/nav';
import { isTVMode } from '../core/tv';
import { sfx, speak, stopSpeaking } from '../core/speech';
import type { MiniAppProps } from '../core/types';
import { Confetti, HelperAvatar } from '../ui/Art';
import {
  COMMAND_META,
  coordKey,
  getAvailableCommands,
  getNextHintDetails,
  ROBOT_TURTLES_DIFFICULTIES,
  ROBOT_TURTLES_LEVELS,
  simulateProgram,
  type Direction,
  type NextHintDetails,
  type RobotTurtlesDifficulty,
  type SimulationFrame,
  type TurtleCommand,
} from './robotTurtlesLogic';

function dirToDeg(dir: Direction): number {
  switch (dir) {
    case 'N':
      return 0;
    case 'E':
      return 90;
    case 'S':
      return 180;
    case 'W':
      return 270;
  }
}

function TurtleSvg({
  dir,
  bumped,
  swimming,
  jumping,
}: {
  dir: Direction;
  bumped: boolean;
  swimming: boolean;
  jumping: boolean;
}) {
  const deg = dirToDeg(dir);
  return (
    <svg viewBox="0 0 100 100" width="90%" height="90%" aria-hidden="true" style={{ overflow: 'visible' }}>
      {/* Airborne Ground Shadow during Super Jump */}
      {jumping && (
        <ellipse cx="50" cy="68" rx="24" ry="12" fill="rgba(15, 23, 42, 0.45)" />
      )}
      {/* Water Ripple Rings when floating or gliding in river */}
      {swimming && !jumping && (
        <g>
          <circle
            cx="50"
            cy="52"
            r="44"
            fill="none"
            stroke="#bae6fd"
            strokeWidth="2.5"
            strokeDasharray="10 7"
            opacity="0.85"
          />
          <circle
            cx="50"
            cy="52"
            r="36"
            fill="rgba(56, 189, 248, 0.22)"
            stroke="#7dd3fc"
            strokeWidth="2"
          />
        </g>
      )}
      <g
        transform={`translate(0 ${jumping ? -9 : 0}) scale(${jumping ? 1.12 : 1}) rotate(${deg} 50 50)`}
        style={{ transition: 'transform 0.22s ease', transformOrigin: '50px 50px' }}
      >
        {/* Flippers (swept back in paddle mode when swimming!) */}
        <ellipse
          cx="21"
          cy={swimming ? 34 : 30}
          rx={swimming ? 13 : 11}
          ry="7"
          transform={`rotate(${swimming ? -48 : -30} 21 30)`}
          fill="#14b8a6"
          stroke="#0f766e"
          strokeWidth="2.5"
        />
        <ellipse
          cx="79"
          cy={swimming ? 34 : 30}
          rx={swimming ? 13 : 11}
          ry="7"
          transform={`rotate(${swimming ? 48 : 30} 79 30)`}
          fill="#14b8a6"
          stroke="#0f766e"
          strokeWidth="2.5"
        />
        <ellipse
          cx="24"
          cy="72"
          rx="10"
          ry="6.5"
          transform={`rotate(${swimming ? 42 : 28} 24 72)`}
          fill="#14b8a6"
          stroke="#0f766e"
          strokeWidth="2.5"
        />
        <ellipse
          cx="76"
          cy="72"
          rx="10"
          ry="6.5"
          transform={`rotate(${swimming ? -42 : -28} 76 72)`}
          fill="#14b8a6"
          stroke="#0f766e"
          strokeWidth="2.5"
        />
        {/* Little Tail */}
        <polygon points="46,84 54,84 50,94" fill="#14b8a6" stroke="#0f766e" strokeWidth="2" />
        {/* Head pointing North (up) */}
        <circle cx="50" cy="18" r="13" fill="#2dd4bf" stroke="#0f766e" strokeWidth="2.5" />
        {/* Swim Goggles Strap when in water */}
        {swimming && (
          <rect
            x="38"
            y="10"
            width="24"
            height="8"
            rx="4"
            fill="#0284c7"
            stroke="#e0f2fe"
            strokeWidth="1.3"
          />
        )}
        {/* Glowing Robot Visor / Eyes */}
        <circle
          cx="44"
          cy="14"
          r="3.5"
          fill={swimming ? '#7dd3fc' : '#fef08a'}
          stroke="#0f172a"
          strokeWidth="1.2"
        />
        <circle
          cx="56"
          cy="14"
          r="3.5"
          fill={swimming ? '#7dd3fc' : '#fef08a'}
          stroke="#0f172a"
          strokeWidth="1.2"
        />
        {/* Laser Emitter Gem on Forehead */}
        <circle cx="50" cy="7" r="3.2" fill="#f97316" stroke="#fff" strokeWidth="1.2" />
        {/* Armored Hexagonal Robot Shell */}
        <ellipse
          cx="50"
          cy="54"
          rx="28"
          ry="31"
          fill={bumped ? '#ef4444' : swimming ? '#0d9488' : '#059669'}
          stroke={bumped ? '#fca5a5' : swimming ? '#99f6e4' : '#a7f3d0'}
          strokeWidth="3.5"
        />
        <polygon
          points="50,33 66,43 66,63 50,73 34,63 34,43"
          fill={bumped ? '#dc2626' : '#10b981'}
          stroke="#d1fae5"
          strokeWidth="2"
        />
        <circle cx="50" cy="53" r="7" fill="#34d399" stroke="#ecfdf5" strokeWidth="1.8" />
      </g>
    </svg>
  );
}

function GemSvg() {
  return (
    <svg viewBox="0 0 100 100" width="84%" height="84%" aria-hidden="true" style={{ position: 'relative', zIndex: 2 }}>
      <polygon
        points="50,10 84,34 72,84 28,84 16,34"
        fill="#10b981"
        stroke="#a7f3d0"
        strokeWidth="3.5"
      />
      <polygon points="50,10 84,34 50,44 16,34" fill="#6ee7b7" opacity="0.85" />
      <polygon points="16,34 50,44 28,84" fill="#059669" opacity="0.9" />
      <polygon points="84,34 72,84 50,44" fill="#047857" opacity="0.85" />
      <polygon points="50,24 64,36 56,66 44,66 36,36" fill="#d1fae5" opacity="0.55" />
      <circle cx="38" cy="28" r="4" fill="#ffffff" />
    </svg>
  );
}

function RockSvg() {
  return (
    <svg viewBox="0 0 100 100" width="86%" height="86%" aria-hidden="true" style={{ position: 'relative', zIndex: 2 }}>
      <path
        d="M 18 76 L 14 48 L 32 22 L 68 18 L 86 44 L 82 78 Q 50 86 18 76 Z"
        fill="#64748b"
        stroke="#cbd5e1"
        strokeWidth="3"
      />
      <path d="M 32 22 L 68 18 L 60 46 L 26 48 Z" fill="#94a3b8" />
      <path d="M 68 18 L 86 44 L 82 78 L 60 46 Z" fill="#475569" />
    </svg>
  );
}

function IceSvg() {
  return (
    <svg viewBox="0 0 100 100" width="86%" height="86%" aria-hidden="true" style={{ position: 'relative', zIndex: 2 }}>
      <rect
        x="14"
        y="14"
        width="72"
        height="72"
        rx="16"
        fill="#38bdf8"
        fillOpacity="0.82"
        stroke="#e0f2fe"
        strokeWidth="3.5"
      />
      <polygon points="24,26 54,22 34,54" fill="#bae6fd" opacity="0.85" />
      <line x1="28" y1="72" x2="72" y2="28" stroke="#f0f9ff" strokeWidth="4" strokeLinecap="round" />
      <line x1="48" y1="76" x2="76" y2="48" stroke="#e0f2fe" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function WaterWavesSvg() {
  return (
    <svg
      viewBox="0 0 100 100"
      width="100%"
      height="100%"
      aria-hidden="true"
      style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}
    >
      <path
        d="M 10 30 Q 25 20 40 30 T 70 30 T 92 28"
        fill="none"
        stroke="#7dd3fc"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.72"
      />
      <path
        d="M 14 58 Q 30 48 46 58 T 78 58"
        fill="none"
        stroke="#bae6fd"
        strokeWidth="3.8"
        strokeLinecap="round"
        opacity="0.65"
      />
      <path
        d="M 22 82 Q 38 73 54 82 T 86 82"
        fill="none"
        stroke="#38bdf8"
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity="0.75"
      />
      <circle cx="76" cy="22" r="2.8" fill="#e0f2fe" opacity="0.8" />
      <circle cx="24" cy="44" r="2.2" fill="#e0f2fe" opacity="0.7" />
    </svg>
  );
}

function CrateSvg() {
  return (
    <svg viewBox="0 0 100 100" width="84%" height="84%" aria-hidden="true" style={{ position: 'relative', zIndex: 2 }}>
      <rect
        x="14"
        y="14"
        width="72"
        height="72"
        rx="12"
        fill="#d97706"
        stroke="#fde68a"
        strokeWidth="3.5"
      />
      <rect x="22" y="22" width="56" height="56" rx="6" fill="#b45309" stroke="#78350f" strokeWidth="2.5" />
      {/* Horizontal slats */}
      <line x1="22" y1="41" x2="78" y2="41" stroke="#78350f" strokeWidth="2.5" />
      <line x1="22" y1="59" x2="78" y2="59" stroke="#78350f" strokeWidth="2.5" />
      {/* Diagonal wooden cross brace */}
      <polygon points="25,30 31,24 75,68 69,74" fill="#f59e0b" stroke="#78350f" strokeWidth="1.8" />
      <polygon points="69,24 75,30 31,74 25,68" fill="#fbbf24" stroke="#78350f" strokeWidth="1.8" />
      {/* Corner bolts */}
      <circle cx="21" cy="21" r="2.6" fill="#fef3c7" />
      <circle cx="79" cy="21" r="2.6" fill="#fef3c7" />
      <circle cx="21" cy="79" r="2.6" fill="#fef3c7" />
      <circle cx="79" cy="79" r="2.6" fill="#fef3c7" />
    </svg>
  );
}

function FloatingBridgeSvg() {
  return (
    <svg viewBox="0 0 100 100" width="92%" height="92%" aria-hidden="true" style={{ position: 'relative', zIndex: 2 }}>
      {/* Water foam ring around floating raft */}
      <rect
        x="8"
        y="8"
        width="84"
        height="84"
        rx="16"
        fill="none"
        stroke="#bae6fd"
        strokeWidth="3"
        strokeDasharray="9 6"
        opacity="0.9"
      />
      {/* Raft side logs */}
      <rect x="14" y="18" width="72" height="14" rx="6" fill="#b45309" stroke="#fde68a" strokeWidth="2.2" />
      <rect x="14" y="35" width="72" height="14" rx="6" fill="#d97706" stroke="#fde68a" strokeWidth="2.2" />
      <rect x="14" y="52" width="72" height="14" rx="6" fill="#b45309" stroke="#fde68a" strokeWidth="2.2" />
      <rect x="14" y="69" width="72" height="14" rx="6" fill="#d97706" stroke="#fde68a" strokeWidth="2.2" />
      {/* Rope lashing strips */}
      <rect x="22" y="16" width="6" height="69" rx="3" fill="#fde047" stroke="#78350f" strokeWidth="1.5" />
      <rect x="72" y="16" width="6" height="69" rx="3" fill="#fde047" stroke="#78350f" strokeWidth="1.5" />
    </svg>
  );
}

function KeySvg({ inWater }: { inWater: boolean }) {
  return (
    <svg viewBox="0 0 100 100" width="84%" height="84%" aria-hidden="true" style={{ position: 'relative', zIndex: 2 }}>
      {inWater && (
        <ellipse
          cx="50"
          cy="60"
          rx="36"
          ry="20"
          fill="rgba(224, 242, 254, 0.24)"
          stroke="#bae6fd"
          strokeWidth="2.5"
          strokeDasharray="7 5"
        />
      )}
      <g transform="rotate(-32 50 50)">
        {/* Golden Key Bow (Ring) */}
        <circle cx="32" cy="50" r="18" fill="#facc15" stroke="#ffffff" strokeWidth="3" />
        <circle cx="32" cy="50" r="8" fill={inWater ? '#0284c7' : '#14532d'} stroke="#ca8a04" strokeWidth="2.5" />
        {/* Key Shaft & Teeth */}
        <rect x="48" y="45" width="36" height="10" rx="4" fill="#facc15" stroke="#ffffff" strokeWidth="2.5" />
        <rect x="64" y="54" width="7" height="11" rx="2" fill="#eab308" stroke="#ffffff" strokeWidth="1.8" />
        <rect x="75" y="54" width="7" height="14" rx="2" fill="#eab308" stroke="#ffffff" strokeWidth="1.8" />
      </g>
      {/* Sparkle */}
      <polygon points="74,16 77,24 85,27 77,30 74,38 71,30 63,27 71,24" fill="#ffffff" />
    </svg>
  );
}

function GateSvg({ open }: { open: boolean }) {
  if (open) {
    return (
      <svg viewBox="0 0 100 100" width="90%" height="90%" aria-hidden="true" style={{ position: 'relative', zIndex: 2 }}>
        {/* Open Glowing Threshold */}
        <rect
          x="18"
          y="16"
          width="64"
          height="68"
          rx="12"
          fill="rgba(52, 211, 153, 0.22)"
          stroke="#6ee7b7"
          strokeWidth="2.5"
          strokeDasharray="6 5"
        />
        {/* Left & Right Golden Archway Pillars */}
        <rect x="10" y="12" width="14" height="76" rx="5" fill="#f59e0b" stroke="#fef3c7" strokeWidth="2.5" />
        <rect x="76" y="12" width="14" height="76" rx="5" fill="#f59e0b" stroke="#fef3c7" strokeWidth="2.5" />
        <path d="M 10 22 Q 50 4 90 22" fill="none" stroke="#fde047" strokeWidth="5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 100" width="88%" height="88%" aria-hidden="true" style={{ position: 'relative', zIndex: 2 }}>
      {/* Outer Arch Frame */}
      <rect x="12" y="14" width="76" height="74" rx="10" fill="#334155" stroke="#fbbf24" strokeWidth="4" />
      {/* Iron Portcullis Bars */}
      <line x1="30" y1="16" x2="30" y2="86" stroke="#cbd5e1" strokeWidth="4" />
      <line x1="50" y1="16" x2="50" y2="86" stroke="#cbd5e1" strokeWidth="4" />
      <line x1="70" y1="16" x2="70" y2="86" stroke="#cbd5e1" strokeWidth="4" />
      <line x1="14" y1="38" x2="86" y2="38" stroke="#94a3b8" strokeWidth="3.5" />
      <line x1="14" y1="68" x2="86" y2="68" stroke="#94a3b8" strokeWidth="3.5" />
      {/* Big Golden Padlock */}
      <path
        d="M 39 48 L 39 37 A 11 11 0 0 1 61 37 L 61 48"
        fill="none"
        stroke="#fde047"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <rect x="33" y="46" width="34" height="27" rx="7" fill="#facc15" stroke="#ffffff" strokeWidth="2.5" />
      <circle cx="50" cy="57" r="3.6" fill="#78350f" />
      <polygon points="48,58 52,58 53,66 47,66" fill="#78350f" />
    </svg>
  );
}

interface SolveEval {
  isMastered: boolean;
  isStruggling: boolean;
  nextIndex: number;
  headline: string;
  detail: string;
  btnText: string;
}

export default function RobotTurtles({ profile, theme, onExit, onComplete }: MiniAppProps) {
  const levelStoreKey = `rlw.robotTurtles.${profile.id}`;
  const doneStoreKey = `rlw.robotTurtles.done.${profile.id}`;
  const [levelIndex, setLevelIndex] = useState(() => {
    const saved = getGameLevel(levelStoreKey);
    return Math.max(0, Math.min(ROBOT_TURTLES_LEVELS.length - 1, saved));
  });
  const currentLevel = ROBOT_TURTLES_LEVELS[levelIndex] || ROBOT_TURTLES_LEVELS[0];

  useEffect(() => {
    setGameLevel(levelStoreKey, levelIndex);
  }, [levelIndex, levelStoreKey]);

  const [commands, setCommands] = useState<TurtleCommand[]>([]);
  const [running, setRunning] = useState(false);
  const [activeFrame, setActiveFrame] = useState<SimulationFrame | null>(null);
  const [bumpStepIdx, setBumpStepIdx] = useState<number | null>(null);
  const [won, setWon] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [runsTried, setRunsTried] = useState(0);
  const [hintInfo, setHintInfo] = useState<NextHintDetails | null>(null);
  const [showWhy, setShowWhy] = useState(false);
  const [commentary, setCommentary] = useState(currentLevel.story);
  const [completedIds, setCompletedIds] = useState<Set<number>>(() => {
    try {
      const raw = localStorage.getItem(doneStoreKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return new Set(parsed.map(Number));
      }
    } catch {
      // ignore
    }
    return new Set();
  });
  const [showLevelsModal, setShowLevelsModal] = useState(false);
  const [evalResult, setEvalResult] = useState<SolveEval | null>(null);

  const runTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const companionName = theme.helper.name || 'Barnaby';
  const playerName = profile.name || 'Rowan';

  const clearRunTimer = () => {
    if (runTimerRef.current) {
      clearTimeout(runTimerRef.current);
      runTimerRef.current = null;
    }
  };

  useEffect(() => {
    stopSpeaking();
    void speak(`Welcome to Robot Turtles, ${playerName}! Stack commands and press Run to steer your turtle to the gem!`);
    return () => {
      clearRunTimer();
      stopSpeaking();
    };
  }, [playerName]);

  useBackHandler(
    useCallback(() => {
      if (showLevelsModal) {
        setShowLevelsModal(false);
        return true;
      }
      return false;
    }, [showLevelsModal]),
    showLevelsModal
  );

  const loadLevel = useCallback((idx: number) => {
    clearRunTimer();
    const lvl = ROBOT_TURTLES_LEVELS[idx] || ROBOT_TURTLES_LEVELS[0];
    setLevelIndex(idx);
    setCommands([]);
    setRunning(false);
    setActiveFrame(null);
    setBumpStepIdx(null);
    setWon(false);
    setHintsUsed(0);
    setRunsTried(0);
    setHintInfo(null);
    setShowWhy(false);
    setEvalResult(null);
    setCommentary(lvl.story);
    void speak(`${lvl.title}. ${lvl.story}`);
  }, []);

  const handleSelectDifficulty = (tier: RobotTurtlesDifficulty) => {
    const matches = ROBOT_TURTLES_LEVELS.map((l, idx) => ({ l, idx })).filter(
      ({ l }) => l.difficulty === tier
    );
    if (!matches.length) return;
    const nextUnfinished = matches.find(({ l }) => !completedIds.has(l.id));
    sfx.tap();
    loadLevel(nextUnfinished ? nextUnfinished.idx : matches[0].idx);
  };

  const rockSet = useMemo(
    () => new Set(currentLevel.rocks.map((r) => coordKey(r.row, r.col))),
    [currentLevel]
  );

  const waterSet = useMemo(
    () => new Set((currentLevel.water ?? []).map((w) => coordKey(w.row, w.col))),
    [currentLevel]
  );

  const availableCommands = useMemo(
    () => getAvailableCommands(currentLevel),
    [currentLevel]
  );

  const displayRow = activeFrame ? activeFrame.row : currentLevel.startRow;
  const displayCol = activeFrame ? activeFrame.col : currentLevel.startCol;
  const displayDir = activeFrame ? activeFrame.dir : currentLevel.startDir;

  const displayIce = useMemo(
    () =>
      activeFrame
        ? activeFrame.remainingIce
        : new Set(currentLevel.ice.map((i) => coordKey(i.row, i.col))),
    [activeFrame, currentLevel]
  );

  const displayCrates = useMemo(
    () =>
      activeFrame
        ? activeFrame.crates
        : new Set((currentLevel.crates ?? []).map((c) => coordKey(c.row, c.col))),
    [activeFrame, currentLevel]
  );

  const displayBridges = useMemo(
    () => (activeFrame ? activeFrame.bridges : new Set<string>()),
    [activeFrame]
  );

  const displayHasKey = activeFrame ? activeFrame.hasKey : !currentLevel.keyPos;
  const displayGateOpen = activeFrame ? activeFrame.gateOpen : !currentLevel.gate;

  const displayIsSwimming = activeFrame
    ? activeFrame.isSwimming || (activeFrame.command === 'SWIM' && activeFrame.status !== 'bump' && running)
    : waterSet.has(coordKey(displayRow, displayCol));

  const displayIsJumping = Boolean(
    running && activeFrame?.command === 'JUMP' && activeFrame.status !== 'bump'
  );

  const appendCommand = (cmd: TurtleCommand) => {
    if (running || won) return;
    sfx.tap();
    setActiveFrame(null);
    setBumpStepIdx(null);
    setHintInfo(null);
    setShowWhy(false);
    setCommands((prev) => [...prev, cmd]);
  };

  const removeCommandAt = (idx: number) => {
    if (running || won) return;
    sfx.soft();
    setActiveFrame(null);
    setBumpStepIdx(null);
    setHintInfo(null);
    setCommands((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUndo = () => {
    if (running || won || commands.length === 0) return;
    sfx.soft();
    setActiveFrame(null);
    setBumpStepIdx(null);
    setHintInfo(null);
    setCommands((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (running || won) return;
    sfx.soft();
    setCommands([]);
    setActiveFrame(null);
    setBumpStepIdx(null);
    setHintInfo(null);
    setShowWhy(false);
    setCommentary(currentLevel.story);
  };

  const finishVictory = useCallback(
    (usedCmdCount: number, totalRuns: number) => {
      sfx.chest();
      setWon(true);
      setRunning(false);
      setCompletedIds((prev) => {
        const next = new Set([...prev, currentLevel.id]);
        try {
          localStorage.setItem(doneStoreKey, JSON.stringify([...next]));
        } catch {
          // ignore
        }
        return next;
      });
      setGameLevel(levelStoreKey, Math.min(ROBOT_TURTLES_LEVELS.length - 1, levelIndex + 1));
      awardStars(profile.id, 5);
      onComplete?.({ correct: 1, total: 1 });

      const struggled =
        hintsUsed > 0 || totalRuns >= 3 || usedCmdCount > currentLevel.minCommands + 3;
      const mastered =
        !struggled && usedCmdCount <= currentLevel.minCommands + 1 && hintsUsed === 0;

      let nextIdx = (levelIndex + 1) % ROBOT_TURTLES_LEVELS.length;
      let headline = 'Gem Collected! 🐢💎';
      let detail = `Your program guided the turtle to the Gem in ${usedCmdCount} commands!`;
      let btnText = 'Next Challenge ▶';

      if (struggled) {
        const peers = ROBOT_TURTLES_LEVELS.map((l, idx) => ({ l, idx })).filter(
          ({ l, idx }) => l.difficulty === currentLevel.difficulty && idx !== levelIndex
        );
        const uncompletedPeer = peers.find(({ l }) => !completedIds.has(l.id));
        nextIdx = uncompletedPeer ? uncompletedPeer.idx : peers[0]?.idx ?? levelIndex;
        headline = 'Awesome Debugging & Grit! 🛠️🌟';
        detail = `You tested and fixed your code like a real programmer! Let's practice another ${currentLevel.difficulty} mission!`;
        btnText = 'Practice Similar Card ▶';
      } else if (mastered) {
        nextIdx = Math.min(ROBOT_TURTLES_LEVELS.length - 1, levelIndex + 1);
        headline = 'Master Coder Unlocked! 🏆🐢';
        detail = `Super clean program! Solved in ${usedCmdCount} steps (optimal is ${currentLevel.minCommands})!`;
      }

      setEvalResult({
        isMastered: mastered,
        isStruggling: struggled,
        nextIndex: nextIdx,
        headline,
        detail,
        btnText,
      });
      setCommentary(headline);
      void speak(`${headline} Fantastic coding, ${playerName}! Plus 5 stars!`);
    },
    [currentLevel, hintsUsed, levelIndex, completedIds, profile.id, onComplete, playerName, doneStoreKey, levelStoreKey]
  );

  const handleRunProgram = () => {
    if (running || won || commands.length === 0) return;
    clearRunTimer();
    const frames = simulateProgram(currentLevel, commands);
    if (frames.length === 0) return;

    const nextRuns = runsTried + 1;
    setRunsTried(nextRuns);
    setRunning(true);
    setBumpStepIdx(null);
    setHintInfo(null);

    let idx = 0;
    const stepNext = () => {
      const frame = frames[idx];
      setActiveFrame(frame);
      setCommentary(frame.explanation);

      if (frame.status === 'bump') {
        sfx.soft();
      } else if (
        (frame.command === 'LASER' && frame.meltedCell) ||
        frame.collectedKeyAt ||
        frame.pushedCrate?.madeBridge
      ) {
        sfx.star();
      } else if (frame.command === 'SWIM' || frame.command === 'JUMP') {
        sfx.good();
      } else {
        sfx.tap();
      }

      if (frame.status === 'won') {
        finishVictory(idx + 1, nextRuns);
        return;
      }

      if (frame.status === 'bump') {
        setRunning(false);
        setBumpStepIdx(frame.bumpStepIndex ?? idx);
        void speak(frame.explanation);
        return;
      }

      idx++;
      if (idx < frames.length) {
        runTimerRef.current = setTimeout(stepNext, 470);
      } else {
        setRunning(false);
        const almostMsg =
          'Nice steps! Your turtle stopped before the Gem — add more commands or tap Hint!';
        setCommentary(almostMsg);
        void speak(almostMsg);
      }
    };

    stepNext();
  };

  const handleAskHint = () => {
    if (running || won) return;
    sfx.star();
    setHintsUsed((c) => c + 1);
    const details = getNextHintDetails(currentLevel, commands);
    setHintInfo(details);
    setShowWhy(true);
    setCommentary(`${details.headline} ${details.why}`);
    void speak(`${details.headline} ${details.why}`);
  };

  const handleAskWhy = () => {
    if (running || won) return;
    sfx.star();
    const details = hintInfo || getNextHintDetails(currentLevel, commands);
    setHintInfo(details);
    setShowWhy(true);
    setCommentary(`Why: ${details.why}`);
    void speak(details.why);
  };

  const handleApplyHintStep = () => {
    if (running || won) return;
    const details = hintInfo || getNextHintDetails(currentLevel, commands);
    sfx.tap();
    setActiveFrame(null);
    setBumpStepIdx(null);
    setHintInfo(null);
    setShowWhy(false);

    if (details.action === 'remove_bump' && details.bumpStepIndex !== undefined) {
      setCommands((prev) => prev.filter((_, i) => i !== details.bumpStepIndex));
      setCommentary(`Removed buggy Step ${details.bumpStepIndex + 1}! Ready to add the next move.`);
    } else if (details.action === 'append' && details.command) {
      setCommands((prev) => [...prev, details.command!]);
      setCommentary(`Added ${COMMAND_META[details.command].label} to your program!`);
    } else if (details.action === 'ready_to_run') {
      handleRunProgram();
    }
  };

  const n = currentLevel.gridSize;
  const boardPx = 384;

  const specialPowerHint = useMemo(() => {
    const extras: string[] = [];
    if (availableCommands.indexOf('SWIM') !== -1) extras.push('🌊 Swim');
    if ((currentLevel.crates?.length ?? 0) > 0) extras.push('📦 Push Crates');
    if (availableCommands.indexOf('JUMP') !== -1) extras.push('🦘 Super Jump');
    if (availableCommands.indexOf('LASER') !== -1) extras.push('🔥 Laser');
    if (currentLevel.keyPos) extras.push('🗝️ Key & Gate');
    return extras;
  }, [availableCommands, currentLevel]);

  return (
    <div
      className={`screen robot-turtles-screen theme-${theme.id}`}
      style={{ maxWidth: '1080px', margin: '0 auto', width: '100%' }}
    >
      {/* Top Header */}
      <header className="topbar" style={{ width: '100%', marginBottom: '6px' }}>
        <button className="back" onClick={onExit} aria-label="Back to Island">
          ⬅
        </button>
        <div style={{ flex: 1, textAlign: 'left' }}>
          <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 800, color: '#fff' }}>
            🐢 Robot Turtles: Code &amp; Go
          </h2>
          <span style={{ fontSize: '13px', color: '#fef08a' }}>
            {currentLevel.title} · {ROBOT_TURTLES_DIFFICULTIES.find((d) => d.key === currentLevel.difficulty)?.label || currentLevel.difficulty} ({currentLevel.minCommands} optimal steps)
          </span>
        </div>
        <div className="row align-center gap-8">
          <button
            className="chip-btn"
            style={{ padding: '6px 14px', fontSize: '13px' }}
            onClick={() => setShowLevelsModal(true)}
          >
            📋 Levels ({levelIndex + 1}/{ROBOT_TURTLES_LEVELS.length})
          </button>
          <span
            className="badge-pill"
            style={{
              background: 'rgba(0,0,0,0.35)',
              color: '#fff',
              fontSize: '15px',
              padding: '4px 14px',
              borderRadius: '20px',
              fontWeight: 800,
            }}
          >
            ⭐ {profile.stars || 0}
          </span>
        </div>
      </header>

      {/* Difficulty Tier Strip */}
      <div
        className="row justify-center align-center gap-6"
        style={{ flexWrap: 'wrap', marginBottom: '10px' }}
        role="group"
        aria-label="Difficulty levels"
      >
        {ROBOT_TURTLES_DIFFICULTIES.map((tier) => {
          const isActive = currentLevel.difficulty === tier.key;
          const tierLvls = ROBOT_TURTLES_LEVELS.filter((l) => l.difficulty === tier.key);
          const doneCount = tierLvls.filter((l) => completedIds.has(l.id)).length;
          return (
            <button
              key={tier.key}
              className="chip-btn"
              aria-label={`Difficulty ${tier.label}`}
              aria-pressed={isActive}
              onClick={() => handleSelectDifficulty(tier.key)}
              style={{
                padding: '4px 12px',
                fontSize: '12.5px',
                fontWeight: 800,
                borderRadius: '20px',
                minHeight: '34px',
                background: isActive ? tier.color : 'rgba(15, 23, 42, 0.58)',
                color: isActive ? '#0f172a' : '#f8fafc',
                border: isActive ? '2px solid #fff' : `2px solid ${tier.color}`,
              }}
            >
              {tier.badge} {tier.label} ({doneCount}/{tierLvls.length})
            </button>
          );
        })}
      </div>

      {/* TOP PROGRAM TRACK RIBBON — Right at eye level above the board so Rowan clearly sees Done ✓ vs Now ▶ vs Next! */}
      <div
        style={{
          width: '100%',
          maxWidth: '1060px',
          margin: '0 auto 10px',
          background: 'rgba(15, 23, 42, 0.86)',
          borderRadius: '20px',
          padding: '10px 14px',
          border: running
            ? '3px solid #fde047'
            : bumpStepIdx !== null
            ? '3px solid #f87171'
            : '2px solid rgba(148, 163, 184, 0.45)',
          boxShadow: '0 6px 18px rgba(0,0,0,0.28)',
          textAlign: 'left',
        }}
      >
        <div className="row justify-between align-center" style={{ marginBottom: '6px', flexWrap: 'wrap', gap: '6px' }}>
          <span style={{ fontSize: '14px', fontWeight: 800, color: '#f8fafc' }}>
            📜 Your Program ({commands.length} steps)
            {commands.length > 0 && !running && !won ? ' — tap a step to remove' : ''}
          </span>
          <div className="row align-center gap-6" style={{ flexWrap: 'wrap' }}>
            {currentLevel.keyPos && (
              <span
                style={{
                  background: displayHasKey ? '#059669' : '#f59e0b',
                  color: displayHasKey ? '#ffffff' : '#0f172a',
                  fontSize: '11.5px',
                  fontWeight: 900,
                  padding: '3px 10px',
                  borderRadius: '999px',
                }}
              >
                {displayHasKey ? '🔓 Key Got · Gate Open!' : '🔒 Grab 🗝️ Key for Gate'}
              </span>
            )}
            {running && activeFrame && (
              <span
                style={{
                  background: '#fde047',
                  color: '#0f172a',
                  fontSize: '12px',
                  fontWeight: 900,
                  padding: '3px 10px',
                  borderRadius: '999px',
                }}
              >
                ▶ Step {activeFrame.stepIndex + 1} of {commands.length}
              </span>
            )}
            {!running && activeFrame && bumpStepIdx === null && !won && (
              <span
                style={{
                  background: '#16a34a',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: 800,
                  padding: '3px 10px',
                  borderRadius: '999px',
                }}
              >
                ✓ {activeFrame.stepIndex + 1} Done — add more steps!
              </span>
            )}
            {bumpStepIdx !== null && (
              <span
                style={{
                  background: '#dc2626',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: 800,
                  padding: '3px 10px',
                  borderRadius: '999px',
                }}
              >
                🛠️ Bug at Step {bumpStepIdx + 1}! (Steps 1–{bumpStepIdx} ✓ done)
              </span>
            )}
            <span
              className="badge-pill"
              style={{ background: '#dcfce7', color: '#166534', fontSize: '11px', fontWeight: 800 }}
            >
              Goal: ~{currentLevel.minCommands} steps
            </span>
          </div>
        </div>

        {commands.length === 0 ? (
          <div style={{ fontSize: '14px', color: '#cbd5e1', padding: '4px 0' }}>
            Tap <b>⬆️ Forward</b>, <b>↩️ Turn Left</b>, or <b>↪️ Turn Right</b>
            {specialPowerHint.length > 0 ? (
              <>
                {' '}plus <b>{specialPowerHint.join(' · ')}</b>
              </>
            ) : null}{' '}
            to build your steps, then press <b>▶ Run Code!</b>
          </div>
        ) : (
          <div className="row gap-6" style={{ flexWrap: 'wrap', justifyContent: 'flex-start' }}>
            {commands.map((cmd, i) => {
              const meta = COMMAND_META[cmd];
              const isBug = bumpStepIdx === i;
              const isExecuting = running && activeFrame?.stepIndex === i;
              const isDone =
                won ||
                (!isBug &&
                  activeFrame !== null &&
                  (running
                    ? i < activeFrame.stepIndex
                    : bumpStepIdx !== null
                    ? i < bumpStepIdx
                    : i <= activeFrame.stepIndex));
              return (
                <button
                  key={`${i}-${cmd}`}
                  className="chip-btn"
                  onClick={() => removeCommandAt(i)}
                  disabled={running || won}
                  aria-label={`Step ${i + 1}: ${meta.label}${isDone ? ' (done)' : isExecuting ? ' (running now)' : ''}, tap to delete`}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '14px',
                    fontSize: '14px',
                    fontWeight: 800,
                    background: isBug
                      ? '#dc2626'
                      : isExecuting
                      ? '#fde047'
                      : isDone
                      ? '#16a34a'
                      : meta.color,
                    color: isExecuting ? '#0f172a' : '#ffffff',
                    opacity: isDone && !won ? 0.85 : 1,
                    transform: isExecuting ? 'scale(1.08)' : 'none',
                    boxShadow: isExecuting ? '0 0 14px rgba(253, 224, 71, 0.85)' : 'none',
                    border: isBug
                      ? '3px solid #fef08a'
                      : isExecuting
                      ? '3px solid #ffffff'
                      : isDone
                      ? '2px solid #86efac'
                      : '2px solid rgba(255,255,255,0.75)',
                    minHeight: '40px',
                  }}
                >
                  {isDone ? '✓ ' : isExecuting ? '▶ ' : `${i + 1}. `}
                  {meta.icon} {meta.shortLabel}
                  {isBug ? ' ⚠️' : ''}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main 2-Column Widescreen Stage */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'flex-start',
          gap: '20px',
          width: '100%',
        }}
      >
        {/* LEFT COLUMN: SVG Meadow, River & Obstacle Grid */}
        <div
          style={{
            position: 'relative',
            width: `${boardPx}px`,
            height: `${boardPx}px`,
            background: '#1e293b',
            borderRadius: '24px',
            border: '5px solid #475569',
            boxShadow: '0 12px 28px rgba(0,0,0,0.38)',
            overflow: 'hidden',
            flexShrink: 0,
          }}
        >
          {/* Checkered Meadow & River Tiles */}
          {Array.from({ length: n * n }).map((_, idx) => {
            const r = Math.floor(idx / n);
            const c = idx % n;
            const key = coordKey(r, c);
            const isEven = (r + c) % 2 === 0;
            const isWater = waterSet.has(key);
            const isBridge = displayBridges.has(key);
            const isCrate = displayCrates.has(key);
            const isRock = rockSet.has(key);
            const isIce = displayIce.has(key);
            const isKey =
              !displayHasKey &&
              currentLevel.keyPos !== undefined &&
              currentLevel.keyPos.row === r &&
              currentLevel.keyPos.col === c;
            const isGate =
              currentLevel.gate !== undefined &&
              currentLevel.gate.row === r &&
              currentLevel.gate.col === c;
            const isGem = currentLevel.gem.row === r && currentLevel.gem.col === c;

            const tileBg = isWater
              ? isEven
                ? '#0369a1'
                : '#0284c7'
              : isEven
              ? '#14532d'
              : '#166534';

            return (
              <div
                key={key}
                style={{
                  position: 'absolute',
                  left: `${(c / n) * 100}%`,
                  top: `${(r / n) * 100}%`,
                  width: `${(1 / n) * 100}%`,
                  height: `${(1 / n) * 100}%`,
                  background: tileBg,
                  border: isWater
                    ? '1px solid rgba(186, 230, 253, 0.22)'
                    : '1px solid rgba(255, 255, 255, 0.08)',
                  boxSizing: 'border-box',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {isWater && !isBridge && <WaterWavesSvg />}
                {isBridge && <FloatingBridgeSvg />}
                {isRock && <RockSvg />}
                {isIce && <IceSvg />}
                {isCrate && <CrateSvg />}
                {isGate && <GateSvg open={displayGateOpen} />}
                {isKey && <KeySvg inWater={isWater && !isBridge} />}
                {isGem && !won && <GemSvg />}
              </div>
            );
          })}

          {/* Swim Glide Bubbly Wake Overlay */}
          {activeFrame?.swimPath && activeFrame.swimPath.length > 1 && (
            <svg
              viewBox={`0 0 ${n * 100} ${n * 100}`}
              width="100%"
              height="100%"
              style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: 9 }}
            >
              <polyline
                points={activeFrame.swimPath
                  .map((p) => `${p.col * 100 + 50},${p.row * 100 + 50}`)
                  .join(' ')}
                fill="none"
                stroke="#bae6fd"
                strokeWidth="12"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="16 14"
                opacity="0.78"
              />
              {activeFrame.swimPath.slice(1).map((p, i) => (
                <circle
                  key={`${p.row}-${p.col}-${i}`}
                  cx={p.col * 100 + 50}
                  cy={p.row * 100 + 50}
                  r="22"
                  fill="none"
                  stroke="#e0f2fe"
                  strokeWidth="3"
                  opacity="0.65"
                />
              ))}
            </svg>
          )}

          {/* Super Jump Curved Arc Overlay */}
          {activeFrame?.jumpArc && (
            <svg
              viewBox={`0 0 ${n * 100} ${n * 100}`}
              width="100%"
              height="100%"
              style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: 11 }}
            >
              {(() => {
                const x1 = activeFrame.jumpArc.fromCol * 100 + 50;
                const y1 = activeFrame.jumpArc.fromRow * 100 + 50;
                const x2 = activeFrame.jumpArc.toCol * 100 + 50;
                const y2 = activeFrame.jumpArc.toRow * 100 + 50;
                const mx = (x1 + x2) / 2;
                const my = (y1 + y2) / 2 - 42;
                return (
                  <g>
                    <path
                      d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`}
                      fill="none"
                      stroke="#f472b6"
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray="14 10"
                    />
                    <path
                      d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`}
                      fill="none"
                      stroke="#fef08a"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray="14 10"
                    />
                    <circle cx={x2} cy={y2} r="26" fill="none" stroke="#fde047" strokeWidth="3.5" opacity="0.85" />
                  </g>
                );
              })()}
            </svg>
          )}

          {/* Laser Beam Overlay */}
          {activeFrame?.laserBeam && (
            <svg
              viewBox={`0 0 ${n * 100} ${n * 100}`}
              width="100%"
              height="100%"
              style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: 12 }}
            >
              <line
                x1={activeFrame.laserBeam.fromCol * 100 + 50}
                y1={activeFrame.laserBeam.fromRow * 100 + 50}
                x2={activeFrame.laserBeam.toCol * 100 + 50}
                y2={activeFrame.laserBeam.toRow * 100 + 50}
                stroke="#f97316"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <line
                x1={activeFrame.laserBeam.fromCol * 100 + 50}
                y1={activeFrame.laserBeam.fromRow * 100 + 50}
                x2={activeFrame.laserBeam.toCol * 100 + 50}
                y2={activeFrame.laserBeam.toRow * 100 + 50}
                stroke="#fef08a"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </svg>
          )}

          {/* Animated Robot Turtle */}
          <div
            style={{
              position: 'absolute',
              left: `${(displayCol / n) * 100}%`,
              top: `${(displayRow / n) * 100}%`,
              width: `${(1 / n) * 100}%`,
              height: `${(1 / n) * 100}%`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'left 0.28s ease, top 0.28s ease',
              zIndex: 10,
            }}
          >
            <TurtleSvg
              dir={displayDir}
              bumped={activeFrame?.status === 'bump'}
              swimming={displayIsSwimming}
              jumping={displayIsJumping}
            />
          </div>
        </div>

        {/* RIGHT COLUMN: Command Palette + Action Bar + Companion/Hint Card */}
        <div
          style={{
            flex: '1 1 380px',
            maxWidth: '540px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          {/* Command Palette (Big TV & Touch Tiles — right beside the board!) */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.68)',
              borderRadius: '20px',
              padding: '12px',
              border: '2px solid rgba(255,255,255,0.22)',
            }}
          >
            <div style={{ fontSize: '13px', fontWeight: 800, color: '#bae6fd', marginBottom: '8px', textAlign: 'left' }}>
              {isTVMode() ? '🎮 Tap or Press OK to Add Commands:' : '🎮 Tap to Add Commands:'}
            </div>
            <div className="row justify-center gap-10" style={{ flexWrap: 'wrap' }}>
              {availableCommands.map((cmd) => {
                const meta = COMMAND_META[cmd];
                const isSuggested = hintInfo?.command === cmd;
                return (
                  <button
                    key={cmd}
                    className={`option-tile btn rt-cmd-${cmd}`}
                    onClick={() => appendCommand(cmd)}
                    disabled={running || won}
                    aria-label={`Add ${meta.label}`}
                    style={{
                      flex: availableCommands.length >= 5 ? '1 1 138px' : '1 1 108px',
                      minHeight: '64px',
                      padding: '8px 10px',
                      borderRadius: '18px',
                      background: meta.color,
                      color: '#fff',
                      border: isSuggested ? '4px solid #fde047' : '2px solid rgba(255,255,255,0.8)',
                      boxShadow: isSuggested
                        ? '0 0 16px #fde047'
                        : '0 4px 10px rgba(0,0,0,0.28)',
                      fontWeight: 800,
                      textAlign: 'center',
                    }}
                  >
                    <span style={{ display: 'block', fontSize: '22px', lineHeight: 1.1 }}>{meta.icon}</span>
                    <span style={{ display: 'block', fontSize: '13px', marginTop: '2px', textShadow: '0 1px 2px rgba(0,0,0,0.4)' }}>
                      {meta.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Bar: Run, Undo, Clear — right below the command buttons! */}
          <div className="row justify-center gap-10" style={{ flexWrap: 'wrap' }}>
            <button
              className="btn primary big"
              onClick={handleRunProgram}
              disabled={running || won || commands.length === 0}
              style={{ flex: '1 1 170px', padding: '10px 24px', fontSize: '18px', borderRadius: '24px' }}
            >
              {running ? '🐢 Running...' : '▶ Run Code!'}
            </button>
            <button
              className="btn"
              onClick={handleUndo}
              disabled={running || won || commands.length === 0}
              style={{ padding: '10px 18px', fontSize: '15px', borderRadius: '22px' }}
            >
              ↩ Undo
            </button>
            <button
              className="btn"
              onClick={handleClear}
              disabled={running || won || commands.length === 0}
              style={{ padding: '10px 18px', fontSize: '15px', borderRadius: '22px' }}
            >
              🗑️ Clear
            </button>
          </div>

          {/* Companion & Hint Card */}
          <div
            style={{
              background: 'rgba(255,255,255,0.96)',
              borderRadius: '20px',
              border: '3px solid #10b981',
              padding: '12px 16px',
              color: '#0f172a',
              textAlign: 'left',
              boxShadow: '0 6px 18px rgba(0,0,0,0.22)',
            }}
          >
            <div className="row align-center gap-10">
              <HelperAvatar theme={theme} size={46} mood={won ? 'cheer' : 'talking'} />
              <div style={{ flex: 1 }}>
                <div className="row align-center gap-8" style={{ flexWrap: 'wrap' }}>
                  <b style={{ color: '#047857', fontSize: '15px' }}>{companionName}</b>
                </div>
                <p style={{ margin: '3px 0 0', fontSize: '14px', fontWeight: 600, color: '#1e293b' }}>
                  {commentary}
                </p>
              </div>
              <div className="row gap-6" style={{ flexWrap: 'wrap' }}>
                <button
                  className="btn"
                  style={{ padding: '6px 12px', fontSize: '13px', borderRadius: '14px' }}
                  onClick={handleAskHint}
                  disabled={running || won}
                >
                  💡 Hint
                </button>
                <button
                  className="btn"
                  style={{ padding: '6px 12px', fontSize: '13px', borderRadius: '14px' }}
                  onClick={handleAskWhy}
                  disabled={running || won}
                >
                  ❓ Why?
                </button>
                {hintInfo && (
                  <button
                    className="btn primary"
                    style={{ padding: '6px 12px', fontSize: '13px', borderRadius: '14px' }}
                    onClick={handleApplyHintStep}
                    disabled={running || won}
                  >
                    ➕ Add Hint Step
                  </button>
                )}
              </div>
            </div>

            {showWhy && hintInfo && (
              <div
                style={{
                  marginTop: '8px',
                  padding: '6px 12px',
                  background: '#eff6ff',
                  borderLeft: '4px solid #3b82f6',
                  borderRadius: '10px',
                  fontSize: '13px',
                  color: '#1e40af',
                  fontWeight: 700,
                }}
              >
                ❓ <b>Why this helps:</b> {hintInfo.why}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Win Modal */}
      {won && (
        <div className="overlay" style={{ zIndex: 100 }}>
          <Confetti />
          <div
            className="card"
            style={{
              maxWidth: '460px',
              padding: '26px',
              textAlign: 'center',
              background: 'linear-gradient(145deg, #ffffff, #ecfdf5)',
              borderRadius: '30px',
              border: '5px solid #10b981',
              color: '#0f172a',
            }}
          >
            <div style={{ fontSize: '50px', marginBottom: '6px' }}>🐢💎🎉</div>
            <h1 style={{ fontSize: '25px', margin: '0 0 8px', color: '#047857' }}>
              {evalResult?.headline || 'Gem Collected!'}
            </h1>
            <p style={{ fontSize: '15px', margin: '0 0 14px', color: '#334155' }}>
              {evalResult?.detail}
            </p>
            <div
              style={{
                display: 'inline-block',
                background: '#fef08a',
                color: '#854d0e',
                fontWeight: 800,
                padding: '6px 16px',
                borderRadius: '20px',
                marginBottom: '18px',
              }}
            >
              ⭐ +5 Stars Earned! ⭐
            </div>
            <div className="row justify-center gap-10" style={{ flexWrap: 'wrap' }}>
              <button
                className="btn primary big"
                data-autofocus
                onClick={() => loadLevel(evalResult ? evalResult.nextIndex : (levelIndex + 1) % ROBOT_TURTLES_LEVELS.length)}
              >
                {evalResult?.btnText || 'Next Challenge ▶'}
              </button>
              <button className="btn" onClick={() => loadLevel(levelIndex)}>
                ↺ Replay
              </button>
              <button className="btn" onClick={onExit}>
                🗺️ Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Levels Modal */}
      {showLevelsModal && (
        <div className="overlay" style={{ zIndex: 90 }} onClick={() => setShowLevelsModal(false)}>
          <div
            className="card"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '600px',
              maxHeight: '84vh',
              overflowY: 'auto',
              padding: '22px',
              borderRadius: '26px',
              background: '#1e293b',
              color: '#f8fafc',
            }}
          >
            <div className="row justify-between align-center" style={{ marginBottom: '12px' }}>
              <h2 style={{ margin: 0, fontSize: '20px', color: '#fde047' }}>
                📋 Choose a Coding Mission ({ROBOT_TURTLES_LEVELS.length} Levels)
              </h2>
              <button className="btn mini" onClick={() => setShowLevelsModal(false)}>
                ✕
              </button>
            </div>
            {ROBOT_TURTLES_DIFFICULTIES.map((tier) => {
              const lvls = ROBOT_TURTLES_LEVELS.filter((l) => l.difficulty === tier.key);
              return (
                <div key={tier.key} style={{ marginBottom: '14px', textAlign: 'left' }}>
                  <div style={{ fontSize: '13px', fontWeight: 800, color: tier.color, marginBottom: '6px' }}>
                    {tier.badge} {tier.label} ({tier.range})
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {lvls.map((lvl) => {
                      const isCur = lvl.id === currentLevel.id;
                      const isDone = completedIds.has(lvl.id);
                      return (
                        <button
                          key={lvl.id}
                          className="btn"
                          onClick={() => {
                            const idx = ROBOT_TURTLES_LEVELS.findIndex((x) => x.id === lvl.id);
                            loadLevel(idx);
                            setShowLevelsModal(false);
                          }}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '14px',
                            fontSize: '13px',
                            background: isCur ? '#fde047' : isDone ? '#065f46' : '#334155',
                            color: isCur ? '#0f172a' : '#fff',
                          }}
                        >
                          <b>#{lvl.id}</b> · {lvl.minCommands} steps {isDone ? '⭐' : ''}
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
    </div>
  );
}
