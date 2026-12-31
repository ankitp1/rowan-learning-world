/**
 * Sling Birds: Physics & Angles Lab — 2D Rigid-Body Impulse Solver, Simple Machines,
 * Shot-Quality Diagnostic Coach, 7 Classic Feathered Birds & 24 Curated Gravity Missions.
 *
 * Designed for Rowan (age 5) across Touchscreen, iPad (including iOS 9.3.5 Canvas 2D),
 * Desktop, and Chromecast with Google TV D-pad Remote.
 */

export type BirdType = 'red' | 'blues' | 'chuck' | 'bomb' | 'matilda' | 'hal' | 'terence';
export type MaterialType = 'ice' | 'wood' | 'stone' | 'tnt' | 'boulder' | 'steel';
export type GravityWorldId = 'meadow' | 'machines' | 'moon' | 'volcano';
export type ShotGrade = 'phenomenal' | 'good' | 'partial' | 'overshot' | 'undershot';

export interface BirdMeta {
  type: BirdType;
  name: string;
  color: string;
  bellyColor: string;
  radius: number;
  mass: number;
  powerName: string;
  powerTip: string;
  bestAgainst: string;
}

export const BIRD_ROSTER: Record<BirdType, BirdMeta> = {
  red: {
    type: 'red',
    name: 'Red',
    color: '#ef4444',
    bellyColor: '#fecaca',
    radius: 17,
    mass: 1.4,
    powerName: 'Sonic Push!',
    powerTip: 'Tap mid-air for a sonic shockwave push!',
    bestAgainst: 'Shaky legs & tall towers',
  },
  blues: {
    type: 'blues',
    name: 'The Blues',
    color: '#38bdf8',
    bellyColor: '#e0f2fe',
    radius: 13,
    mass: 0.9,
    powerName: 'Triple Split!',
    powerTip: 'Tap mid-air to split into 3 birds!',
    bestAgainst: '🧊 Glass & Ice roofs (3× damage!)',
  },
  chuck: {
    type: 'chuck',
    name: 'Chuck',
    color: '#facc15',
    bellyColor: '#fef9c3',
    radius: 16,
    mass: 1.25,
    powerName: 'Turbo Dash!',
    powerTip: 'Tap mid-air to rocket straight forward!',
    bestAgainst: '🪵 Wood beams (3× damage!)',
  },
  bomb: {
    type: 'bomb',
    name: 'Bomb',
    color: '#1e293b',
    bellyColor: '#64748b',
    radius: 20,
    mass: 2.1,
    powerName: 'Mega Blast!',
    powerTip: 'Tap mid-air (or hit!) for an explosive blast!',
    bestAgainst: '🪨 Heavy Stone walls',
  },
  matilda: {
    type: 'matilda',
    name: 'Matilda',
    color: '#f8fafc',
    bellyColor: '#fde68a',
    radius: 19,
    mass: 1.5,
    powerName: 'Egg Bomb Drop!',
    powerTip: 'Tap mid-air above targets to drop an Egg Bomb!',
    bestAgainst: 'High walls & Seesaw Levers',
  },
  hal: {
    type: 'hal',
    name: 'Hal',
    color: '#22c55e',
    bellyColor: '#dcfce7',
    radius: 17,
    mass: 1.35,
    powerName: 'Boomerang!',
    powerTip: 'Shoot high over a wall, then tap to boomerang back!',
    bestAgainst: 'Backside weak spots',
  },
  terence: {
    type: 'terence',
    name: 'Terence',
    color: '#991b1b',
    bellyColor: '#fca5a5',
    radius: 26,
    mass: 4.8,
    powerName: 'Giant Smash!',
    powerTip: 'Super heavy mass — bulldozes straight through stone!',
    bestAgainst: '🪨 Thick Stone & multi-wall forts',
  },
};

export interface GravityWorldMeta {
  id: GravityWorldId;
  name: string;
  badge: string;
  gravityScale: number;
  gravityLabel: string;
  skyTop: string;
  skyBottom: string;
  groundTop: string;
  groundFill: string;
  hillColor: string;
  accent: string;
  scienceLesson: string;
}

export const GRAVITY_WORLDS: GravityWorldMeta[] = [
  {
    id: 'meadow',
    name: 'Sunny Meadow',
    badge: '🌍',
    gravityScale: 1.0,
    gravityLabel: '1.0× Earth Gravity',
    skyTop: '#0284c7',
    skyBottom: '#bae6fd',
    groundTop: '#22c55e',
    groundFill: '#15803d',
    hillColor: '#38bdf8',
    accent: '#4ade80',
    scienceLesson: '45° flies the farthest! Knock out bottom legs so gravity topples the roof.',
  },
  {
    id: 'machines',
    name: 'Gadget Canyon',
    badge: '⚙️',
    gravityScale: 1.0,
    gravityLabel: '1.0× Simple Machines',
    skyTop: '#b45309',
    skyBottom: '#fde68a',
    groundTop: '#d97706',
    groundFill: '#78350f',
    hillColor: '#f59e0b',
    accent: '#fbbf24',
    scienceLesson: 'Use Ramps, Seesaw Levers, Swinging Pendulums & Bouncy Pads for chain reactions!',
  },
  {
    id: 'moon',
    name: 'Moon Crater',
    badge: '🌙',
    gravityScale: 0.44,
    gravityLabel: '0.44× Low Moon Gravity',
    skyTop: '#090d16',
    skyBottom: '#1e293b',
    groundTop: '#94a3b8',
    groundFill: '#475569',
    hillColor: '#334155',
    accent: '#38bdf8',
    scienceLesson: 'Low Moon gravity pulls gently — birds float way farther even at lower angles!',
  },
  {
    id: 'volcano',
    name: 'Giant Volcano',
    badge: '🪐',
    gravityScale: 1.48,
    gravityLabel: '1.48× Heavy Gravity',
    skyTop: '#450a0a',
    skyBottom: '#c2410c',
    groundTop: '#57534e',
    groundFill: '#292524',
    hillColor: '#7c2d12',
    accent: '#fb7185',
    scienceLesson: 'Heavy gravity pulls down fast! Aim higher (55°–65°) and pull more power!',
  },
];

export const WORLD_WIDTH = 1000;
export const WORLD_HEIGHT = 540;
export const GROUND_Y = 472;
export const SLING_X = 148;
export const SLING_Y = 382;
export const BASE_GRAVITY = 630; // px / s^2 at 1.0x Earth gravity (45° @ 90% power lands right at x≈708!)
export const MAX_LAUNCH_SPEED = 660; // px / s at 100% power

export interface BlockSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  material: MaterialType;
  angle?: number; // radians
  isStatic?: boolean; // true for ramps, ledges, walls
  isKeystone?: boolean; // highlighted by Engineer X-Ray Vision!
  pivot?: boolean; // true for seesaw lever plank rotating around its center (x, y)!
}

export interface BoulderSpec {
  x: number;
  y: number;
  radius: number;
  ropeAnchor?: { x: number; y: number }; // pendulum wrecking ball if present!
}

export interface PigSpec {
  x: number;
  y: number;
  radius?: number;
  helmet?: boolean;
  king?: boolean;
}

export interface BouncePadSpec {
  x: number;
  y: number;
  w: number;
  angle?: number; // radians
  restitution?: number;
}

export interface WindZoneSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  upwardAccel: number;
}

export interface SlingLevel {
  id: number;
  world: GravityWorldId;
  title: string;
  birds: BirdType[];
  blocks: BlockSpec[];
  boulders?: BoulderSpec[];
  pigs: PigSpec[];
  bouncePads?: BouncePadSpec[];
  windZones?: WindZoneSpec[];
  goldenEgg?: { x: number; y: number };
  recommendedAngle: [number, number]; // [minDeg, maxDeg] for X-Ray hint
  recommendedPower: [number, number]; // [minPct, maxPct]
  tip: string;
  xrayWhy: string;
}

/* ==================== LIVE SIMULATION STATE TYPES ==================== */

export interface SimBlock {
  id: number;
  shape: 'box' | 'circle';
  x: number;
  y: number;
  w: number;
  h: number;
  radius: number;
  vx: number;
  vy: number;
  angle: number;
  omega: number;
  mass: number;
  invMass: number;
  invInertia: number;
  material: MaterialType;
  hp: number;
  maxHp: number;
  isStatic: boolean;
  isPivot: boolean;
  pivotX: number;
  pivotY: number;
  isKeystone: boolean;
  ropeAnchor: { x: number; y: number; length: number; cut: boolean } | null;
}

export interface SimPig {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  omega: number;
  radius: number;
  mass: number;
  invMass: number;
  hp: number;
  maxHp: number;
  helmet: boolean;
  king: boolean;
  popped: boolean;
}

export interface ActiveProjectile {
  id: number;
  birdType: BirdType;
  isEggBomb?: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  omega: number;
  radius: number;
  mass: number;
  usedAbility: boolean;
  hasCollided: boolean;
  bombFuseSec: number | null; // counts down after Bomb hits
  boomerangActive: boolean;
  trail: { x: number; y: number }[];
  restTimer: number;
  done: boolean;
}

export interface VisualBurst {
  id: number;
  x: number;
  y: number;
  kind: 'explosion' | 'pop' | 'shatter' | 'shockwave' | 'sparkle' | 'label';
  color: string;
  text?: string;
  age: number;
  duration: number;
  radius: number;
}

export interface GhostShotRecord {
  shotNumber: number;
  birdType: BirdType;
  angleDeg: number;
  powerPct: number;
  grade: ShotGrade;
  badgeText: string;
  coachSpeech: string;
  adjustmentCue: 'up_angle' | 'down_angle' | 'more_power' | 'less_power' | 'tap_power' | 'great';
  suggestedAngleDeg?: number;
  points: { x: number; y: number }[];
  markerPoint: { x: number; y: number } | null;
}

export interface CurrentShotTelemetry {
  birdType: BirdType;
  angleDeg: number;
  powerPct: number;
  usedAbility: boolean;
  pigsBefore: number;
  blocksBefore: number;
  damageDealt: number;
  tntTriggered: number;
  hitKeystone: boolean;
  goldenEggHit: boolean;
  hitStoneWithLightBird: boolean;
  firstTouchX: number | null;
  firstTouchY: number | null;
  peakY: number;
  targetMinX: number;
  targetMaxX: number;
  targetTopY: number;
}

export interface SlingSimState {
  level: SlingLevel;
  gravityScale: number;
  queue: BirdType[];
  projectiles: ActiveProjectile[];
  blocks: SimBlock[];
  pigs: SimPig[];
  bouncePads: BouncePadSpec[];
  windZones: WindZoneSpec[];
  goldenEgg: { x: number; y: number; collected: boolean } | null;
  bursts: VisualBurst[];
  ghostShots: GhostShotRecord[];
  telemetry: CurrentShotTelemetry | null;
  score: number;
  shakeTimer: number;
  phase: 'aiming' | 'flying' | 'settling' | 'won' | 'lost';
  settleTimer: number;
  nextId: number;
}

export const CONTINUOUS_PLAY_LIMIT_SEC = 30 * 60; // 30 minutes mandatory adult check

export function materialBaseHp(mat: MaterialType): number {
  switch (mat) {
    case 'ice':
      return 38;
    case 'wood':
      return 74;
    case 'stone':
      return 155;
    case 'tnt':
      return 20;
    case 'boulder':
      return 420;
    case 'steel':
      return 99999;
  }
}

export function materialDensity(mat: MaterialType): number {
  switch (mat) {
    case 'ice':
      return 0.0008;
    case 'wood':
      return 0.0012;
    case 'stone':
      return 0.0026;
    case 'tnt':
      return 0.0011;
    case 'boulder':
      return 0.0032;
    case 'steel':
      return 0.005;
  }
}

/** Computes launch velocity vector from angle in degrees (0=right, 90=straight up) and power 10..100%. */
export function computeLaunchVelocity(angleDeg: number, powerPct: number): { vx: number; vy: number } {
  const clampedDeg = Math.max(-15, Math.min(86, angleDeg));
  const clampedPow = Math.max(10, Math.min(100, powerPct));
  const rad = (clampedDeg * Math.PI) / 180;
  const speed = (clampedPow / 100) * MAX_LAUNCH_SPEED;
  return {
    vx: Math.cos(rad) * speed,
    vy: -Math.sin(rad) * speed,
  };
}

/** Computes analytical trajectory preview dots under the active world's gravity! */
export function predictTrajectoryArc(
  angleDeg: number,
  powerPct: number,
  gravityScale: number,
  dotCount = 20
): { x: number; y: number }[] {
  const { vx, vy } = computeLaunchVelocity(angleDeg, powerPct);
  const g = BASE_GRAVITY * gravityScale;
  const pts: { x: number; y: number }[] = [];
  for (let i = 1; i <= dotCount; i++) {
    const t = i * 0.085;
    const x = SLING_X + vx * t;
    const y = SLING_Y + vy * t + 0.5 * g * t * t;
    if (x > WORLD_WIDTH + 20 || y > GROUND_Y + 10) break;
    pts.push({ x, y });
  }
  return pts;
}

export function createInitialSimState(level: SlingLevel, customGravityScale?: number): SlingSimState {
  const worldMeta = GRAVITY_WORLDS.find((w) => w.id === level.world) || GRAVITY_WORLDS[0];
  const gravityScale = customGravityScale ?? worldMeta.gravityScale;
  let nextId = 1;

  const blocks: SimBlock[] = level.blocks.map((b) => {
    const isStatic = Boolean(b.isStatic);
    const isPivot = Boolean(b.pivot);
    const area = b.w * b.h;
    const mass = isStatic ? 0 : Math.max(0.8, area * materialDensity(b.material));
    const inertia = (mass * (b.w * b.w + b.h * b.h)) / 12;
    const hp = isStatic || isPivot ? 99999 : materialBaseHp(b.material);
    return {
      id: nextId++,
      shape: 'box',
      x: b.x,
      y: b.y,
      w: b.w,
      h: b.h,
      radius: Math.hypot(b.w, b.h) * 0.5,
      vx: 0,
      vy: 0,
      angle: b.angle ?? 0,
      omega: 0,
      mass,
      invMass: isStatic || isPivot ? 0 : 1 / mass,
      invInertia: isStatic ? 0 : 1 / Math.max(400, inertia),
      material: b.material,
      hp,
      maxHp: hp,
      isStatic,
      isPivot,
      pivotX: b.x,
      pivotY: b.y,
      isKeystone: Boolean(b.isKeystone),
      ropeAnchor: null,
    };
  });

  for (const bd of level.boulders ?? []) {
    const area = Math.PI * bd.radius * bd.radius;
    const mass = Math.max(2.2, area * materialDensity('boulder'));
    const inertia = 0.5 * mass * bd.radius * bd.radius;
    const ropeLen = bd.ropeAnchor
      ? Math.hypot(bd.x - bd.ropeAnchor.x, bd.y - bd.ropeAnchor.y)
      : 0;
    blocks.push({
      id: nextId++,
      shape: 'circle',
      x: bd.x,
      y: bd.y,
      w: bd.radius * 2,
      h: bd.radius * 2,
      radius: bd.radius,
      vx: 0,
      vy: 0,
      angle: 0,
      omega: 0,
      mass,
      invMass: 1 / mass,
      invInertia: 1 / Math.max(300, inertia),
      material: 'boulder',
      hp: materialBaseHp('boulder'),
      maxHp: materialBaseHp('boulder'),
      isStatic: false,
      isPivot: false,
      pivotX: bd.x,
      pivotY: bd.y,
      isKeystone: false,
      ropeAnchor: bd.ropeAnchor
        ? { x: bd.ropeAnchor.x, y: bd.ropeAnchor.y, length: ropeLen, cut: false }
        : null,
    });
  }

  const pigs: SimPig[] = level.pigs.map((p) => {
    const radius = p.radius ?? (p.king ? 24 : p.helmet ? 19 : 16);
    const hp = p.king ? 105 : p.helmet ? 72 : 38;
    const mass = p.king ? 2.2 : 1.3;
    return {
      id: nextId++,
      x: p.x,
      y: p.y,
      vx: 0,
      vy: 0,
      angle: 0,
      omega: 0,
      radius,
      mass,
      invMass: 1 / mass,
      hp,
      maxHp: hp,
      helmet: Boolean(p.helmet),
      king: Boolean(p.king),
      popped: false,
    };
  });

  return {
    level,
    gravityScale,
    queue: [...level.birds],
    projectiles: [],
    blocks,
    pigs,
    bouncePads: level.bouncePads ? [...level.bouncePads] : [],
    windZones: level.windZones ? [...level.windZones] : [],
    goldenEgg: level.goldenEgg ? { ...level.goldenEgg, collected: false } : null,
    bursts: [],
    ghostShots: [],
    telemetry: null,
    score: 0,
    shakeTimer: 0,
    phase: 'aiming',
    settleTimer: 0,
    nextId,
  };
}

/** Fires the next bird in `state.queue` at (angleDeg, powerPct). */
export function launchBird(
  state: SlingSimState,
  angleDeg: number,
  powerPct: number
): SlingSimState {
  if (state.phase !== 'aiming' || state.queue.length === 0) return state;

  const birdType = state.queue[0];
  const meta = BIRD_ROSTER[birdType];
  const { vx, vy } = computeLaunchVelocity(angleDeg, powerPct);

  const livingPigs = state.pigs.filter((p) => !p.popped);
  const xs = livingPigs.map((p) => p.x);
  for (const b of state.blocks) {
    if (!b.isStatic && !b.isPivot) xs.push(b.x);
  }
  const targetMinX = xs.length ? Math.min(...xs) - 35 : 520;
  const targetMaxX = xs.length ? Math.max(...xs) + 35 : 850;
  const ys = livingPigs.map((p) => p.y);
  const targetTopY = ys.length ? Math.min(...ys) - 40 : 280;

  const proj: ActiveProjectile = {
    id: state.nextId,
    birdType,
    x: SLING_X,
    y: SLING_Y,
    vx,
    vy,
    angle: Math.atan2(vy, vx),
    omega: 0,
    radius: meta.radius,
    mass: meta.mass,
    usedAbility: false,
    hasCollided: false,
    bombFuseSec: null,
    boomerangActive: false,
    trail: [{ x: SLING_X, y: SLING_Y }],
    restTimer: 0,
    done: false,
  };

  return {
    ...state,
    nextId: state.nextId + 1,
    queue: state.queue.slice(1),
    projectiles: [proj],
    phase: 'flying',
    settleTimer: 0,
    telemetry: {
      birdType,
      angleDeg: Math.round(angleDeg),
      powerPct: Math.round(powerPct),
      usedAbility: false,
      pigsBefore: livingPigs.length,
      blocksBefore: state.blocks.filter((b) => !b.isStatic && !b.isPivot).length,
      damageDealt: 0,
      tntTriggered: 0,
      hitKeystone: false,
      goldenEggHit: false,
      hitStoneWithLightBird: false,
      firstTouchX: null,
      firstTouchY: null,
      peakY: SLING_Y,
      targetMinX,
      targetMaxX,
      targetTopY,
    },
  };
}

function triggerExplosion(
  state: SlingSimState,
  cx: number,
  cy: number,
  blastRadius: number,
  force: number,
  maxDamage: number,
  label = '💥 BOOM!'
) {
  state.shakeTimer = Math.max(state.shakeTimer, 0.38);
  state.bursts.push({
    id: state.nextId++,
    x: cx,
    y: cy,
    kind: 'explosion',
    color: '#f97316',
    text: label,
    age: 0,
    duration: 0.65,
    radius: blastRadius,
  });

  // Push & damage nearby blocks (and chain-detonate adjacent TNTs!)
  const chainTnts: { x: number; y: number }[] = [];
  for (let i = state.blocks.length - 1; i >= 0; i--) {
    const b = state.blocks[i];
    const dx = b.x - cx;
    const dy = b.y - cy;
    const dist = Math.max(12, Math.hypot(dx, dy));
    if (dist > blastRadius) continue;
    const falloff = 1 - dist / blastRadius;
    const nx = dx / dist;
    const ny = dy / dist;

    if (b.isPivot) {
      // Torque on seesaw lever!
      const rx = cx - b.pivotX;
      const ry = cy - b.pivotY;
      const torque = (rx * ny - ry * nx) * force * falloff * 18;
      b.omega += torque * b.invInertia;
      continue;
    }

    if (!b.isStatic) {
      b.vx += (nx * force * falloff) / Math.max(0.8, b.mass);
      b.vy += ((ny - 0.28) * force * falloff) / Math.max(0.8, b.mass);
      b.omega += (nx * ny * 9 * falloff);
      const dmg = maxDamage * falloff;
      b.hp -= dmg;
      if (state.telemetry) {
        state.telemetry.damageDealt += dmg;
        if (b.isKeystone && b.hp <= 0) state.telemetry.hitKeystone = true;
      }
      if (b.hp <= 0) {
        if (b.material === 'tnt') {
          chainTnts.push({ x: b.x, y: b.y });
        }
        state.score += b.material === 'stone' ? 900 : 500;
        state.bursts.push({
          id: state.nextId++,
          x: b.x,
          y: b.y,
          kind: 'shatter',
          color: b.material === 'ice' ? '#7dd3fc' : b.material === 'wood' ? '#d97706' : '#94a3b8',
          age: 0,
          duration: 0.45,
          radius: 26,
        });
        state.blocks.splice(i, 1);
      }
    }
  }

  // Damage & pop pigs inside blast radius
  for (const p of state.pigs) {
    if (p.popped) continue;
    const dx = p.x - cx;
    const dy = p.y - cy;
    const dist = Math.max(10, Math.hypot(dx, dy));
    if (dist > blastRadius) continue;
    const falloff = 1 - dist / blastRadius;
    p.vx += (dx / dist) * force * falloff * 0.85;
    p.vy += (dy / dist - 0.3) * force * falloff * 0.85;
    const dmg = maxDamage * falloff * 1.15;
    p.hp -= dmg;
    if (state.telemetry) state.telemetry.damageDealt += dmg;
    if (p.hp <= 0) {
      popPig(state, p);
    }
  }

  for (const tnt of chainTnts) {
    if (state.telemetry) state.telemetry.tntTriggered++;
    triggerExplosion(state, tnt.x, tnt.y, 138, 560, 185, '🧨 TNT CHAIN!');
  }
}

function popPig(state: SlingSimState, pig: SimPig) {
  if (pig.popped) return;
  pig.popped = true;
  state.score += 5000;
  state.bursts.push({
    id: state.nextId++,
    x: pig.x,
    y: pig.y,
    kind: 'pop',
    color: '#4ade80',
    text: '🐷 POP! +5000',
    age: 0,
    duration: 0.8,
    radius: pig.radius * 2.2,
  });
}

/** Triggers the active bird's mid-air special ability when tapped/pressed before collision! */
export function activateBirdAbility(state: SlingSimState): { state: SlingSimState; triggered: boolean } {
  if (state.phase !== 'flying' || state.projectiles.length === 0) {
    return { state, triggered: false };
  }

  const primary = state.projectiles[0];
  if (primary.usedAbility || primary.done || (primary.hasCollided && primary.birdType !== 'bomb')) {
    return { state, triggered: false };
  }

  const next: SlingSimState = {
    ...state,
    projectiles: state.projectiles.map((p) => ({ ...p, trail: [...p.trail] })),
    blocks: state.blocks.map((b) => ({
      ...b,
      ropeAnchor: b.ropeAnchor ? { ...b.ropeAnchor } : null,
    })),
    pigs: state.pigs.map((p) => ({ ...p })),
    bursts: [...state.bursts],
    telemetry: state.telemetry ? { ...state.telemetry, usedAbility: true } : null,
  };

  const p = next.projectiles[0];
  p.usedAbility = true;

  if (p.birdType === 'red') {
    // Sonic Shockwave push!
    next.bursts.push({
      id: next.nextId++,
      x: p.x,
      y: p.y,
      kind: 'shockwave',
      color: '#ef4444',
      text: '📢 SONIC WAVE!',
      age: 0,
      duration: 0.45,
      radius: 105,
    });
    triggerExplosion(next, p.x, p.y, 105, 340, 48, '📢 SONIC PUSH!');
  } else if (p.birdType === 'blues') {
    // Split into 3 birds (-14 deg, 0 deg, +14 deg)!
    const baseAngle = Math.atan2(p.vy, p.vx);
    const speed = Math.max(280, Math.hypot(p.vx, p.vy) * 1.08);
    const offsets = [-0.24, 0.24];
    for (const dAng of offsets) {
      const ang = baseAngle + dAng;
      next.projectiles.push({
        id: next.nextId++,
        birdType: 'blues',
        x: p.x,
        y: p.y + (dAng < 0 ? -10 : 10),
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        angle: ang,
        omega: 0,
        radius: p.radius,
        mass: p.mass,
        usedAbility: true,
        hasCollided: false,
        bombFuseSec: null,
        boomerangActive: false,
        trail: [{ x: p.x, y: p.y }],
        restTimer: 0,
        done: false,
      });
    }
    next.bursts.push({
      id: next.nextId++,
      x: p.x,
      y: p.y,
      kind: 'sparkle',
      color: '#38bdf8',
      text: '🐦×3 SPLIT!',
      age: 0,
      duration: 0.55,
      radius: 42,
    });
  } else if (p.birdType === 'chuck') {
    // High-velocity straight dash!
    const ang = Math.atan2(p.vy * 0.35, Math.max(120, p.vx));
    const dashSpeed = 860;
    p.vx = Math.cos(ang) * dashSpeed;
    p.vy = Math.sin(ang) * dashSpeed;
    next.bursts.push({
      id: next.nextId++,
      x: p.x,
      y: p.y,
      kind: 'sparkle',
      color: '#facc15',
      text: '⚡ TURBO DASH!',
      age: 0,
      duration: 0.5,
      radius: 40,
    });
  } else if (p.birdType === 'bomb') {
    // Immediate mid-air or post-hit detonation!
    triggerExplosion(next, p.x, p.y, 150, 620, 210, '💣 MEGA BLAST!');
    p.done = true;
  } else if (p.birdType === 'matilda') {
    // Drop explosive Egg Bomb straight down, propel Matilda up-forward!
    next.projectiles.push({
      id: next.nextId++,
      birdType: 'matilda',
      isEggBomb: true,
      x: p.x,
      y: p.y + 14,
      vx: p.vx * 0.12,
      vy: 470,
      angle: Math.PI / 2,
      omega: 0,
      radius: 13,
      mass: 1.8,
      usedAbility: true,
      hasCollided: false,
      bombFuseSec: null,
      boomerangActive: false,
      trail: [{ x: p.x, y: p.y + 14 }],
      restTimer: 0,
      done: false,
    });
    p.vy = -360;
    p.vx = Math.max(240, p.vx * 1.1);
    next.bursts.push({
      id: next.nextId++,
      x: p.x,
      y: p.y,
      kind: 'sparkle',
      color: '#fef08a',
      text: '🥚 EGG BOMB!',
      age: 0,
      duration: 0.55,
      radius: 36,
    });
  } else if (p.birdType === 'hal') {
    // Boomerang backward acceleration!
    p.boomerangActive = true;
    p.vy = Math.min(p.vy, 70);
    p.omega = -16;
    next.bursts.push({
      id: next.nextId++,
      x: p.x,
      y: p.y,
      kind: 'sparkle',
      color: '#4ade80',
      text: '🪃 BOOMERANG!',
      age: 0,
      duration: 0.6,
      radius: 44,
    });
  } else if (p.birdType === 'terence') {
    // Ground-shaking battle roar + slight downward smash boost!
    p.vx *= 1.15;
    p.vy += 90;
    next.shakeTimer = 0.2;
    next.bursts.push({
      id: next.nextId++,
      x: p.x,
      y: p.y,
      kind: 'shockwave',
      color: '#dc2626',
      text: '💪 GIANT SMASH!',
      age: 0,
      duration: 0.45,
      radius: 60,
    });
  }

  return { state: next, triggered: true };
}

/* ==================== 2D COLLISION & RIGID-BODY SOLVER HELPERS ==================== */

function circleVsOrientedBox(
  cx: number,
  cy: number,
  cr: number,
  box: { x: number; y: number; w: number; h: number; angle: number }
): { hit: boolean; nx: number; ny: number; depth: number; contactX: number; contactY: number } {
  const cos = Math.cos(-box.angle);
  const sin = Math.sin(-box.angle);
  const dx = cx - box.x;
  const dy = cy - box.y;
  const localX = dx * cos - dy * sin;
  const localY = dx * sin + dy * cos;

  const hw = box.w * 0.5;
  const hh = box.h * 0.5;
  const closestX = Math.max(-hw, Math.min(hw, localX));
  const closestY = Math.max(-hh, Math.min(hh, localY));

  let diffX = localX - closestX;
  let diffY = localY - closestY;
  let distSq = diffX * diffX + diffY * diffY;

  if (distSq > cr * cr) {
    return { hit: false, nx: 0, ny: 0, depth: 0, contactX: cx, contactY: cy };
  }

  let localNx = 0;
  let localNy = -1;
  let depth = 0;

  if (distSq > 1e-6) {
    const dist = Math.sqrt(distSq);
    localNx = diffX / dist;
    localNy = diffY / dist;
    depth = cr - dist;
  } else {
    // Center inside box -> push out nearest face
    const penX = hw - Math.abs(localX);
    const penY = hh - Math.abs(localY);
    if (penX < penY) {
      localNx = localX >= 0 ? 1 : -1;
      localNy = 0;
      depth = cr + penX;
    } else {
      localNx = 0;
      localNy = localY >= 0 ? 1 : -1;
      depth = cr + penY;
    }
  }

  const wCos = Math.cos(box.angle);
  const wSin = Math.sin(box.angle);
  const nx = localNx * wCos - localNy * wSin;
  const ny = localNx * wSin + localNy * wCos;
  const contactX = box.x + (closestX * wCos - closestY * wSin);
  const contactY = box.y + (closestX * wSin + closestY * wCos);

  return { hit: true, nx, ny, depth, contactX, contactY };
}

function pointToSegmentDist(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-4) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

function birdMaterialMultiplier(bird: BirdType, mat: MaterialType): number {
  if (bird === 'blues' && mat === 'ice') return 3.2;
  if (bird === 'chuck' && mat === 'wood') return 3.0;
  if (bird === 'terence') return 2.6;
  if (bird === 'bomb' && mat === 'stone') return 1.8;
  if ((bird === 'blues' || bird === 'red') && mat === 'stone') return 0.42;
  return 1.0;
}

/**
 * Evaluates how well a finished shot performed and crafts specific kid-friendly
 * voice & visual coaching so Rowan clearly sees what worked and how to adjust!
 */
export function evaluateShotOutcome(
  tel: CurrentShotTelemetry,
  pigsRemaining: number,
  blocksRemaining: number,
  trail: { x: number; y: number }[],
  gravityScale: number
): GhostShotRecord {
  const pigsPopped = Math.max(0, tel.pigsBefore - pigsRemaining);
  const blocksBroken = Math.max(0, tel.blocksBefore - blocksRemaining);
  const lastPt = trail.length > 0 ? trail[trail.length - 1] : null;
  const markerX = tel.firstTouchX ?? lastPt?.x ?? SLING_X + 200;
  const markerY = tel.firstTouchY ?? lastPt?.y ?? GROUND_Y;
  const birdMeta = BIRD_ROSTER[tel.birdType];

  // Ideal analytical angle heuristic toward target midpoint
  const targetMidX = (tel.targetMinX + tel.targetMaxX) * 0.5;
  const dx = Math.max(160, targetMidX - SLING_X);
  const baseIdealAngle = gravityScale > 1.25 ? 54 : gravityScale < 0.7 ? 32 : dx > 560 ? 45 : 38;

  // 1. Phenomenal Shot!
  if (
    pigsRemaining === 0 ||
    pigsPopped >= 2 ||
    (pigsPopped >= 1 && (tel.hitKeystone || tel.tntTriggered > 0 || blocksBroken >= 3))
  ) {
    let why = `Boom! Amazing ${tel.angleDeg}-degree shot!`;
    if (tel.hitKeystone) {
      why = `Awesome ${tel.angleDeg}-degree shot! Knocking out the bottom support made gravity topple the tower!`;
    } else if (tel.tntTriggered > 0) {
      why = `Kaboom! Your ${tel.angleDeg}-degree shot set off a huge chain reaction!`;
    } else if (pigsPopped >= 2) {
      why = `Super ${tel.angleDeg}-degree shot! You popped ${pigsPopped} piggies in one launch!`;
    }
    return {
      shotNumber: 0,
      birdType: tel.birdType,
      angleDeg: tel.angleDeg,
      powerPct: tel.powerPct,
      grade: 'phenomenal',
      badgeText: `🌟 SUPER SHOT (${tel.angleDeg}° · ${tel.powerPct}%) — ${pigsPopped} Pig${pigsPopped === 1 ? '' : 's'} Popped!`,
      coachSpeech: why,
      adjustmentCue: 'great',
      points: trail,
      markerPoint: { x: markerX, y: markerY },
    };
  }

  // 2. Good Hit!
  if (pigsPopped === 1 || blocksBroken >= 2 || tel.tntTriggered > 0) {
    const speech =
      pigsPopped === 1
        ? `Great aim at ${tel.angleDeg} degrees! You popped a piggy!`
        : `Nice smash at ${tel.angleDeg} degrees! You broke ${blocksBroken} beams and weakened the fort!`;
    return {
      shotNumber: 0,
      birdType: tel.birdType,
      angleDeg: tel.angleDeg,
      powerPct: tel.powerPct,
      grade: 'good',
      badgeText: `👍 NICE HIT (${tel.angleDeg}° · ${tel.powerPct}%) — ${
        pigsPopped > 0 ? '1 Pig Popped!' : `${blocksBroken} Blocks Smashed!`
      }`,
      coachSpeech: speech,
      adjustmentCue: 'great',
      points: trail,
      markerPoint: { x: markerX, y: markerY },
    };
  }

  // 3. Partial Hit (struck structure, 0–1 blocks broken, 0 pigs popped)
  if (tel.damageDealt > 8) {
    if (tel.hitStoneWithLightBird && blocksBroken === 0) {
      return {
        shotNumber: 0,
        birdType: tel.birdType,
        angleDeg: tel.angleDeg,
        powerPct: tel.powerPct,
        grade: 'partial',
        badgeText: `🪨 Bounced off Heavy Stone! Aim at Ice/Wood or use Bomb!`,
        coachSpeech: `Clang! Heavy stone bounced ${birdMeta.name} off. Aim for fragile blue ice or wood legs instead!`,
        adjustmentCue: 'up_angle',
        suggestedAngleDeg: Math.min(72, tel.angleDeg + 10),
        points: trail,
        markerPoint: { x: markerX, y: markerY },
      };
    }
    if (!tel.usedAbility && tel.birdType !== 'terence') {
      return {
        shotNumber: 0,
        birdType: tel.birdType,
        angleDeg: tel.angleDeg,
        powerPct: tel.powerPct,
        grade: 'partial',
        badgeText: `⚡ Cracked Wall! Tip: Tap Mid-Air for ${birdMeta.name}'s ${birdMeta.powerName}`,
        coachSpeech: `You cracked the wall at ${tel.angleDeg} degrees! Next bird, tap while flying in mid-air to trigger its superpower!`,
        adjustmentCue: 'tap_power',
        points: trail,
        markerPoint: { x: markerX, y: markerY },
      };
    }
    return {
      shotNumber: 0,
      birdType: tel.birdType,
      angleDeg: tel.angleDeg,
      powerPct: tel.powerPct,
      grade: 'partial',
      badgeText: `🔨 Cracked Support (${tel.angleDeg}° · ${tel.powerPct}%) — Hit there again!`,
      coachSpeech: `Close! ${tel.angleDeg} degrees cracked the tower — hit that weak spot one more time!`,
      adjustmentCue: 'great',
      points: trail,
      markerPoint: { x: markerX, y: markerY },
    };
  }

  // 4. Overshot / Flew Over the Targets!
  if (markerX > tel.targetMaxX || tel.peakY < tel.targetTopY - 75 && markerX > (tel.targetMinX + tel.targetMaxX) * 0.5) {
    const suggested = Math.max(18, Math.min(baseIdealAngle, tel.angleDeg - 12));
    return {
      shotNumber: 0,
      birdType: tel.birdType,
      angleDeg: tel.angleDeg,
      powerPct: tel.powerPct,
      grade: 'overshot',
      badgeText: `🚀 Flew Over (${tel.angleDeg}° · ${tel.powerPct}%) → Lower Angle to ~${suggested}°!`,
      coachSpeech: `Whoa, ${tel.angleDeg} degrees sailed right over the fort! Try lowering your angle toward ${suggested} degrees.`,
      adjustmentCue: tel.angleDeg > 36 ? 'down_angle' : 'less_power',
      suggestedAngleDeg: suggested,
      points: trail,
      markerPoint: { x: Math.min(WORLD_WIDTH - 30, markerX), y: Math.min(GROUND_Y - 10, markerY) },
    };
  }

  // 5. Undershot / Fell Short!
  let speech: string;
  let badge: string;
  let cue: GhostShotRecord['adjustmentCue'] = 'more_power';
  let suggested = baseIdealAngle;

  if (tel.powerPct < 74) {
    badge = `↘️ Landed Short (${tel.angleDeg}° · ${tel.powerPct}%) → Pull Back for More Power (85%+)!`;
    speech = `Almost reached! ${tel.powerPct} percent power landed in front of the fort — pull the slingshot farther back!`;
    cue = 'more_power';
  } else if (tel.angleDeg < 32) {
    suggested = 45;
    badge = `↘️ Too Flat (${tel.angleDeg}°) → Tilt UP to the 45° Sweet Spot!`;
    speech = `${tel.angleDeg} degrees was too flat and hit the dirt early! Tilt up closer to the 45-degree sweet spot for max distance!`;
    cue = 'up_angle';
  } else if (tel.angleDeg > 64) {
    suggested = 45;
    badge = `↘️ Too Steep (${tel.angleDeg}°) → Lower Closer to 45° for Forward Distance!`;
    speech = `${tel.angleDeg} degrees went super high up instead of forward! Lower your angle closer to 45 degrees so it travels farther!`;
    cue = 'down_angle';
  } else {
    suggested = Math.min(54, tel.angleDeg + 8);
    badge = `↘️ Just Short (${tel.angleDeg}° · ${tel.powerPct}%) → Pull 100% Power!`;
    speech = `So close! Pull all the way back to 100 percent power at 45 degrees!`;
    cue = 'more_power';
  }

  return {
    shotNumber: 0,
    birdType: tel.birdType,
    angleDeg: tel.angleDeg,
    powerPct: tel.powerPct,
    grade: 'undershot',
    badgeText: badge,
    coachSpeech: speech,
    adjustmentCue: cue,
    suggestedAngleDeg: suggested,
    points: trail,
    markerPoint: { x: Math.max(200, markerX), y: Math.min(GROUND_Y, markerY) },
  };
}

/**
 * Steps the 2D rigid-body physics world forward by `dt` seconds (recommended dt = 1/60).
 */
export function stepSlingPhysics(prevState: SlingSimState, dt = 1 / 60): SlingSimState {
  if (prevState.phase === 'aiming' || prevState.phase === 'won' || prevState.phase === 'lost') {
    return prevState;
  }

  const state: SlingSimState = {
    ...prevState,
    projectiles: prevState.projectiles.map((p) => ({ ...p, trail: [...p.trail] })),
    blocks: prevState.blocks.map((b) => ({
      ...b,
      ropeAnchor: b.ropeAnchor ? { ...b.ropeAnchor } : null,
    })),
    pigs: prevState.pigs.map((p) => ({ ...p })),
    goldenEgg: prevState.goldenEgg ? { ...prevState.goldenEgg } : null,
    bursts: prevState.bursts
      .map((b) => ({ ...b, age: b.age + dt }))
      .filter((b) => b.age < b.duration),
    ghostShots: [...prevState.ghostShots],
    telemetry: prevState.telemetry ? { ...prevState.telemetry } : null,
    shakeTimer: Math.max(0, prevState.shakeTimer - dt),
  };

  const g = BASE_GRAVITY * state.gravityScale;
  const subSteps = 2;
  const h = dt / subSteps;

  for (let sub = 0; sub < subSteps; sub++) {
    // 1. Integrate Active Projectiles (Birds & Matilda's Egg Bomb)
    for (const p of state.projectiles) {
      if (p.done) continue;

      // Wind zones lift light birds much more than heavy ones (a = F / m)!
      for (const wz of state.windZones) {
        if (p.x >= wz.x && p.x <= wz.x + wz.w && p.y >= wz.y && p.y <= wz.y + wz.h) {
          p.vy -= (wz.upwardAccel / Math.max(0.8, p.mass)) * h;
        }
      }

      if (p.boomerangActive && !p.hasCollided) {
        p.vx -= 1180 * h;
        p.vy += g * 0.32 * h;
      } else {
        p.vy += g * h;
      }

      p.x += p.vx * h;
      p.y += p.vy * h;
      if (!p.boomerangActive) {
        p.angle = p.hasCollided ? p.angle + p.omega * h : Math.atan2(p.vy, p.vx);
      } else {
        p.angle += p.omega * h;
      }

      if (state.telemetry && p.y < state.telemetry.peakY) {
        state.telemetry.peakY = p.y;
      }

      // Record trail dot every ~16px
      const last = p.trail[p.trail.length - 1];
      if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= 16) {
        p.trail.push({ x: p.x, y: p.y });
      }

      // Bomb post-impact fuse countdown
      if (p.bombFuseSec !== null) {
        p.bombFuseSec -= h;
        if (p.bombFuseSec <= 0) {
          triggerExplosion(state, p.x, p.y, 150, 620, 210, '💣 KABOOM!');
          p.done = true;
          continue;
        }
      }

      // Golden Egg collectible check!
      if (state.goldenEgg && !state.goldenEgg.collected) {
        if (Math.hypot(p.x - state.goldenEgg.x, p.y - state.goldenEgg.y) <= p.radius + 18) {
          state.goldenEgg.collected = true;
          state.score += 10000;
          if (state.telemetry) state.telemetry.goldenEggHit = true;
          state.bursts.push({
            id: state.nextId++,
            x: state.goldenEgg.x,
            y: state.goldenEgg.y,
            kind: 'sparkle',
            color: '#fde047',
            text: '🥚 GOLDEN EGG! +10,000',
            age: 0,
            duration: 1.0,
            radius: 52,
          });
        }
      }

      // Pendulum Rope Slicing! Flying through a pendulum rope snaps it!
      for (const b of state.blocks) {
        if (b.ropeAnchor && !b.ropeAnchor.cut) {
          const dRope = pointToSegmentDist(p.x, p.y, b.ropeAnchor.x, b.ropeAnchor.y, b.x, b.y);
          if (dRope <= p.radius + 4) {
            b.ropeAnchor.cut = true;
            b.vx += p.vx * 0.28;
            state.bursts.push({
              id: state.nextId++,
              x: p.x,
              y: p.y,
              kind: 'sparkle',
              color: '#fbbf24',
              text: '✂️ ROPE SNAPPED!',
              age: 0,
              duration: 0.6,
              radius: 32,
            });
          }
        }
      }

      // Bounce Pads collision!
      for (const pad of state.bouncePads) {
        const padBox = { x: pad.x, y: pad.y, w: pad.w, h: 16, angle: pad.angle ?? 0 };
        const col = circleVsOrientedBox(p.x, p.y, p.radius, padBox);
        if (col.hit) {
          p.x += col.nx * col.depth;
          p.y += col.ny * col.depth;
          const vn = p.vx * col.nx + p.vy * col.ny;
          if (vn < 0) {
            const rest = pad.restitution ?? 1.22;
            p.vx -= (1 + rest) * vn * col.nx;
            p.vy -= (1 + rest) * vn * col.ny;
            state.bursts.push({
              id: state.nextId++,
              x: col.contactX,
              y: col.contactY,
              kind: 'sparkle',
              color: '#e879f9',
              text: '🍄 BOING!',
              age: 0,
              duration: 0.45,
              radius: 30,
            });
          }
        }
      }

      // Collide Projectile with Blocks & Boulders
      for (let bi = state.blocks.length - 1; bi >= 0; bi--) {
        if (bi >= state.blocks.length) bi = state.blocks.length - 1;
        const b = state.blocks[bi];
        if (!b) continue;
        let hit = false;
        let nx = 0;
        let ny = 0;
        let depth = 0;
        let contactX = p.x;
        let contactY = p.y;

        if (b.shape === 'circle') {
          const dx = p.x - b.x;
          const dy = p.y - b.y;
          const dist = Math.hypot(dx, dy);
          const minDist = p.radius + b.radius;
          if (dist < minDist && dist > 1e-5) {
            hit = true;
            nx = dx / dist;
            ny = dy / dist;
            depth = minDist - dist;
            contactX = b.x + nx * b.radius;
            contactY = b.y + ny * b.radius;
          }
        } else {
          const c = circleVsOrientedBox(p.x, p.y, p.radius, b);
          hit = c.hit;
          nx = c.nx;
          ny = c.ny;
          depth = c.depth;
          contactX = c.contactX;
          contactY = c.contactY;
        }

        if (!hit) continue;

        if (state.telemetry && state.telemetry.firstTouchX === null) {
          state.telemetry.firstTouchX = contactX;
          state.telemetry.firstTouchY = contactY;
        }

        p.hasCollided = true;
        p.boomerangActive = false;

        if (p.isEggBomb) {
          triggerExplosion(state, contactX, contactY, 128, 540, 175, '🥚💥 EGG BLAST!');
          p.done = true;
          break;
        }

        if (p.birdType === 'bomb' && p.bombFuseSec === null) {
          p.bombFuseSec = 0.72;
        }

        // Relative velocity along normal
        const rvx = p.vx - b.vx;
        const rvy = p.vy - b.vy;
        const relNormalSpeed = -(rvx * nx + rvy * ny);

        // Positional separation
        p.x += nx * depth * (b.isStatic || b.isPivot ? 1 : 0.55);
        p.y += ny * depth * (b.isStatic || b.isPivot ? 1 : 0.55);
        if (!b.isStatic && !b.isPivot) {
          b.x -= nx * depth * 0.45;
          b.y -= ny * depth * 0.45;
        }

        if (relNormalSpeed > 0) {
          const mult = birdMaterialMultiplier(p.birdType, b.material);
          const impactEnergy = relNormalSpeed * p.mass * 0.16 * mult;

          if (
            state.telemetry &&
            b.material === 'stone' &&
            (p.birdType === 'blues' || p.birdType === 'red')
          ) {
            state.telemetry.hitStoneWithLightBird = true;
          }

          if (b.isPivot) {
            // Seesaw Lever torque!
            const rx = contactX - b.pivotX;
            const ry = contactY - b.pivotY;
            const impulse = relNormalSpeed * p.mass * 1.45;
            const torque = rx * (-ny * impulse) - ry * (-nx * impulse);
            b.omega += torque * b.invInertia * 14;
            p.vx += nx * relNormalSpeed * 0.65;
            p.vy += ny * relNormalSpeed * 0.65;
          } else if (b.isStatic) {
            // Static ramp or wall bounce
            const rest = 0.42;
            const vn = p.vx * nx + p.vy * ny;
            p.vx = (p.vx - (1 + rest) * vn * nx) * 0.88;
            p.vy = (p.vy - (1 + rest) * vn * ny) * 0.88;
            p.omega = p.vx * 0.03;
          } else {
            b.hp -= impactEnergy;
            if (state.telemetry) {
              state.telemetry.damageDealt += impactEnergy;
              if (b.isKeystone && b.hp <= 0) state.telemetry.hitKeystone = true;
            }

            if (b.hp <= 0) {
              // Cleave right through broken block (Chuck / Terence / Blues feel unstoppable!)
              const isTnt = b.material === 'tnt';
              const bx = b.x;
              const by = b.y;
              state.score += b.material === 'stone' ? 900 : 500;
              state.bursts.push({
                id: state.nextId++,
                x: bx,
                y: by,
                kind: 'shatter',
                color:
                  b.material === 'ice'
                    ? '#7dd3fc'
                    : b.material === 'wood'
                    ? '#d97706'
                    : '#94a3b8',
                age: 0,
                duration: 0.45,
                radius: 26,
              });
              state.blocks.splice(bi, 1);
              p.vx *= p.birdType === 'terence' ? 0.88 : 0.72;
              p.vy *= p.birdType === 'terence' ? 0.88 : 0.72;

              if (isTnt) {
                if (state.telemetry) state.telemetry.tntTriggered++;
                triggerExplosion(state, bx, by, 140, 580, 190, '🧨 TNT BOOM!');
              }
            } else {
              // Rigid-body impulse transfer + tipping torque!
              const e = 0.28;
              const j = ((1 + e) * relNormalSpeed) / (1 / p.mass + b.invMass);
              p.vx += (j * nx) / p.mass;
              p.vy += (j * ny) / p.mass;
              b.vx -= j * nx * b.invMass * 1.25;
              b.vy -= j * ny * b.invMass * 1.25;

              const rx = contactX - b.x;
              const ry = contactY - b.y;
              const torque = rx * (-j * ny) - ry * (-j * nx);
              b.omega += torque * b.invInertia * 4.5;
              p.omega = p.vx * 0.04;
            }
          }
        }
      }

      if (p.done) continue;

      // Collide Projectile with Pigs
      for (const pig of state.pigs) {
        if (pig.popped) continue;
        const dx = p.x - pig.x;
        const dy = p.y - pig.y;
        const dist = Math.hypot(dx, dy);
        const minDist = p.radius + pig.radius;
        if (dist < minDist && dist > 1e-5) {
          const nx = dx / dist;
          const ny = dy / dist;
          if (state.telemetry && state.telemetry.firstTouchX === null) {
            state.telemetry.firstTouchX = pig.x;
            state.telemetry.firstTouchY = pig.y;
          }
          p.hasCollided = true;
          if (p.isEggBomb) {
            triggerExplosion(state, pig.x, pig.y, 128, 540, 175, '🥚💥 EGG BLAST!');
            p.done = true;
            break;
          }
          const relSpeed = Math.hypot(p.vx - pig.vx, p.vy - pig.vy);
          const dmg = relSpeed * p.mass * 0.26;
          pig.hp -= dmg;
          if (state.telemetry) state.telemetry.damageDealt += dmg;
          pig.vx -= nx * relSpeed * 0.55;
          pig.vy -= ny * relSpeed * 0.45;
          p.vx *= 0.65;
          p.vy *= 0.65;
          if (pig.hp <= 0) {
            popPig(state, pig);
          }
        }
      }

      // Ground & Screen Bounds for Projectile
      if (p.y + p.radius >= GROUND_Y) {
        if (state.telemetry && state.telemetry.firstTouchX === null) {
          state.telemetry.firstTouchX = p.x;
          state.telemetry.firstTouchY = GROUND_Y;
        }
        p.hasCollided = true;
        p.boomerangActive = false;
        if (p.isEggBomb) {
          triggerExplosion(state, p.x, GROUND_Y - 4, 128, 540, 175, '🥚💥 EGG BLAST!');
          p.done = true;
          continue;
        }
        if (p.birdType === 'bomb' && p.bombFuseSec === null) {
          p.bombFuseSec = 0.55;
        }
        p.y = GROUND_Y - p.radius;
        if (Math.abs(p.vy) > 65) {
          p.vy = -p.vy * 0.34;
        } else {
          p.vy = 0;
        }
        p.vx *= 0.86;
        p.omega = p.vx / Math.max(10, p.radius);
      }

      if (p.x < -60 || p.x > WORLD_WIDTH + 90 || p.y > WORLD_HEIGHT + 80) {
        p.done = true;
      } else if (p.hasCollided && p.bombFuseSec === null) {
        p.restTimer += Math.hypot(p.vx, p.vy) < 36 ? h : h * 0.24;
        if (p.restTimer >= 0.52) {
          p.done = true;
        }
      }
    }

    // 2. Integrate Dynamic Blocks, Boulders, Seesaw Levers & Pendulums
    for (let i = 0; i < state.blocks.length; i++) {
      const b = state.blocks[i];
      if (b.isStatic) continue;

      if (b.isPivot) {
        // Seesaw Lever rotates around fixed fulcrum (pivotX, pivotY) with gentle spring leveling
        b.x = b.pivotX;
        b.y = b.pivotY;
        b.angle += b.omega * h;
        const maxTilt = 0.46; // ~26 degrees seesaw stop
        if (b.angle > maxTilt) {
          b.angle = maxTilt;
          b.omega = Math.min(0, b.omega * -0.25);
        } else if (b.angle < -maxTilt) {
          b.angle = -maxTilt;
          b.omega = Math.max(0, b.omega * -0.25);
        }
        b.omega *= 0.985;
        continue;
      }

      // Wind zones affect light debris slightly
      for (const wz of state.windZones) {
        if (b.x >= wz.x && b.x <= wz.x + wz.w && b.y >= wz.y && b.y <= wz.y + wz.h) {
          b.vy -= (wz.upwardAccel * 0.45 / Math.max(1, b.mass)) * h;
        }
      }

      // Sleep threshold so untouched towers sit 100% still before impact!
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > 2.2 || Math.abs(b.omega) > 0.03 || b.ropeAnchor) {
        b.vy += g * h;
      } else {
        b.vy += g * h * 0.25;
      }

      b.x += b.vx * h;
      b.y += b.vy * h;
      b.angle += b.omega * h;
      b.vx *= 0.996;
      b.omega *= 0.982;

      // Pendulum Rope Tether Constraint!
      if (b.ropeAnchor && !b.ropeAnchor.cut) {
        const dx = b.x - b.ropeAnchor.x;
        const dy = b.y - b.ropeAnchor.y;
        const dist = Math.hypot(dx, dy);
        if (dist > b.ropeAnchor.length && dist > 1e-4) {
          const nx = dx / dist;
          const ny = dy / dist;
          b.x = b.ropeAnchor.x + nx * b.ropeAnchor.length;
          b.y = b.ropeAnchor.y + ny * b.ropeAnchor.length;
          const vn = b.vx * nx + b.vy * ny;
          if (vn > 0) {
            b.vx -= vn * nx;
            b.vy -= vn * ny;
          }
        }
      }

      // Ground collision for blocks & boulders
      const halfExtY =
        b.shape === 'circle'
          ? b.radius
          : Math.abs(Math.sin(b.angle)) * b.w * 0.5 + Math.abs(Math.cos(b.angle)) * b.h * 0.5;

      if (b.y + halfExtY >= GROUND_Y) {
        const impactVy = Math.abs(b.vy);
        b.y = GROUND_Y - halfExtY;
        if (impactVy > 220 && b.material === 'tnt') {
          b.hp = 0;
        }
        b.vy = impactVy > 95 ? -b.vy * 0.2 : 0;
        if (b.shape === 'circle') {
          b.vx *= 0.985; // Boulders roll smoothly!
          b.omega = b.vx / Math.max(10, b.radius);
        } else {
          b.vx *= 0.78;
          // Settle tilted boxes cleanly toward nearest 90-degree face when nearly horizontal/vertical
          const rem = ((b.angle % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2);
          if (rem < 0.14) {
            b.angle -= rem * 0.25;
            b.omega *= 0.6;
          } else if (rem > Math.PI / 2 - 0.14) {
            b.angle += (Math.PI / 2 - rem) * 0.25;
            b.omega *= 0.6;
          }
        }
      }
    }

    // 3. Block-vs-Block / Ramp / Seesaw Lever / Boulder Collisions (Iterative Solver)
    for (let iter = 0; iter < 5; iter++) {
      for (let i = 0; i < state.blocks.length; i++) {
        const a = state.blocks[i];
        for (let j = i + 1; j < state.blocks.length; j++) {
          const b = state.blocks[j];
          if ((a.isStatic && b.isStatic) || (a.isPivot && b.isPivot)) continue;

          // Circle (Boulder) vs Oriented Box (Ramp, Seesaw Lever, or Tower Block)!
          if (a.shape === 'circle' && b.shape === 'box') {
            resolveCircleBoxPair(state, a, b);
            continue;
          }
          if (b.shape === 'circle' && a.shape === 'box') {
            resolveCircleBoxPair(state, b, a);
            continue;
          }
          if (a.shape === 'circle' && b.shape === 'circle') {
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const dist = Math.hypot(dx, dy);
            const minD = a.radius + b.radius;
            if (dist < minD && dist > 1e-4) {
              const nx = dx / dist;
              const ny = dy / dist;
              const pen = minD - dist;
              const totalInv = a.invMass + b.invMass;
              if (totalInv > 0) {
                a.x += nx * pen * (a.invMass / totalInv);
                a.y += ny * pen * (a.invMass / totalInv);
                b.x -= nx * pen * (b.invMass / totalInv);
                b.y -= ny * pen * (b.invMass / totalInv);
              }
            }
            continue;
          }

          // Box vs Box (including boxes resting on static platforms or seesaws!)
          resolveBoxBoxPair(state, a, b);
        }
      }
    }

    // 4. Integrate Pigs & Collide Pigs with Blocks / Boulders / Ground
    for (const pig of state.pigs) {
      if (pig.popped) continue;
      pig.vy += g * h;
      pig.x += pig.vx * h;
      pig.y += pig.vy * h;
      pig.vx *= 0.99;

      if (pig.y + pig.radius >= GROUND_Y) {
        const hitSpeed = Math.abs(pig.vy);
        pig.y = GROUND_Y - pig.radius;
        if (hitSpeed > 185) {
          const fallDmg = (hitSpeed - 150) * 0.42;
          pig.hp -= fallDmg;
          if (state.telemetry) state.telemetry.damageDealt += fallDmg;
        }
        pig.vy = hitSpeed > 80 ? -pig.vy * 0.25 : 0;
        pig.vx *= 0.82;
      }

      for (let bi = 0; bi < state.blocks.length; bi++) {
        const b = state.blocks[bi];
        let hit = false;
        let nx = 0;
        let ny = 0;
        let depth = 0;

        if (b.shape === 'circle') {
          const dx = pig.x - b.x;
          const dy = pig.y - b.y;
          const dist = Math.hypot(dx, dy);
          const minD = pig.radius + b.radius;
          if (dist < minD && dist > 1e-4) {
            hit = true;
            nx = dx / dist;
            ny = dy / dist;
            depth = minD - dist;
          }
        } else {
          const col = circleVsOrientedBox(pig.x, pig.y, pig.radius, b);
          hit = col.hit;
          nx = col.nx;
          ny = col.ny;
          depth = col.depth;
        }

        if (!hit) continue;

        const totalInv = pig.invMass + b.invMass;
        if (totalInv > 0) {
          pig.x += nx * depth * (pig.invMass / totalInv);
          pig.y += ny * depth * (pig.invMass / totalInv);
          if (!b.isStatic && !b.isPivot) {
            b.x -= nx * depth * (b.invMass / totalInv);
            b.y -= ny * depth * (b.invMass / totalInv);
          }
        }

        const rvx = pig.vx - b.vx;
        const rvy = pig.vy - b.vy;
        const vn = rvx * nx + rvy * ny;
        if (vn < 0) {
          const relImpact = -vn;
          if (relImpact > 115 && !b.isStatic) {
            const crushDmg = (relImpact - 95) * Math.min(3.2, b.mass) * 0.34;
            pig.hp -= crushDmg;
            if (state.telemetry) state.telemetry.damageDealt += crushDmg;
          }
          const j = (1.18 * relImpact) / Math.max(0.1, totalInv);
          pig.vx += nx * j * pig.invMass;
          pig.vy += ny * j * pig.invMass;
          if (!b.isStatic && !b.isPivot) {
            b.vx -= nx * j * b.invMass;
            b.vy -= ny * j * b.invMass;
          }
        }
      }

      if (pig.hp <= 0 || pig.x < -40 || pig.x > WORLD_WIDTH + 60 || pig.y > WORLD_HEIGHT + 40) {
        popPig(state, pig);
      }
    }
  }

  // Cleanup destroyed TNTs that fell or smashed against blocks
  for (let i = state.blocks.length - 1; i >= 0; i--) {
    if (i >= state.blocks.length) i = state.blocks.length - 1;
    const b = state.blocks[i];
    if (!b) continue;
    if (!b.isStatic && !b.isPivot && b.hp <= 0) {
      const isTnt = b.material === 'tnt';
      const bx = b.x;
      const by = b.y;
      state.blocks.splice(i, 1);
      if (isTnt) {
        if (state.telemetry) state.telemetry.tntTriggered++;
        triggerExplosion(state, bx, by, 140, 580, 190, '🧨 TNT BOOM!');
      }
    }
  }

  // Check Phase Transitions (Flying -> Settling -> Next Shot / Won / Lost)
  const allProjectilesDone = state.projectiles.every((p) => p.done);
  const livingPigs = state.pigs.filter((p) => !p.popped);

  if (state.phase === 'flying' && allProjectilesDone) {
    state.phase = 'settling';
    state.settleTimer = 0;
  }

  if (state.phase === 'settling' || livingPigs.length === 0) {
    state.settleTimer += dt;
    const maxMotion = Math.max(
      0,
      ...state.blocks
        .filter((b) => !b.isStatic && !b.isPivot)
        .map((b) => Math.hypot(b.vx, b.vy)),
      ...livingPigs.map((p) => Math.hypot(p.vx, p.vy))
    );

    const settled =
      (livingPigs.length === 0 && state.settleTimer >= 0.65) ||
      (allProjectilesDone && maxMotion < 22 && state.settleTimer >= 0.55) ||
      state.settleTimer >= 2.6;

    if (settled) {
      // Finalize Shot Diagnostic Record!
      if (state.telemetry) {
        const primaryTrail = state.projectiles[0]?.trail ?? [];
        const remBlocks = state.blocks.filter((b) => !b.isStatic && !b.isPivot).length;
        const record = evaluateShotOutcome(
          state.telemetry,
          livingPigs.length,
          remBlocks,
          primaryTrail,
          state.gravityScale
        );
        record.shotNumber = state.ghostShots.length + 1;
        state.ghostShots.push(record);
        state.telemetry = null;
      }

      state.projectiles = [];
      if (livingPigs.length === 0) {
        // Award +10,000 bonus points for each unused bird in queue!
        state.score += state.queue.length * 10000;
        state.phase = 'won';
      } else if (state.queue.length === 0) {
        state.phase = 'lost';
      } else {
        state.phase = 'aiming';
      }
    }
  }

  return state;
}

function resolveCircleBoxPair(state: SlingSimState, circle: SimBlock, box: SimBlock) {
  const col = circleVsOrientedBox(circle.x, circle.y, circle.radius, box);
  if (!col.hit) return;

  // Point velocity of box at contact (important for seesaw lever catapults!)
  const rx = col.contactX - box.x;
  const ry = col.contactY - box.y;
  const boxVx = box.vx - box.omega * ry;
  const boxVy = box.vy + box.omega * rx;

  const totalInv = circle.invMass + box.invMass;
  if (totalInv > 0) {
    circle.x += col.nx * col.depth * (circle.invMass / totalInv);
    circle.y += col.ny * col.depth * (circle.invMass / totalInv);
    if (!box.isStatic && !box.isPivot) {
      box.x -= col.nx * col.depth * (box.invMass / totalInv);
      box.y -= col.ny * col.depth * (box.invMass / totalInv);
    }
  } else if (box.isPivot) {
    circle.x += col.nx * col.depth;
    circle.y += col.ny * col.depth;
  }

  const rvx = circle.vx - boxVx;
  const rvy = circle.vy - boxVy;
  const vn = rvx * col.nx + rvy * col.ny;

  if (vn < 0) {
    const impact = -vn;
    if (box.material === 'tnt' && impact > 55) {
      box.hp = 0;
    } else if (impact > 135 && !box.isStatic && !box.isPivot) {
      const dmg = (impact - 110) * circle.mass * 0.35;
      box.hp -= dmg;
      if (state.telemetry) state.telemetry.damageDealt += dmg;
    }

    if (box.isPivot) {
      // Seesaw catapult launches the boulder upward when lever whips up!
      circle.vx -= 1.35 * vn * col.nx;
      circle.vy -= 1.35 * vn * col.ny;
      box.omega *= 0.85;
    } else {
      const effInv = circle.invMass + box.invMass;
      if (effInv > 0) {
        const j = (1.22 * impact) / effInv;
        circle.vx += col.nx * j * circle.invMass;
        circle.vy += col.ny * j * circle.invMass;
        if (!box.isStatic) {
          box.vx -= col.nx * j * box.invMass;
          box.vy -= col.ny * j * box.invMass;
          const torque = rx * (-j * col.ny) - ry * (-j * col.nx);
          box.omega += torque * box.invInertia * 2.5;
        }
        // Tangential rolling acceleration down inclined ramps!
        const tx = -col.ny;
        const ty = col.nx;
        const vt = rvx * tx + rvy * ty;
        circle.omega = (circle.vx * tx + circle.vy * ty) / Math.max(10, circle.radius);
        circle.vx -= vt * tx * 0.02;
      }
    }
  }
}

function resolveBoxBoxPair(state: SlingSimState, a: SimBlock, b: SimBlock) {
  // Effective axis-aligned extents accounting for current rotation
  const aHw = Math.abs(Math.cos(a.angle)) * a.w * 0.5 + Math.abs(Math.sin(a.angle)) * a.h * 0.5;
  const aHh = Math.abs(Math.sin(a.angle)) * a.w * 0.5 + Math.abs(Math.cos(a.angle)) * a.h * 0.5;
  const bHw = Math.abs(Math.cos(b.angle)) * b.w * 0.5 + Math.abs(Math.sin(b.angle)) * b.h * 0.5;
  const bHh = Math.abs(Math.sin(b.angle)) * b.w * 0.5 + Math.abs(Math.cos(b.angle)) * b.h * 0.5;

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const ox = aHw + bHw - Math.abs(dx);
  const oy = aHh + bHh - Math.abs(dy);
  if (ox <= 0 || oy <= 0) return;

  const nx = ox < oy ? (dx >= 0 ? 1 : -1) : 0;
  const ny = ox < oy ? 0 : dy >= 0 ? 1 : -1;
  const pen = Math.min(ox, oy);

  const totalInv = a.invMass + b.invMass;
  if (totalInv > 0) {
    const corr = pen * 0.82;
    a.x -= nx * corr * (a.invMass / totalInv);
    a.y -= ny * corr * (a.invMass / totalInv);
    b.x += nx * corr * (b.invMass / totalInv);
    b.y += ny * corr * (b.invMass / totalInv);

    const rvx = b.vx - a.vx;
    const rvy = b.vy - a.vy;
    const vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      const impact = -vn;
      if (impact > 165) {
        const dmg = (impact - 140) * 0.28;
        if (!a.isStatic && !a.isPivot) a.hp -= dmg;
        if (!b.isStatic && !b.isPivot) b.hp -= dmg;
        if (state.telemetry) state.telemetry.damageDealt += dmg;
      }
      const j = (1.08 * impact) / totalInv;
      a.vx -= nx * j * a.invMass;
      a.vy -= ny * j * a.invMass;
      b.vx += nx * j * b.invMass;
      b.vy += ny * j * b.invMass;

      // Friction & domino tipping torque when hitting sideways!
      if (nx !== 0) {
        a.omega -= j * a.invInertia * (b.y - a.y) * 1.6;
        b.omega += j * b.invInertia * (a.y - b.y) * 1.6;
      } else {
        a.vx *= 0.92;
        b.vx *= 0.92;
      }
    }
  }
}

/* ==================== 24 CURATED PHYSICS LEVELS ACROSS 4 GRAVITY WORLDS ==================== */

export const SLING_BIRDS_LEVELS: SlingLevel[] = [
  // -------------------- WORLD 1: SUNNY MEADOW (1.0x Earth Gravity) --------------------
  {
    id: 1,
    world: 'meadow',
    title: 'Lv 1: Knock Out the Legs!',
    birds: ['red', 'red', 'chuck'],
    blocks: [
      { x: 600, y: 432, w: 18, h: 80, material: 'wood', isKeystone: true },
      { x: 690, y: 432, w: 18, h: 80, material: 'wood', isKeystone: true },
      { x: 645, y: 382, w: 124, h: 18, material: 'wood' },
      { x: 645, y: 350, w: 70, h: 16, material: 'ice' },
    ],
    pigs: [{ x: 645, y: 454 }, { x: 645, y: 360 }],
    recommendedAngle: [26, 38],
    recommendedPower: [78, 95],
    tip: 'Aim low (around 32°) at the left wooden leg so gravity collapses the whole cabin!',
    xrayWhy: 'The two bottom wooden legs hold up the heavy roof! Knock out the left leg at ~32°.',
  },
  {
    id: 2,
    world: 'meadow',
    title: 'Lv 2: Shatter the Ice Skylight!',
    birds: ['blues', 'chuck', 'red'],
    blocks: [
      { x: 540, y: 422, w: 30, h: 100, material: 'stone' }, // Tall stone shield in front!
      { x: 650, y: 432, w: 18, h: 80, material: 'ice', isKeystone: true },
      { x: 740, y: 432, w: 18, h: 80, material: 'ice', isKeystone: true },
      { x: 695, y: 382, w: 122, h: 18, material: 'ice', isKeystone: true },
    ],
    pigs: [{ x: 672, y: 455 }, { x: 718, y: 455 }],
    recommendedAngle: [50, 62],
    recommendedPower: [80, 96],
    tip: 'Lob The Blues high (~55°) over the gray stone shield, then TAP MID-AIR to split & shatter the ice!',
    xrayWhy: 'Gray Stone blocks low shots — lob ~55° over the wall and split The Blues into the fragile blue Ice!',
  },
  {
    id: 3,
    world: 'meadow',
    title: 'Lv 3: Chuck’s Timber Dash!',
    birds: ['chuck', 'chuck', 'red'],
    blocks: [
      { x: 610, y: 426, w: 20, h: 92, material: 'wood', isKeystone: true },
      { x: 700, y: 426, w: 20, h: 92, material: 'wood', isKeystone: true },
      { x: 790, y: 426, w: 20, h: 92, material: 'wood' },
      { x: 655, y: 370, w: 112, h: 18, material: 'wood' },
      { x: 745, y: 370, w: 112, h: 18, material: 'wood' },
    ],
    pigs: [{ x: 655, y: 455 }, { x: 745, y: 455, helmet: true }],
    recommendedAngle: [28, 40],
    recommendedPower: [75, 95],
    tip: 'Launch yellow Chuck and TAP MID-AIR to Turbo Dash straight through the wooden pillars!',
    xrayWhy: 'Chuck deals 3× damage to Wood! Dash right through the middle wooden pillars at ~33°.',
  },
  {
    id: 4,
    world: 'meadow',
    title: 'Lv 4: The 45° TNT Sweet Spot!',
    birds: ['red', 'blues', 'bomb'],
    blocks: [
      { x: 740, y: 452, w: 38, h: 38, material: 'tnt', isKeystone: true },
      { x: 682, y: 432, w: 18, h: 80, material: 'wood' },
      { x: 798, y: 432, w: 18, h: 80, material: 'wood' },
      { x: 740, y: 382, w: 146, h: 18, material: 'stone' },
      { x: 706, y: 344, w: 18, h: 56, material: 'ice' },
      { x: 774, y: 344, w: 18, h: 56, material: 'ice' },
      { x: 740, y: 308, w: 96, h: 16, material: 'ice' },
    ],
    pigs: [{ x: 650, y: 455 }, { x: 740, y: 356 }, { x: 830, y: 455 }],
    goldenEgg: { x: 740, y: 274 },
    recommendedAngle: [42, 48],
    recommendedPower: [88, 100],
    tip: 'Aim right at the 45° Sweet Spot with full power to strike the red TNT crate inside the fort!',
    xrayWhy: 'One 45° shot into the center TNT crate triggers a blast that wipes out the whole fortress!',
  },
  {
    id: 5,
    world: 'meadow',
    title: 'Lv 5: Bomb vs. Stone Bunker!',
    birds: ['bomb', 'matilda', 'chuck'],
    blocks: [
      { x: 635, y: 426, w: 26, h: 92, material: 'stone', isKeystone: true },
      { x: 755, y: 426, w: 26, h: 92, material: 'stone', isKeystone: true },
      { x: 695, y: 370, w: 152, h: 22, material: 'stone' },
      { x: 660, y: 330, w: 18, h: 56, material: 'wood' },
      { x: 730, y: 330, w: 18, h: 56, material: 'wood' },
      { x: 695, y: 294, w: 96, h: 18, material: 'wood' },
    ],
    pigs: [{ x: 695, y: 452, helmet: true }, { x: 695, y: 344 }],
    recommendedAngle: [36, 48],
    recommendedPower: [82, 98],
    tip: 'Heavy gray Stone shrugs off light birds — fire Black Bomb right into the stone wall and watch it blow!',
    xrayWhy: 'Bomb’s explosion shatters thick Stone pillars that light birds bounce off!',
  },
  {
    id: 6,
    world: 'meadow',
    title: 'Lv 6: Meadow King’s Castle!',
    birds: ['terence', 'bomb', 'chuck', 'blues'],
    blocks: [
      { x: 590, y: 426, w: 24, h: 92, material: 'stone', isKeystone: true },
      { x: 685, y: 426, w: 24, h: 92, material: 'stone', isKeystone: true },
      { x: 780, y: 426, w: 24, h: 92, material: 'stone' },
      { x: 637, y: 370, w: 120, h: 20, material: 'wood' },
      { x: 733, y: 370, w: 120, h: 20, material: 'wood' },
      { x: 685, y: 350, w: 34, h: 34, material: 'tnt', isKeystone: true },
      { x: 645, y: 325, w: 18, h: 68, material: 'ice' },
      { x: 725, y: 325, w: 18, h: 68, material: 'ice' },
      { x: 685, y: 282, w: 108, h: 18, material: 'wood' },
    ],
    pigs: [
      { x: 637, y: 454 },
      { x: 733, y: 454, helmet: true },
      { x: 685, y: 254, king: true },
    ],
    recommendedAngle: [34, 46],
    recommendedPower: [86, 100],
    tip: 'Unleash giant Terence! His 4.8× mass smashes straight through heavy stone walls into the TNT!',
    xrayWhy: 'Momentum = Mass × Velocity! Giant Terence has 4.8× mass to plow right into the center TNT.',
  },

  // -------------------- WORLD 2: GADGET CANYON (Simple Machines!) --------------------
  {
    id: 7,
    world: 'machines',
    title: 'Lv 7: Boulder Ramp Avalanche!',
    birds: ['red', 'chuck', 'bomb'],
    blocks: [
      // Inclined Ramp!
      { x: 540, y: 330, w: 190, h: 18, material: 'steel', angle: 0.32, isStatic: true },
      // Small wooden chock holding the heavy boulder back!
      { x: 518, y: 286, w: 14, h: 38, material: 'wood', isKeystone: true },
      // Target fort at bottom of ramp
      { x: 710, y: 432, w: 20, h: 80, material: 'stone' },
      { x: 795, y: 432, w: 20, h: 80, material: 'stone' },
      { x: 752, y: 382, w: 112, h: 18, material: 'wood' },
    ],
    boulders: [{ x: 486, y: 274, radius: 24 }],
    pigs: [{ x: 752, y: 454, helmet: true }, { x: 752, y: 358 }],
    recommendedAngle: [38, 50],
    recommendedPower: [68, 86],
    tip: 'Ramp Machine! Knock away the skinny wooden stopper so the heavy boulder rolls down into the stone fort!',
    xrayWhy: 'High boulders store Potential Energy! Break the wooden stopper to turn it into rolling Kinetic Energy.',
  },
  {
    id: 8,
    world: 'machines',
    title: 'Lv 8: Seesaw Lever Catapult!',
    birds: ['matilda', 'bomb', 'chuck'],
    blocks: [
      // Seesaw Lever pivoted at (540, 444)!
      { x: 540, y: 440, w: 190, h: 16, material: 'steel', pivot: true, isKeystone: true },
      // High cliff ledge sheltering King Piggy
      { x: 760, y: 310, w: 150, h: 18, material: 'steel', isStatic: true },
      { x: 715, y: 266, w: 16, h: 70, material: 'ice' },
      { x: 805, y: 266, w: 16, h: 70, material: 'ice' },
      { x: 760, y: 222, w: 114, h: 16, material: 'wood' },
    ],
    boulders: [{ x: 605, y: 410, radius: 21 }], // Sitting on RIGHT side of seesaw!
    pigs: [{ x: 760, y: 282, king: true }, { x: 690, y: 454 }],
    recommendedAngle: [48, 62],
    recommendedPower: [66, 84],
    tip: 'Lever Science! Fly Matilda over the LEFT side of the seesaw and TAP MID-AIR to drop an Egg Bomb & catapult the boulder!',
    xrayWhy: 'Pushing down the LEFT arm of a lever whips the RIGHT arm upward like a catapult!',
  },
  {
    id: 9,
    world: 'machines',
    title: 'Lv 9: Wrecking-Ball Pendulum!',
    birds: ['chuck', 'red', 'bomb'],
    blocks: [
      { x: 675, y: 426, w: 22, h: 92, material: 'stone' },
      { x: 775, y: 426, w: 22, h: 92, material: 'stone' },
      { x: 725, y: 370, w: 132, h: 18, material: 'stone' },
      { x: 725, y: 452, w: 34, h: 34, material: 'tnt', isKeystone: true },
    ],
    boulders: [{ x: 620, y: 250, radius: 24, ropeAnchor: { x: 660, y: 110 } }],
    pigs: [{ x: 640, y: 454 }, { x: 810, y: 454, helmet: true }, { x: 725, y: 344 }],
    recommendedAngle: [36, 52],
    recommendedPower: [74, 94],
    tip: 'Pendulum Power! Slice through the hanging rope (or bash the boulder) to drop the wrecking ball onto the fort!',
    xrayWhy: 'Snapping the pendulum rope drops the heavy boulder straight through the stone roof onto the TNT!',
  },
  {
    id: 10,
    world: 'machines',
    title: 'Lv 10: Hal’s Boomerang Backdoor!',
    birds: ['hal', 'hal', 'bomb'],
    blocks: [
      // Indestructible front steel shield! Must boomerang around behind!
      { x: 600, y: 382, w: 24, h: 180, material: 'steel', isStatic: true },
      { x: 675, y: 300, w: 170, h: 18, material: 'steel', isStatic: true },
      // Backdoor wooden legs & TNT!
      { x: 745, y: 432, w: 16, h: 80, material: 'wood', isKeystone: true },
      { x: 710, y: 452, w: 36, h: 36, material: 'tnt', isKeystone: true },
    ],
    pigs: [{ x: 655, y: 454 }, { x: 685, y: 454, king: true }],
    goldenEgg: { x: 675, y: 266 },
    recommendedAngle: [52, 65],
    recommendedPower: [84, 100],
    tip: 'Front wall is solid steel! Lob green Hal HIGH over the roof (~58°), then TAP MID-AIR past the fort to boomerang in the back door!',
    xrayWhy: 'The front & roof are solid Steel, while the back door is wide open with a TNT crate!',
  },
  {
    id: 11,
    world: 'machines',
    title: 'Lv 11: Trampoline Bank Shot!',
    birds: ['red', 'chuck', 'bomb'],
    blocks: [
      // Low overhang blocking direct lob!
      { x: 650, y: 245, w: 230, h: 22, material: 'steel', isStatic: true },
      { x: 560, y: 320, w: 22, h: 140, material: 'steel', isStatic: true },
      // Fort tucked under the cave ceiling
      { x: 690, y: 432, w: 18, h: 80, material: 'ice', isKeystone: true },
      { x: 770, y: 432, w: 18, h: 80, material: 'ice' },
      { x: 730, y: 382, w: 110, h: 16, material: 'wood' },
      { x: 730, y: 452, w: 34, h: 34, material: 'tnt', isKeystone: true },
    ],
    bouncePads: [{ x: 470, y: 462, w: 96, angle: -0.14, restitution: 1.25 }],
    pigs: [{ x: 655, y: 454 }, { x: 730, y: 358, helmet: true }],
    recommendedAngle: [10, 24],
    recommendedPower: [65, 86],
    tip: 'Bounce Physics! Aim LOW (~16°) at the purple Bouncy Pad on the floor to skip under the steel ceiling!',
    xrayWhy: 'Angle of bounce! Skipping off the floor trampoline slides right under the cave wall into the TNT.',
  },
  {
    id: 12,
    world: 'machines',
    title: 'Lv 12: Grand Chain-Reaction Machine!',
    birds: ['chuck', 'matilda', 'terence'],
    blocks: [
      { x: 495, y: 295, w: 170, h: 16, material: 'steel', angle: 0.34, isStatic: true },
      { x: 470, y: 252, w: 14, h: 36, material: 'wood', isKeystone: true },
      { x: 650, y: 452, w: 38, h: 38, material: 'tnt', isKeystone: true },
      { x: 710, y: 426, w: 22, h: 92, material: 'stone' },
      { x: 810, y: 426, w: 22, h: 92, material: 'stone' },
      { x: 760, y: 370, w: 132, h: 20, material: 'wood' },
      { x: 760, y: 452, w: 36, h: 36, material: 'tnt' },
    ],
    boulders: [{ x: 440, y: 238, radius: 22 }],
    pigs: [{ x: 725, y: 454 }, { x: 795, y: 454 }, { x: 760, y: 342, king: true }],
    recommendedAngle: [40, 52],
    recommendedPower: [62, 82],
    tip: 'Rube Goldberg Machine! Break the top wooden pin → Boulder rolls down ramp → Hits TNT #1 → Chain-blasts King Piggy!',
    xrayWhy: 'One tiny wooden pin starts a 4-stage chain reaction: Pin → Boulder → Ramp → Twin TNTs!',
  },

  // -------------------- WORLD 3: MOON CRATER (0.44x Low Moon Gravity!) --------------------
  {
    id: 13,
    world: 'moon',
    title: 'Lv 13: Giant Lunar Glide!',
    birds: ['red', 'blues', 'chuck'],
    blocks: [
      { x: 740, y: 432, w: 18, h: 80, material: 'ice', isKeystone: true },
      { x: 830, y: 432, w: 18, h: 80, material: 'ice', isKeystone: true },
      { x: 785, y: 382, w: 120, h: 16, material: 'wood' },
    ],
    pigs: [{ x: 785, y: 454 }, { x: 785, y: 358 }],
    recommendedAngle: [20, 32],
    recommendedPower: [60, 80],
    tip: 'Welcome to the Moon (0.44× gravity)! Watch your aiming dots — even a gentle 25° shot floats all the way across!',
    xrayWhy: 'On the Moon, gravity pulls less than half as hard! Use gentler power (~70%) and lower angles (~26°).',
  },
  {
    id: 14,
    world: 'moon',
    title: 'Lv 14: Twin Crystal Moon Domes!',
    birds: ['blues', 'blues', 'bomb'],
    blocks: [
      { x: 610, y: 432, w: 18, h: 80, material: 'ice', isKeystone: true },
      { x: 685, y: 432, w: 18, h: 80, material: 'ice' },
      { x: 648, y: 382, w: 102, h: 18, material: 'ice' },
      { x: 775, y: 432, w: 18, h: 80, material: 'ice', isKeystone: true },
      { x: 850, y: 432, w: 18, h: 80, material: 'ice' },
      { x: 812, y: 382, w: 102, h: 18, material: 'ice' },
    ],
    pigs: [{ x: 648, y: 454 }, { x: 812, y: 454 }, { x: 812, y: 358 }],
    recommendedAngle: [26, 38],
    recommendedPower: [66, 86],
    tip: 'Float The Blues over the lunar domes and TAP MID-AIR to shower all the crystal ice blocks!',
    xrayWhy: 'Splitting The Blues in low gravity spreads a wide 3-bird shower across both ice domes!',
  },
  {
    id: 15,
    world: 'moon',
    title: 'Lv 15: Lunar Air-Jet Lift!',
    birds: ['blues', 'terence', 'bomb'],
    blocks: [
      { x: 560, y: 412, w: 24, h: 120, material: 'steel', isStatic: true },
      { x: 730, y: 280, w: 150, h: 18, material: 'steel', isStatic: true },
      { x: 690, y: 236, w: 16, h: 70, material: 'ice', isKeystone: true },
      { x: 770, y: 236, w: 16, h: 70, material: 'ice' },
      { x: 730, y: 192, w: 106, h: 16, material: 'ice' },
      { x: 730, y: 426, w: 24, h: 92, material: 'stone', isKeystone: true },
    ],
    windZones: [{ x: 410, y: 180, w: 110, h: 290, upwardAccel: 520 }],
    pigs: [{ x: 730, y: 254 }, { x: 775, y: 454, helmet: true }],
    recommendedAngle: [16, 30],
    recommendedPower: [65, 88],
    tip: 'Mass vs. Force! Light Blues soar high up in the blue Air Jet to hit the upper sky platform, while heavy Terence plows low!',
    xrayWhy: 'F = m × a! The same upward wind pushes light Blues high up, while heavy Terence barely rises!',
  },
  {
    id: 16,
    world: 'moon',
    title: 'Lv 16: Lunar Orbit Boomerang!',
    birds: ['hal', 'matilda', 'bomb'],
    blocks: [
      { x: 640, y: 382, w: 24, h: 180, material: 'steel', isStatic: true },
      { x: 775, y: 432, w: 18, h: 80, material: 'wood', isKeystone: true },
      { x: 740, y: 452, w: 36, h: 36, material: 'tnt', isKeystone: true },
    ],
    pigs: [{ x: 695, y: 454, helmet: true }, { x: 825, y: 454 }],
    goldenEgg: { x: 850, y: 210 },
    recommendedAngle: [40, 54],
    recommendedPower: [72, 92],
    tip: 'Float Hal in a huge lunar arc past the steel shield, then TAP MID-AIR to curve backward into the TNT!',
    xrayWhy: 'Low Moon gravity gives Hal extra hang-time to curve smoothly behind the crater wall!',
  },
  {
    id: 17,
    world: 'moon',
    title: 'Lv 17: Slow-Mo Moon Catapult!',
    birds: ['matilda', 'chuck', 'bomb'],
    blocks: [
      { x: 520, y: 440, w: 190, h: 16, material: 'steel', pivot: true, isKeystone: true },
      { x: 770, y: 250, w: 150, h: 18, material: 'steel', isStatic: true },
      { x: 770, y: 222, w: 36, h: 36, material: 'tnt', isKeystone: true },
      { x: 730, y: 432, w: 18, h: 80, material: 'wood' },
      { x: 810, y: 432, w: 18, h: 80, material: 'wood' },
      { x: 770, y: 382, w: 106, h: 16, material: 'wood' },
    ],
    boulders: [{ x: 585, y: 410, radius: 20 }],
    pigs: [{ x: 770, y: 186, king: true }, { x: 770, y: 454 }],
    recommendedAngle: [34, 48],
    recommendedPower: [54, 74],
    tip: 'Drop Matilda’s Egg Bomb onto the LEFT side of the moon lever — in low gravity the boulder rockets all the way to the top TNT!',
    xrayWhy: 'In 0.44× Moon gravity, the lever-launched boulder flies more than twice as high!',
  },
  {
    id: 18,
    world: 'moon',
    title: 'Lv 18: Moon King Space Base!',
    birds: ['terence', 'matilda', 'blues', 'bomb'],
    blocks: [
      { x: 640, y: 426, w: 22, h: 92, material: 'stone', isKeystone: true },
      { x: 745, y: 426, w: 22, h: 92, material: 'stone' },
      { x: 850, y: 426, w: 22, h: 92, material: 'stone' },
      { x: 692, y: 370, w: 130, h: 18, material: 'ice' },
      { x: 798, y: 370, w: 130, h: 18, material: 'ice' },
      { x: 745, y: 350, w: 36, h: 36, material: 'tnt', isKeystone: true },
    ],
    boulders: [{ x: 695, y: 215, radius: 23, ropeAnchor: { x: 745, y: 90 } }],
    pigs: [
      { x: 692, y: 454 },
      { x: 798, y: 454, helmet: true },
      { x: 745, y: 312, king: true },
    ],
    recommendedAngle: [26, 40],
    recommendedPower: [74, 94],
    tip: 'Snap the lunar pendulum rope OR send giant Terence floating straight through the space station!',
    xrayWhy: 'Dropping the pendulum boulder onto the center TNT blasts every dome in the Moon Base!',
  },

  // -------------------- WORLD 4: GIANT VOLCANO (1.48x Heavy Gravity!) --------------------
  {
    id: 19,
    world: 'volcano',
    title: 'Lv 19: Heavy Gravity High Lob!',
    birds: ['bomb', 'chuck', 'terence'],
    blocks: [
      { x: 620, y: 426, w: 22, h: 92, material: 'wood', isKeystone: true },
      { x: 720, y: 426, w: 22, h: 92, material: 'wood', isKeystone: true },
      { x: 670, y: 370, w: 132, h: 20, material: 'stone' },
      { x: 670, y: 452, w: 36, h: 36, material: 'tnt', isKeystone: true },
    ],
    pigs: [{ x: 642, y: 454 }, { x: 698, y: 454 }, { x: 670, y: 344, helmet: true }],
    recommendedAngle: [46, 58],
    recommendedPower: [90, 100],
    tip: 'Heavy Volcano Gravity (1.48×) pulls down hard! Aim higher (~50°) and pull FULL 95–100% power!',
    xrayWhy: 'Stronger gravity curves shots downward faster — pull 95%+ power around 48°–54° to reach!',
  },
  {
    id: 20,
    world: 'volcano',
    title: 'Lv 20: Terence vs. Basalt Fortress!',
    birds: ['terence', 'terence', 'bomb'],
    blocks: [
      { x: 565, y: 426, w: 26, h: 92, material: 'stone', isKeystone: true },
      { x: 650, y: 426, w: 26, h: 92, material: 'stone', isKeystone: true },
      { x: 735, y: 426, w: 26, h: 92, material: 'stone' },
      { x: 608, y: 370, w: 112, h: 20, material: 'stone' },
      { x: 692, y: 370, w: 112, h: 20, material: 'stone' },
    ],
    pigs: [{ x: 608, y: 454, helmet: true }, { x: 692, y: 454, king: true }],
    recommendedAngle: [42, 52],
    recommendedPower: [90, 100],
    tip: 'Lob giant Terence at 46° with 100% power to smash straight through the triple basalt walls!',
    xrayWhy: 'Terence’s huge mass carries unstoppable momentum through all three stone pillars!',
  },
  {
    id: 21,
    world: 'volcano',
    title: 'Lv 21: Volcano Mega-Ramp!',
    birds: ['chuck', 'bomb', 'red'],
    blocks: [
      { x: 510, y: 310, w: 200, h: 18, material: 'steel', angle: 0.38, isStatic: true },
      { x: 484, y: 260, w: 16, h: 40, material: 'wood', isKeystone: true },
      { x: 690, y: 426, w: 26, h: 92, material: 'stone' },
      { x: 790, y: 426, w: 26, h: 92, material: 'stone' },
      { x: 740, y: 370, w: 132, h: 20, material: 'stone' },
      { x: 740, y: 452, w: 36, h: 36, material: 'tnt', isKeystone: true },
    ],
    boulders: [{ x: 452, y: 244, radius: 25 }],
    pigs: [{ x: 712, y: 454, helmet: true }, { x: 768, y: 454, king: true }],
    recommendedAngle: [46, 58],
    recommendedPower: [74, 92],
    tip: 'In heavy 1.48× gravity, the boulder accelerates SUPER fast down the ramp! Dash Chuck into the wooden pin!',
    xrayWhy: 'Higher gravity = bigger Potential Energy (m·g·h), so the rolling boulder hits with massive force!',
  },
  {
    id: 22,
    world: 'volcano',
    title: 'Lv 22: Thermal Updraft & Egg Bomb!',
    birds: ['matilda', 'hal', 'bomb'],
    blocks: [
      { x: 560, y: 392, w: 26, h: 160, material: 'steel', isStatic: true },
      { x: 670, y: 432, w: 20, h: 80, material: 'stone' },
      { x: 780, y: 432, w: 20, h: 80, material: 'stone' },
      { x: 725, y: 382, w: 136, h: 18, material: 'wood', isKeystone: true },
      { x: 725, y: 452, w: 38, h: 38, material: 'tnt', isKeystone: true },
    ],
    windZones: [{ x: 380, y: 170, w: 130, h: 300, upwardAccel: 920 }],
    pigs: [{ x: 696, y: 454 }, { x: 754, y: 454, helmet: true }, { x: 725, y: 356 }],
    goldenEgg: { x: 445, y: 150 },
    recommendedAngle: [34, 48],
    recommendedPower: [78, 96],
    tip: 'Ride the hot volcano updraft column over the tall steel wall, then TAP MID-AIR to drop Matilda’s Egg Bomb!',
    xrayWhy: 'The rising thermal air column counteracts heavy gravity and lifts Matilda right over the shield!',
  },
  {
    id: 23,
    world: 'volcano',
    title: 'Lv 23: Twin Obsidian Wrecking Balls!',
    birds: ['blues', 'bomb', 'terence'],
    blocks: [
      { x: 625, y: 426, w: 22, h: 92, material: 'stone' },
      { x: 725, y: 426, w: 22, h: 92, material: 'stone' },
      { x: 825, y: 426, w: 22, h: 92, material: 'stone' },
      { x: 675, y: 370, w: 124, h: 18, material: 'ice', isKeystone: true },
      { x: 775, y: 370, w: 124, h: 18, material: 'ice', isKeystone: true },
    ],
    boulders: [
      { x: 655, y: 225, radius: 22, ropeAnchor: { x: 675, y: 95 } },
      { x: 755, y: 225, radius: 22, ropeAnchor: { x: 775, y: 95 } },
    ],
    pigs: [{ x: 675, y: 454, helmet: true }, { x: 775, y: 454, king: true }],
    recommendedAngle: [52, 66],
    recommendedPower: [86, 100],
    tip: 'Fire The Blues high (~58°) and TAP MID-AIR to slice BOTH pendulum ropes at once!',
    xrayWhy: 'Splitting into 3 birds cuts both pendulum ropes so twin heavy boulders smash through the ice roofs!',
  },
  {
    id: 24,
    world: 'volcano',
    title: 'Lv 24: Grand Physics Champion!',
    birds: ['chuck', 'matilda', 'bomb', 'terence'],
    blocks: [
      { x: 485, y: 300, w: 165, h: 16, material: 'steel', angle: 0.36, isStatic: true },
      { x: 460, y: 256, w: 14, h: 36, material: 'wood', isKeystone: true },
      { x: 615, y: 452, w: 36, h: 36, material: 'tnt', isKeystone: true },
      { x: 675, y: 426, w: 24, h: 92, material: 'stone', isKeystone: true },
      { x: 775, y: 426, w: 24, h: 92, material: 'stone' },
      { x: 875, y: 426, w: 24, h: 92, material: 'stone' },
      { x: 725, y: 370, w: 126, h: 20, material: 'wood' },
      { x: 825, y: 370, w: 126, h: 20, material: 'wood' },
      { x: 775, y: 350, w: 38, h: 38, material: 'tnt', isKeystone: true },
    ],
    boulders: [
      { x: 432, y: 242, radius: 22 },
      { x: 760, y: 215, radius: 23, ropeAnchor: { x: 780, y: 88 } },
    ],
    bouncePads: [{ x: 370, y: 462, w: 80, angle: -0.1, restitution: 1.25 }],
    pigs: [
      { x: 725, y: 454, helmet: true },
      { x: 825, y: 454, helmet: true },
      { x: 775, y: 312, king: true },
    ],
    goldenEgg: { x: 880, y: 260 },
    recommendedAngle: [46, 58],
    recommendedPower: [76, 98],
    tip: 'Grand Finale! Combine Ramp Boulder, Pendulum Wrecking Ball, TNT Chain Reactions & Giant Terence!',
    xrayWhy: 'Release the ramp boulder AND drop the top pendulum onto the upper TNT to bring down the Volcano Citadel!',
  },
];
