/**
 * Turbo Racer 3D — Pure 3D Arcade Racing Physics Engine (Three.js ready).
 * Supports continuous steering, 3D rolling hills, sweeping curves, 3D jump ramps
 * with airborne gravity physics (jump over rival cars!), turbo boost pads & spinning stars.
 */

export type VehicleId = 'car' | 'bike' | 'truck';
export type TrackId = 'beach' | 'canyon' | 'space';

export const ROAD_WIDTH = 14; // meters wide
export const MAX_PLAYER_X = 5.0; // playable half-width

export interface VehicleConfig {
  id: VehicleId;
  name: string;
  badge: string;
  bodyColor: string;
  accentColor: string;
  topSpeed: number; // meters/sec
  steerSpeed: number; // lateral meters/sec
  jumpPower: number; // upward m/s off ramps
}

export interface TrackConfig {
  id: TrackId;
  name: string;
  badge: string;
  difficulty: 'Easy' | 'Medium' | 'Fast';
  distanceGoal: number; // meters to finish arch
  skyColor: string;
  fogColor: string;
  groundColor: string;
  roadColor: string;
  curbA: string;
  curbB: string;
  accent: string;
  hillAmp: number; // vertical hill amplitude in meters
  curveAmp: number; // horizontal curve amplitude in meters
  baseSpeed: number;
  spawnSpacing: number; // meters between spawns
}

export const VEHICLES: VehicleConfig[] = [
  {
    id: 'car',
    name: 'Turbo F1 Car',
    badge: '🏎️',
    bodyColor: '#ef4444',
    accentColor: '#fde047',
    topSpeed: 54,
    steerSpeed: 13.5,
    jumpPower: 15.5,
  },
  {
    id: 'bike',
    name: 'Superbike',
    badge: '🏍️',
    bodyColor: '#38bdf8',
    accentColor: '#facc15',
    topSpeed: 58,
    steerSpeed: 16.0,
    jumpPower: 17.5,
  },
  {
    id: 'truck',
    name: 'Monster Truck',
    badge: '🚜',
    bodyColor: '#22c55e',
    accentColor: '#fb923c',
    topSpeed: 50,
    steerSpeed: 12.0,
    jumpPower: 16.5,
  },
];

export const TRACKS: TrackConfig[] = [
  {
    id: 'beach',
    name: 'Sunny Coast',
    badge: '🌴',
    difficulty: 'Easy',
    distanceGoal: 1200,
    skyColor: '#38bdf8',
    fogColor: '#bae6fd',
    groundColor: '#eab308',
    roadColor: '#334155',
    curbA: '#ef4444',
    curbB: '#ffffff',
    accent: '#4ade80',
    hillAmp: 2.2,
    curveAmp: 4.0,
    baseSpeed: 42,
    spawnSpacing: 34,
  },
  {
    id: 'canyon',
    name: 'Volcano Ridge',
    badge: '🌋',
    difficulty: 'Medium',
    distanceGoal: 1600,
    skyColor: '#ea580c',
    fogColor: '#fdba74',
    groundColor: '#9a3412',
    roadColor: '#292524',
    curbA: '#f97316',
    curbB: '#fef08a',
    accent: '#fbbf24',
    hillAmp: 3.4,
    curveAmp: 6.5,
    baseSpeed: 48,
    spawnSpacing: 28,
  },
  {
    id: 'space',
    name: 'Neon Space',
    badge: '🌌',
    difficulty: 'Fast',
    distanceGoal: 2000,
    skyColor: '#0f0728',
    fogColor: '#3b0764',
    groundColor: '#1e1b4b',
    roadColor: '#0f172a',
    curbA: '#22d3ee',
    curbB: '#e879f9',
    accent: '#c084fc',
    hillAmp: 4.0,
    curveAmp: 8.0,
    baseSpeed: 54,
    spawnSpacing: 24,
  },
];

/** Continuous 3D hill elevation at track distance `s` (meters). */
export function roadElevation(s: number, track: TrackConfig): number {
  return (
    Math.sin(s * 0.022) * track.hillAmp +
    Math.cos(s * 0.011) * (track.hillAmp * 0.55)
  );
}

/** Continuous 3D horizontal curve offset at track distance `s` (meters). */
export function roadCurveX(s: number, track: TrackConfig): number {
  return (
    Math.sin(s * 0.014) * track.curveAmp +
    Math.sin(s * 0.006) * (track.curveAmp * 0.5)
  );
}

export type RoadItemKind = 'rival' | 'star' | 'boost' | 'ramp';

export interface RoadItem {
  id: number;
  kind: RoadItemKind;
  /** Lateral offset from road center (-4.2 .. +4.2 meters) */
  x: number;
  /** Track distance in meters */
  s: number;
  color: string;
  collected?: boolean;
}

export interface RaceState {
  phase: 'garage' | 'racing' | 'finished';
  /** Lateral offset from road center (-MAX_PLAYER_X..+MAX_PLAYER_X) */
  playerX: number;
  /** Lateral velocity for smooth steering tilt/lean */
  lateralVel: number;
  /** Height ABOVE the road surface in meters (0 = grounded, >0 = airborne jump!) */
  airY: number;
  /** Vertical jump velocity (m/s) */
  velY: number;
  /** Distance traveled along the track (meters) */
  distance: number;
  /** Current forward speed (m/s) */
  speed: number;
  stars: number;
  jumps: number;
  /** Turbo charge 0..100 */
  turboCharge: number;
  /** Active nitro seconds remaining */
  turboTimer: number;
  /** Gentle bump recovery seconds */
  bumpTimer: number;
  bumps: number;
  elapsedSec: number;
  nextSpawnS: number;
  nextItemId: number;
  items: RoadItem[];
}

export function vehicleById(id: VehicleId): VehicleConfig {
  return VEHICLES.find((v) => v.id === id) || VEHICLES[0];
}

export function trackById(id: TrackId): TrackConfig {
  return TRACKS.find((t) => t.id === id) || TRACKS[0];
}

export function createInitialRaceState(): RaceState {
  return {
    phase: 'garage',
    playerX: 0,
    lateralVel: 0,
    airY: 0,
    velY: 0,
    distance: 0,
    speed: 0,
    stars: 0,
    jumps: 0,
    turboCharge: 55,
    turboTimer: 0,
    bumpTimer: 0,
    bumps: 0,
    elapsedSec: 0,
    nextSpawnS: 45,
    nextItemId: 1,
    items: [],
  };
}

export interface TickEvents {
  gotStar: boolean;
  gotBoost: boolean;
  hitRamp: boolean;
  landedJump: boolean;
  bumped: boolean;
  finished: boolean;
}

const RIVAL_COLORS = ['#f97316', '#a855f7', '#eab308', '#ec4899', '#14b8a6', '#3b82f6'];
const LANE_XS = [-3.6, 0, 3.6];
const GRAVITY = 34;

/**
 * Advance the 3D race physics by `dt` seconds.
 * `steerDir`: -1 (left), 0 (straight), +1 (right) — smooth continuous 3D steering!
 */
export function tickRace(
  state: RaceState,
  dt: number,
  steerDir: number,
  track: TrackConfig,
  vehicle: VehicleConfig,
  rng: () => number = Math.random
): { state: RaceState; events: TickEvents } {
  const events: TickEvents = {
    gotStar: false,
    gotBoost: false,
    hitRamp: false,
    landedJump: false,
    bumped: false,
    finished: false,
  };
  if (state.phase !== 'racing') return { state, events };

  const clampedDt = Math.min(0.05, Math.max(0.001, dt));
  let turboTimer = Math.max(0, state.turboTimer - clampedDt);
  let bumpTimer = Math.max(0, state.bumpTimer - clampedDt);
  let turboCharge = Math.min(100, state.turboCharge + clampedDt * 9);

  // Forward speed
  const cruiseSpeed = (track.baseSpeed + vehicle.topSpeed) * 0.5;
  const desiredSpeed =
    bumpTimer > 0 ? cruiseSpeed * 0.52 : turboTimer > 0 ? cruiseSpeed * 1.48 : cruiseSpeed;
  const speed = state.speed + (desiredSpeed - state.speed) * Math.min(1, clampedDt * 5.0);

  // Smooth continuous lateral steering
  const targetLatVel = Math.max(-1, Math.min(1, steerDir)) * vehicle.steerSpeed;
  const lateralVel = state.lateralVel + (targetLatVel - state.lateralVel) * Math.min(1, clampedDt * 11);
  const playerX = Math.max(-MAX_PLAYER_X, Math.min(MAX_PLAYER_X, state.playerX + lateralVel * clampedDt));

  // Vertical jump physics (gravity)
  let airY = state.airY;
  let velY = state.velY;
  if (airY > 0 || velY > 0) {
    airY += velY * clampedDt;
    velY -= GRAVITY * clampedDt;
    if (airY <= 0) {
      airY = 0;
      velY = 0;
      events.landedJump = true;
    }
  }

  const distance = Math.min(track.distanceGoal, state.distance + speed * clampedDt);
  const elapsedSec = state.elapsedSec + clampedDt;

  // Move rivals forward slightly slower than player & check 3D collisions
  let stars = state.stars;
  let jumps = state.jumps;
  let bumps = state.bumps;
  const items: RoadItem[] = [];

  for (let i = 0; i < state.items.length; i++) {
    const it = state.items[i];
    const nextS = it.kind === 'rival' ? it.s + cruiseSpeed * 0.32 * clampedDt : it.s;
    if (nextS < distance - 24) continue;

    let collected = it.collected;
    const ds = Math.abs(nextS - distance);
    const dx = Math.abs(it.x - playerX);

    if (!collected && ds < 3.0 && dx < (it.kind === 'ramp' || it.kind === 'boost' ? 2.4 : 2.0)) {
      if (it.kind === 'star') {
        collected = true;
        stars += 1;
        turboCharge = Math.min(100, turboCharge + 24);
        events.gotStar = true;
      } else if (it.kind === 'boost' && airY < 0.8) {
        collected = true;
        turboTimer = Math.max(turboTimer, 2.5);
        events.gotBoost = true;
      } else if (it.kind === 'ramp' && airY < 1.2) {
        collected = true;
        velY = vehicle.jumpPower;
        airY = Math.max(airY, 0.2);
        jumps += 1;
        stars += 1;
        turboCharge = Math.min(100, turboCharge + 20);
        events.hitRamp = true;
      } else if (it.kind === 'rival' && airY < 1.6 && bumpTimer <= 0 && turboTimer <= 0) {
        // Notice: if airY >= 1.6, Rowan JUMPS RIGHT OVER the rival car!!
        collected = true;
        bumpTimer = 0.7;
        bumps += 1;
        events.bumped = true;
      }
    }

    if (!collected || it.kind === 'rival' || it.kind === 'ramp' || it.kind === 'boost') {
      items.push({ ...it, s: nextS, collected });
    }
  }

  // Spawn upcoming 3D items well ahead of the player (horizon = distance + 195m)
  let nextSpawnS = state.nextSpawnS;
  let nextItemId = state.nextItemId;
  while (nextSpawnS < distance + 195 && nextSpawnS < track.distanceGoal - 45) {
    const spawnS = nextSpawnS;
    nextSpawnS += track.spawnSpacing * (0.8 + rng() * 0.45);

    const laneIdx = Math.floor(rng() * 3);
    const laneX = LANE_XS[laneIdx];
    const roll = rng();

    if (roll < 0.28) {
      // 3D JUMP RAMP + floating star right above/after the ramp!
      items.push({ id: nextItemId++, kind: 'ramp', x: laneX, s: spawnS, color: '#f59e0b' });
      items.push({ id: nextItemId++, kind: 'star', x: laneX, s: spawnS + 10, color: '#fde047' });
    } else if (roll < 0.62) {
      // Rival car in one lane + rewarding Star Coin in an open lane!
      items.push({
        id: nextItemId++,
        kind: 'rival',
        x: laneX,
        s: spawnS,
        color: RIVAL_COLORS[Math.floor(rng() * RIVAL_COLORS.length)],
      });
      const otherX = LANE_XS[(laneIdx + 1 + Math.floor(rng() * 2)) % 3];
      items.push({ id: nextItemId++, kind: 'star', x: otherX, s: spawnS + 2, color: '#fde047' });
    } else if (roll < 0.84) {
      // 3-Star Coin Trail!
      items.push({ id: nextItemId++, kind: 'star', x: laneX, s: spawnS, color: '#fde047' });
      items.push({ id: nextItemId++, kind: 'star', x: laneX, s: spawnS + 6, color: '#fde047' });
    } else {
      // Glowing Cyan Turbo Boost Pad!
      items.push({ id: nextItemId++, kind: 'boost', x: laneX, s: spawnS, color: '#22d3ee' });
    }
  }

  let phase: RaceState['phase'] = state.phase;
  if (distance >= track.distanceGoal) {
    phase = 'finished';
    events.finished = true;
  }

  return {
    state: {
      phase,
      playerX,
      lateralVel,
      airY,
      velY,
      distance,
      speed,
      stars,
      jumps,
      turboCharge,
      turboTimer,
      bumpTimer,
      bumps,
      elapsedSec,
      nextSpawnS,
      nextItemId,
      items,
    },
    events,
  };
}
