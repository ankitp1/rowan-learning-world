// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach, beforeEach } from 'vitest';
import { act, render, screen, fireEvent, cleanup } from '@testing-library/react';
import SlingBirds, {
  loadContinuousPlaySeconds,
  saveContinuousPlaySeconds,
} from '../apps/SlingBirds';
import {
  activateBirdAbility,
  BIRD_ROSTER,
  computeLaunchVelocity,
  computeLiveXrayHint,
  computeNextRemoteAim,
  CONTINUOUS_PLAY_LIMIT_SEC,
  createInitialSimState,
  evaluateShotOutcome,
  GRAVITY_WORLDS,
  GROUND_Y,
  highestUnlockedLevelIdx,
  isLevelUnlocked,
  launchBird,
  predictTrajectoryArc,
  SLING_BIRDS_LEVELS,
  SLING_X,
  stepSlingPhysics,
  type BirdType,
  type GravityWorldId,
  type SlingLevel,
} from '../apps/slingBirdsLogic';
import {
  buildLevelAudioBriefing,
  planLevelEntryExplainer,
  WORLD_EXPLAINERS,
  type MechanicExplainerId,
} from '../apps/slingBirdsExplainers';
import { handleBack } from '../core/nav';
import { speak } from '../core/speech';
import { setGameLevel } from '../core/db';
import { APPS } from '../core/registry';
import { themeById } from '../core/themes';
import type { Profile } from '../core/types';

vi.mock('../core/speech', () => ({
  speak: vi.fn(),
  stopSpeaking: vi.fn(),
  sfx: {
    tap: vi.fn(),
    soft: vi.fn(),
    good: vi.fn(),
    star: vi.fn(),
    chest: vi.fn(),
  },
}));

vi.mock('../core/engine', () => ({
  awardStars: vi.fn(),
}));

const mockProfile: Profile = {
  id: 'rowan-sb-1',
  name: 'Rowan',
  avatar: '🧒',
  themeId: 'space',
  age: 5,
  stars: 120,
  levels: { reading: 3, math: 4 },
  focusSkills: [],
  stickers: [],
  settings: {
    dailyMinutes: 0,
    hintMode: 'full',
    speechRate: 0.9,
    allowedThemes: [],
    disabledApps: [],
  },
  placementDone: true,
  createdAt: 1000,
};

const mockTheme = themeById('space');

describe('Sling Birds: Angles & Physics Lab Engine & UI', () => {
  beforeEach(() => {
    localStorage.clear();
    setGameLevel(`rlw.slingBirds.pro.level.${mockProfile.id}`, 0);
    const noop = () => {};
    const mockGradient = { addColorStop: noop };
    const ctxProxy = new Proxy(
      {
        createLinearGradient: () => mockGradient,
        createRadialGradient: () => mockGradient,
      },
      {
        get(target, prop) {
          if (prop in target) return (target as Record<PropertyKey, unknown>)[prop];
          return noop;
        },
        set() {
          return true;
        },
      }
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      ctxProxy as unknown as CanvasRenderingContext2D
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('is registered on Games Island in src/core/registry.ts', () => {
    const entry = APPS.find((a) => a.id === 'sling-birds');
    expect(entry).toBeDefined();
    expect(entry?.subject).toBe('games');
    expect(entry?.place).toBeUndefined();
  });

  it('initializes all 72 pro missions across 8 gravity worlds stably without self-popping pigs', () => {
    expect(GRAVITY_WORLDS).toHaveLength(8);
    expect(SLING_BIRDS_LEVELS).toHaveLength(72);
    for (const w of GRAVITY_WORLDS) {
      const worldLevels = SLING_BIRDS_LEVELS.filter((l) => l.world === w.id);
      expect(worldLevels.length).toBe(9);
    }

    for (const lvl of SLING_BIRDS_LEVELS) {
      let sim = createInitialSimState(lvl);
      const initialPigCount = sim.pigs.length;
      expect(initialPigCount).toBeGreaterThan(0);
      expect(sim.queue.length).toBeGreaterThan(0);

      // Step 45 frames (0.75s) at rest to ensure towers stand stably before launch
      for (let f = 0; f < 45; f++) {
        sim = stepSlingPhysics(sim, 1 / 60);
      }
      expect(
        sim.pigs.filter((p) => !p.popped).length,
        `Level ${lvl.id} (${lvl.title}) should stand stably at rest`
      ).toBe(initialPigCount);
    }
  });

  it('models projectile angle kinematics, planet gravity differences, and underwater drag accurately', () => {
    const v45 = computeLaunchVelocity(45, 90);
    expect(v45.vx).toBeGreaterThan(300);
    expect(v45.vy).toBeLessThan(-300);

    const cometArc = predictTrajectoryArc(32, 60, 0.18, 35);
    const marsArc = predictTrajectoryArc(32, 60, 0.38, 35);
    const earthArc = predictTrajectoryArc(32, 60, 1.0, 35);
    const jupiterArc = predictTrajectoryArc(32, 60, 2.5, 35);

    const cometEnd = cometArc[cometArc.length - 1];
    const marsEnd = marsArc[marsArc.length - 1];
    const earthEnd = earthArc[earthArc.length - 1];
    const jupiterEnd = jupiterArc[jupiterArc.length - 1];

    // Lower gravity planets carry birds farther; Jupiter 2.5xG drops much sooner
    expect(cometEnd.x).toBeGreaterThan(marsEnd.x + 100);
    expect(marsEnd.x).toBeGreaterThan(earthEnd.x + 150);
    expect(earthEnd.x).toBeGreaterThan(jupiterEnd.x + 90);

    // Coral Reef underwater drag shortens horizontal reach vs zero-drag at 0.62xG
    const vacuumReef = predictTrajectoryArc(35, 90, 0.62, 20, 0);
    const waterReef = predictTrajectoryArc(35, 90, 0.62, 20, 0.55);
    expect(vacuumReef[vacuumReef.length - 1].x).toBeGreaterThan(
      waterReef[waterReef.length - 1].x + 100
    );
  });

  it('enforces strict sequential mission unlocking (cannot play mission N+1 until N is cleared)', () => {
    expect(highestUnlockedLevelIdx({})).toBe(0);
    expect(isLevelUnlocked(0, {})).toBe(true);
    expect(isLevelUnlocked(1, {})).toBe(false);

    // Clearing level 2 out of order does NOT unlock level 2 or 3 if level 1 is unbeaten
    expect(highestUnlockedLevelIdx({ 2: 3 })).toBe(0);

    // Clearing level 1 (1+ star) unlocks level 2 (index 1), but level 3 (index 2) stays locked
    expect(highestUnlockedLevelIdx({ 1: 1 })).toBe(1);
    expect(isLevelUnlocked(1, { 1: 1 })).toBe(true);
    expect(isLevelUnlocked(2, { 1: 1 })).toBe(false);

    // Sequential chain 1..10 unlocks index 10 (Mission #11 in World 2)
    const stars10: Record<number, number> = {};
    for (let id = 1; id <= 10; id++) stars10[id] = 2;
    expect(highestUnlockedLevelIdx(stars10)).toBe(10);
  });

  it('supports all 7 classic feathered birds and their mid-air superpowers', () => {
    const allBirds = Object.keys(BIRD_ROSTER) as BirdType[];
    expect(allBirds).toEqual(['red', 'blues', 'chuck', 'bomb', 'matilda', 'hal', 'terence']);

    const makeTestLevel = (bird: BirdType): SlingLevel => ({
      id: 999,
      world: 'meadow',
      title: 'Test Field',
      birds: [bird],
      blocks: [{ x: 460, y: GROUND_Y - 30, w: 28, h: 60, material: 'wood', isKeystone: true }],
      pigs: [{ x: 740, y: GROUND_Y - 18 }],
      recommendedAngle: [35, 50],
      recommendedPower: [75, 95],
      tip: 'Tap mid-air!',
      xrayWhy: 'Test keystone',
    });

    // 1. The Blues: splits into 3 birds
    let bluesSim = launchBird(createInitialSimState(makeTestLevel('blues')), 40, 85);
    bluesSim = stepSlingPhysics(bluesSim, 0.1);
    const bluesAct = activateBirdAbility(bluesSim);
    expect(bluesAct.triggered).toBe(true);
    expect(bluesAct.state.projectiles).toHaveLength(3);

    // 2. Chuck: speed boost increases forward speed
    let chuckSim = launchBird(createInitialSimState(makeTestLevel('chuck')), 35, 70);
    chuckSim = stepSlingPhysics(chuckSim, 0.1);
    const speedBefore = Math.hypot(chuckSim.projectiles[0].vx, chuckSim.projectiles[0].vy);
    const chuckAct = activateBirdAbility(chuckSim);
    expect(chuckAct.triggered).toBe(true);
    const speedAfter = Math.hypot(
      chuckAct.state.projectiles[0].vx,
      chuckAct.state.projectiles[0].vy
    );
    expect(speedAfter).toBeGreaterThan(speedBefore * 1.35);

    // 3. Matilda: drops an explosive Egg Bomb downward and recoils upward
    let matildaSim = launchBird(createInitialSimState(makeTestLevel('matilda')), 50, 85);
    matildaSim = stepSlingPhysics(matildaSim, 0.15);
    const matildaAct = activateBirdAbility(matildaSim);
    expect(matildaAct.triggered).toBe(true);
    expect(matildaAct.state.projectiles).toHaveLength(2);
    expect(matildaAct.state.projectiles.some((p) => p.isEggBomb && p.vy > 250)).toBe(true);

    // 4. Hal: boomerangs backward (negative vx after settling arc)
    let halSim = launchBird(createInitialSimState(makeTestLevel('hal')), 55, 85);
    halSim = stepSlingPhysics(halSim, 0.15);
    const halAct = activateBirdAbility(halSim);
    expect(halAct.triggered).toBe(true);
    halSim = halAct.state;
    for (let i = 0; i < 45; i++) {
      halSim = stepSlingPhysics(halSim, 1 / 60);
    }
    expect(halSim.projectiles[0]?.vx).toBeLessThan(0);

    // 5. Bomb: mid-air detonation triggers blast burst and clears projectile
    let bombSim = launchBird(createInitialSimState(makeTestLevel('bomb')), 42, 85);
    bombSim = stepSlingPhysics(bombSim, 0.15);
    const bombAct = activateBirdAbility(bombSim);
    expect(bombAct.triggered).toBe(true);
    expect(bombAct.state.bursts.some((b) => b.kind === 'explosion')).toBe(true);

    // 6. Red: sonic push shockwave
    let redSim = launchBird(createInitialSimState(makeTestLevel('red')), 30, 80);
    redSim = stepSlingPhysics(redSim, 0.12);
    const redAct = activateBirdAbility(redSim);
    expect(redAct.triggered).toBe(true);
    expect(redAct.state.bursts.some((b) => b.kind === 'shockwave')).toBe(true);
  });

  it('triggers TNT chain reactions and pendulum rope cuts to defeat pigs', () => {
    const chainLevel: SlingLevel = {
      id: 998,
      world: 'machines',
      title: 'Chain Test',
      birds: ['chuck'],
      blocks: [{ x: 626, y: GROUND_Y - 18, w: 42, h: 36, material: 'tnt' }],
      boulders: [{ x: 560, y: 270, radius: 22, ropeAnchor: { x: 560, y: 170 } }],
      pigs: [{ x: 672, y: GROUND_Y - 18 }],
      recommendedAngle: [44, 52],
      recommendedPower: [85, 95],
      tip: 'Slice the rope!',
      xrayWhy: 'Pendulum drops onto TNT!',
    };

    // Aim Chuck at 48° / 92% power right through the rope segment (x=560, y=170..270)
    let sim = createInitialSimState(chainLevel);
    sim = launchBird(sim, 48, 92);
    for (let f = 0; f < 300 && (sim.phase === 'flying' || sim.phase === 'settling'); f++) {
      sim = stepSlingPhysics(sim, 1 / 60);
    }

    // Verify rope was snapped, TNT exploded, and the sheltered pig was defeated!
    expect(sim.blocks.find((b) => b.shape === 'circle')?.ropeAnchor?.cut).toBe(true);
    expect(sim.pigs.filter((p) => !p.popped)).toHaveLength(0);
    expect(sim.phase).toBe('won');
  });

  it('evaluates shot grades and generates actionable voice & visual coaching cues', () => {
    const baseTel = {
      birdType: 'red' as BirdType,
      angleDeg: 44,
      powerPct: 88,
      usedAbility: false,
      hitKeystone: false,
      goldenEggHit: false,
      damageDealt: 0,
      hitStoneWithLightBird: false,
      firstTouchX: null as number | null,
      firstTouchY: null as number | null,
      peakY: 220,
      pigsBefore: 2,
      blocksBefore: 4,
      tntTriggered: 0,
      targetMinX: 600,
      targetMaxX: 700,
      targetTopY: 360,
    };

    // Undershot due to low power (55%) -> prompts pulling farther back
    const lowPowerRes = evaluateShotOutcome(
      { ...baseTel, angleDeg: 40, powerPct: 55, firstTouchX: 410, firstTouchY: GROUND_Y },
      2,
      4,
      [{ x: SLING_X, y: 382 }, { x: 410, y: GROUND_Y }],
      1.0
    );
    expect(lowPowerRes.grade).toBe('undershot');
    expect(lowPowerRes.adjustmentCue).toBe('more_power');
    expect(lowPowerRes.coachSpeech).toMatch(/farther back/i);

    // Undershot due to flat angle (16° at 85% power) -> prompts tilting up toward 45° sweet spot
    const flatAngleRes = evaluateShotOutcome(
      { ...baseTel, angleDeg: 16, powerPct: 85, firstTouchX: 430, firstTouchY: GROUND_Y },
      2,
      4,
      [{ x: SLING_X, y: 382 }, { x: 430, y: GROUND_Y }],
      1.0
    );
    expect(flatAngleRes.grade).toBe('undershot');
    expect(flatAngleRes.adjustmentCue).toBe('up_angle');
    expect(flatAngleRes.coachSpeech).toMatch(/45-degree sweet spot/i);

    // Overshot (sailed past x=700)
    const overRes = evaluateShotOutcome(
      { ...baseTel, angleDeg: 48, powerPct: 100, firstTouchX: 860, firstTouchY: GROUND_Y },
      2,
      4,
      [{ x: SLING_X, y: 382 }, { x: 860, y: GROUND_Y }],
      1.0
    );
    expect(overRes.grade).toBe('overshot');
    expect(['less_power', 'down_angle']).toContain(overRes.adjustmentCue);

    // Phenomenal keystone collapse!
    const greatRes = evaluateShotOutcome(
      { ...baseTel, damageDealt: 120, hitKeystone: true, firstTouchX: 620, firstTouchY: 430 },
      0,
      1,
      [{ x: SLING_X, y: 382 }, { x: 620, y: 430 }],
      1.0
    );
    expect(greatRes.grade).toBe('phenomenal');
    expect(greatRes.adjustmentCue).toBe('great');
    expect(greatRes.coachSpeech).toMatch(/gravity topple/i);
  });

  it('renders Sling Birds UI controls, X-Ray Hint, Sandbox Builder, and enforces the 30-Minute Adult Approval Gate', () => {
    // Verify timer persistence across quick re-entry vs 30-minute break
    const t0 = 1_700_000_000_000;
    saveContinuousPlaySeconds(mockProfile.id, 900, t0);
    expect(loadContinuousPlaySeconds(mockProfile.id, t0 + 60_000)).toBe(900);
    expect(
      loadContinuousPlaySeconds(mockProfile.id, t0 + CONTINUOUS_PLAY_LIMIT_SEC * 1000 + 1000)
    ).toBe(0);

    // 1. Normal active session (< 30 mins)
    saveContinuousPlaySeconds(mockProfile.id, 120, Date.now());
    const { unmount } = render(
      <SlingBirds profile={mockProfile} theme={mockTheme} onExit={vi.fn()} />
    );

    expect(screen.getByText(/Sling Birds: Angles & Physics Lab/i)).toBeTruthy();
    expect(screen.getByText(/⏳ 28:00/)).toBeTruthy();

    // Angle & Power controls update displayed readouts
    fireEvent.click(screen.getByLabelText('Increase angle'));
    fireEvent.click(screen.getByLabelText('Increase power'));

    // Toggle Engineer X-Ray Hint
    const xrayBtn = screen.getByRole('button', { name: /X-Ray Hint/i });
    expect(xrayBtn.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(xrayBtn);
    expect(xrayBtn.getAttribute('aria-pressed')).toBe('true');

    // Sequential locking in UI: Mission 2 and World 2 cannot be entered before Mission 1 is cleared
    expect(screen.getByText(/Lv 1: Double-Decker Cabin/i)).toBeTruthy();
    const lockedMarsChip = screen.getByRole('button', { name: /Red Mars is locked/i });
    fireEvent.click(lockedMarsChip);
    expect(screen.getByText(/Lv 1: Double-Decker Cabin/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Levels \(1\/72\)/i }));
    const m2LockedBtn = screen.getByRole('button', { name: 'Mission 2 locked' });
    expect(m2LockedBtn.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(m2LockedBtn);
    // Still on Mission 1!
    expect(screen.getByText(/Lv 1: Double-Decker Cabin/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '✕' }));

    // Toggle Sandbox Builder mode
    const sandboxBtn = screen.getByRole('button', { name: /Sandbox Builder/i });
    fireEvent.click(sandboxBtn);
    expect(screen.getByRole('button', { name: /Back to 72 Missions/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Clear Field/i })).toBeTruthy();

    unmount();

    // Once Mission 1 has 1 star, Mission 2 is selectable while Mission 3 stays locked
    localStorage.setItem(`rlw.slingBirds.pro.stars.${mockProfile.id}`, JSON.stringify({ 1: 1 }));
    const { unmount: unmount2 } = render(
      <SlingBirds profile={mockProfile} theme={mockTheme} onExit={vi.fn()} />
    );
    fireEvent.click(screen.getByRole('button', { name: /Levels \(1\/72\)/i }));
    expect(screen.getByRole('button', { name: 'Mission 3 locked' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Mission 2' }));
    expect(screen.getByText(/Lv 2: Ice Palace Row/i)).toBeTruthy();
    unmount2();

    // 2. Enforce 30-minute continuous play lock at 1800s requiring Grown-Up Gate approval
    expect(CONTINUOUS_PLAY_LIMIT_SEC).toBe(1800);
    saveContinuousPlaySeconds(mockProfile.id, CONTINUOUS_PLAY_LIMIT_SEC, Date.now());

    render(<SlingBirds profile={mockProfile} theme={mockTheme} onExit={vi.fn()} />);

    expect(screen.getByText(/30-Minute Sling Break!/i)).toBeTruthy();
    expect(screen.getByText(/⏳ 0:00/)).toBeTruthy();

    // Launch button is disabled while locked
    const launchBtn = screen.getByRole('button', { name: /Launch/i }) as HTMLButtonElement;
    expect(launchBtn.disabled).toBe(true);

    // Clicking Grown-Up Approve opens the Adult Math Gate!
    fireEvent.click(screen.getByRole('button', { name: /Grown-Up Approve/i }));
    expect(screen.getByText(/Grown-ups only/i)).toBeTruthy();
  });

  it('plays audio explainers at the start of every world and whenever a level introduces a new mechanic', () => {
    // 1. Every single world has a complete "what is different" + "why it matters" audio briefing
    for (const w of GRAVITY_WORLDS) {
      const exp = WORLD_EXPLAINERS[w.id];
      expect(exp.whatIsDifferent.length).toBeGreaterThan(20);
      expect(exp.whyItMatters.length).toBeGreaterThan(20);
      expect(exp.spokenScript.length).toBeGreaterThan(40);
    }

    // 2. Simulating sequential progression Lv 1..72 triggers all 8 world briefings and every new mechanic
    const seenWorlds = new Set<GravityWorldId>();
    const seenMechs = new Set<MechanicExplainerId>();
    const worldStarts: number[] = [];
    const triggeredMechs = new Map<number, MechanicExplainerId>();

    for (const lvl of SLING_BIRDS_LEVELS) {
      const plan = planLevelEntryExplainer(lvl, seenWorlds, seenMechs, 'Rowan');
      if (plan.shouldOpenWorldCard) {
        worldStarts.push(lvl.id);
        expect(plan.immediateSpeech).toBeTruthy();
        seenWorlds.add(lvl.world);
        for (const m of plan.mechanicsToMarkSeen) seenMechs.add(m);
        // Simulate dismissing the World Briefing Card ("Let's Play!")
        const afterCard = planLevelEntryExplainer(lvl, seenWorlds, seenMechs, 'Rowan');
        if (afterCard.primaryNewMechanic && afterCard.immediateSpeech) {
          triggeredMechs.set(lvl.id, afterCard.primaryNewMechanic.id);
          for (const m of afterCard.mechanicsToMarkSeen) seenMechs.add(m);
        }
      } else if (plan.primaryNewMechanic && plan.immediateSpeech) {
        triggeredMechs.set(lvl.id, plan.primaryNewMechanic.id);
        for (const m of plan.mechanicsToMarkSeen) seenMechs.add(m);
      }
    }

    expect(worldStarts).toEqual([1, 10, 19, 28, 37, 46, 55, 64]);
    expect(triggeredMechs.get(2)).toBe('bird_blues');
    expect(triggeredMechs.get(3)).toBe('bird_chuck');
    expect(triggeredMechs.get(4)).toBe('bird_matilda');
    expect(triggeredMechs.get(5)).toBe('bird_bomb');
    expect(triggeredMechs.get(6)).toBe('mat_tnt');
    expect(triggeredMechs.get(7)).toBe('mat_steel_shield');
    expect(triggeredMechs.get(8)).toBe('bird_terence');
    expect(triggeredMechs.get(9)).toBe('mech_golden_egg');
    expect(triggeredMechs.get(10)).toBe('mech_ramp');
    expect(triggeredMechs.get(11)).toBe('mech_seesaw');
    expect(triggeredMechs.get(12)).toBe('mech_pendulum');
    expect(triggeredMechs.get(13)).toBe('mech_bounce_pad');
    expect(triggeredMechs.get(15)).toBe('bird_hal');
    expect(triggeredMechs.get(22)).toBe('wind_lunar_jet');
    expect(triggeredMechs.get(30)).toBe('wind_volcano_updraft');
    expect(triggeredMechs.get(38)).toBe('wind_mars_dust_devil');
    expect(triggeredMechs.get(47)).toBe('wind_reef_bubbles');
    expect(triggeredMechs.get(57)).toBe('wind_jupiter_storm');
    expect(triggeredMechs.get(67)).toBe('wind_comet_jet');

    // On-demand briefing covers world physics + level strategy + why it matters without raw °/× symbols
    const reefBrief = buildLevelAudioBriefing(SLING_BIRDS_LEVELS[45]);
    expect(reefBrief).toMatch(/Coral Reef/i);
    expect(reefBrief).not.toMatch(/[°×]/);

    // 3. UI check: World 1 opens briefing card & speaks, dismissing closes it, Lv 2 speaks Blues/Ice explainer
    const speakMock = vi.mocked(speak);
    speakMock.mockClear();
    saveContinuousPlaySeconds(mockProfile.id, 30, Date.now());
    localStorage.setItem(`rlw.slingBirds.pro.stars.${mockProfile.id}`, JSON.stringify({ 1: 2 }));

    render(<SlingBirds profile={mockProfile} theme={mockTheme} onExit={vi.fn()} />);

    expect(screen.getByRole('dialog', { name: /World physics briefing/i })).toBeTruthy();
    expect(speakMock).toHaveBeenCalledWith(expect.stringMatching(/Welcome to Sunny Meadow/i));

    fireEvent.click(screen.getByRole('button', { name: /Let’s Play/i }));
    expect(screen.queryByRole('dialog', { name: /World physics briefing/i })).toBeNull();

    // Jump to unlocked Mission 2 -> automatically speaks Blues & Ice explainer and shows spotlight badge!
    speakMock.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /Levels \(1\/72\)/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Mission 2' }));

    expect(speakMock).toHaveBeenCalledWith(expect.stringMatching(/fragile ice/i));
    expect(screen.getByText(/New in This Mission/i)).toBeTruthy();

    // On-demand Explain Level button speaks the current mission briefing anytime
    speakMock.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /Explain Level/i }));
    expect(speakMock).toHaveBeenCalledWith(expect.stringMatching(/Ice Palace Row/i));
  });

  it('supports natural pull-back Chromecast remote aiming, sweet-spot snap, and Back-toggle TV Quick-Bar', () => {
    // 1. Pure natural pull-back kinematics: Left pulls band back (MORE power), Right eases off (LESS power)
    const pullHarder = computeNextRemoteAim({ angleDeg: 40, powerPct: 80, dir: 'left', holdCount: 0 });
    expect(pullHarder.powerPct).toBe(85);
    const easeOff = computeNextRemoteAim({ angleDeg: 40, powerPct: 80, dir: 'right', holdCount: 0 });
    expect(easeOff.powerPct).toBe(75);

    // Hold acceleration moves faster & crossing 45° snaps cleanly onto the 45° sweet spot!
    const fastPull = computeNextRemoteAim({ angleDeg: 40, powerPct: 70, dir: 'left', holdCount: 5 });
    expect(fastPull.powerPct).toBe(80);
    const snap45 = computeNextRemoteAim({ angleDeg: 43, powerPct: 85, dir: 'up', holdCount: 0 });
    expect(snap45.angleDeg).toBe(45);
    expect(snap45.hitSweetSpot).toBe(true);

    // 2. TV UI: Back once steps out of slingshot into TV Tools Quick-Bar; X-Ray returns to Slingshot Aiming!
    document.documentElement.classList.add('tv-mode', 'device-tv');
    try {
      saveContinuousPlaySeconds(mockProfile.id, 20, Date.now());
      const onExitMock = vi.fn();
      render(<SlingBirds profile={mockProfile} theme={mockTheme} onExit={onExitMock} />);

      // Dismiss opening World 1 briefing -> lands directly in Slingshot Aiming (data-nav-lock="1")
      fireEvent.click(screen.getByRole('button', { name: /Let’s Play/i }));
      expect(document.body.getAttribute('data-nav-lock')).toBe('1');

      // Pressing ArrowLeft pulls the slingshot band harder (85% -> 90%)
      fireEvent.keyDown(window, { key: 'ArrowLeft' });
      expect(screen.getAllByText(/⚡ 90%/).length).toBeGreaterThan(0);

      // Pressing ArrowUp twice from 42° -> 45° ⭐ sweet spot!
      fireEvent.keyDown(window, { key: 'ArrowUp' });
      expect(screen.getAllByText(/45° ⭐/).length).toBeGreaterThan(0);

      // Pressing Back ONCE steps out to the TV Tools Menu instead of exiting the game!
      let fakeNow = Date.now() + 1000;
      const nowSpy = vi.spyOn(Date, 'now').mockImplementation(() => fakeNow);
      let handled1 = false;
      act(() => {
        handled1 = handleBack();
      });
      expect(handled1).toBe(true);
      expect(onExitMock).not.toHaveBeenCalled();
      expect(document.body.getAttribute('data-nav-lock')).toBeNull();
      expect(screen.getByText(/Tools Menu:/i)).toBeTruthy();

      // Selecting X-Ray Hint from the TV Tools Menu activates X-Ray AND returns D-Pad to Slingshot Aiming!
      fireEvent.click(screen.getByRole('button', { name: /X-Ray Hint/i }));
      expect(document.body.getAttribute('data-nav-lock')).toBe('1');

      // Stepping out with Back once -> Tools Menu, then Back a SECOND time falls through to root exit
      fakeNow += 500;
      let handled2 = false;
      act(() => {
        handled2 = handleBack();
      });
      expect(handled2).toBe(true);
      expect(document.body.getAttribute('data-nav-lock')).toBeNull();
      fakeNow += 500;
      let handled3 = true;
      act(() => {
        handled3 = handleBack();
      });
      expect(handled3).toBe(false);
      nowSpy.mockRestore();
    } finally {
      document.documentElement.classList.remove('tv-mode', 'device-tv');
    }
  });

  it('keeps early pigs within ballistic reach and dynamically adapts Live X-Ray Hint to surviving or shielded pigs', () => {
    // 1. Early Sunny Meadow missions (1.0x gravity) never place pigs out of ballistic range or on dark steel outposts before Lv 7
    const meadowLevels = SLING_BIRDS_LEVELS.filter((l) => l.world === 'meadow');
    for (const lvl of meadowLevels) {
      for (const p of lvl.pigs) {
        expect(p.x, `${lvl.title} pig x=${p.x} must be within 1.0x ballistic range`).toBeLessThanOrEqual(835);
      }
      if (lvl.id < 7) {
        expect(
          lvl.blocks.some((b) => b.material === 'steel'),
          `${lvl.title} should not have unannounced dark steel blocks before Lv 7`
        ).toBe(false);
      }
    }

    // 2. After clearing the main 3-floor tower on Lv 3 (Timber Skyscraper), Live X-Ray retargets the single remaining pig!
    const lv3 = SLING_BIRDS_LEVELS.find((l) => l.id === 3)!;
    const baseLv3 = createInitialSimState(lv3);
    const cleanupSim = {
      ...baseLv3,
      queue: ['red' as BirdType],
      pigs: baseLv3.pigs.map((p, idx) => (idx === 0 ? { ...p } : { ...p, popped: true })),
    };
    const cleanupHint = computeLiveXrayHint(cleanupSim);
    expect(cleanupHint.targetPoint?.x).toBeCloseTo(baseLv3.pigs[0].x, 0);
    expect(cleanupHint.guideTrail.length).toBeGreaterThan(4);
    expect(cleanupHint.speechText).toMatch(/last piggy/i);

    // Firing Red at the exact angle & power recommended by Live X-Ray pops the remaining pig!
    let verifySim = launchBird(cleanupSim, cleanupHint.bestAngleDeg, cleanupHint.bestPowerPct);
    for (let f = 0; f < 260 && (verifySim.phase === 'flying' || verifySim.phase === 'settling'); f++) {
      verifySim = stepSlingPhysics(verifySim, 1 / 60);
    }
    expect(verifySim.pigs[0].popped).toBe(true);

    // 3. When a pig is sheltered behind an unbreakable steel wall + roof (Lv 15 Hal's Back Door),
    //    Live X-Ray automatically spots that Hal's mid-air Boomerang superpower is needed and places the ⭐ star!
    const lv15 = SLING_BIRDS_LEVELS.find((l) => l.id === 15)!;
    const baseLv15 = createInitialSimState(lv15);
    const kingOnlySim = {
      ...baseLv15,
      queue: ['hal' as BirdType],
      pigs: baseLv15.pigs.map((p) => (p.king ? { ...p } : { ...p, popped: true })),
    };
    const halHint = computeLiveXrayHint(kingOnlySim);
    expect(halHint.abilityTapPoint).not.toBeNull();
    expect(halHint.abilityTapPoint?.label).toBe('BOOMERANG');
    expect(halHint.speechText).toMatch(/boomerang/i);
  });
});

