/**
 * Turbo Racer — Pure Arcade Racing Engine (Vehicles, Tracks, Spawning & Physics).
 * Designed for 60fps HTML5 2D Canvas on Chromecast TV, old iPad (iOS 9.3.5), and Mobile phones.
 */

export type VehicleId = 'car' | 'bike' | 'truck';
export type TrackId = 'beach' | 'canyon' | 'space';

export interface VehicleConfig {
  id: VehicleId;
  name: string;
  badge: string;
  bodyColor: string;
  accentColor: string;
  topSpeed: number; // units per second
  handling: number; // lane-switch speed
}

export interface TrackConfig {
  id: TrackId;
  name: string;
  badge: string;
  difficulty: 'Easy' | 'Medium' | 'Fast';
  distanceGoal: number; // meters to finish line
  skyTop: string;
  skyBottom: string;
  groundA: string;
  groundB: string;
  roadA: string;
  roadB: string;
  curbA: string;
  curbB: string;
  accent: string;
  baseSpeed: number;
  trafficRate: number; // seconds between rival spawns
  curveAmp: number;
}

export const VEHICLES: VehicleConfig[] = [
  {
    id: 'car',
    name: 'Turbo Car',
    badge: '🏎️',
    bodyColor: '#ef4444',
    accentColor: '#fde047',
    topSpeed: 118,
    handling: 9.5,
  },
  {
    id: 'bike',
    name: 'Superbike',
    badge: '🏍️',
    bodyColor: '#38bdf8',
    accentColor: '#facc15',
    topSpeed: 126,
    handling: 11.5,
  },
  {
    id: 'truck',
    name: 'Monster Truck',
    badge: '🚜',
    bodyColor: '#22c55e',
    accentColor: '#fb923c',
    topSpeed: 112,
    handling: 8.5,
  },
];

export const TRACKS: TrackConfig[] = [
  {
    id: 'beach',
    name: 'Sunny Beach',
    badge: '🌴',
    difficulty: 'Easy',
    distanceGoal: 1000,
    skyTop: '#0284c7',
    skyBottom: '#7dd3fc',
    groundA: '#eab308',
    groundB: '#ca8a04',
    roadA: '#334155',
    roadB: '#475569',
    curbA: '#ef4444',
    curbB: '#ffffff',
    accent: '#4ade80',
    baseSpeed: 88,
    trafficRate: 1.55,
    curveAmp: 0.35,
  },
  {
    id: 'canyon',
    name: 'Volcano Canyon',
    badge: '🌋',
    difficulty: 'Medium',
    distanceGoal: 1400,
    skyTop: '#7c2d12',
    skyBottom: '#fb923c',
    groundA: '#9a3412',
    groundB: '#7c2d12',
    roadA: '#292524',
    roadB: '#44403c',
    curbA: '#f97316',
    curbB: '#fef08a',
    accent: '#fbbf24',
    baseSpeed: 102,
    trafficRate: 1.25,
    curveAmp: 0.55,
  },
  {
    id: 'space',
    name: 'Neon Space',
    badge: '🌌',
    difficulty: 'Fast',
    distanceGoal: 1800,
    skyTop: '#090418',
    skyBottom: '#3b0764',
    groundA: '#1e1b4b',
    groundB: '#312e81',
    roadA: '#0f172a',
    roadB: '#1e293b',
    curbA: '#22d3ee',
    curbB: '#e879f9',
    accent: '#c084fc',
    baseSpeed: 116,
    trafficRate: 1.05,
    curveAmp: 0.72,
  },
];

export type RoadItemKind = 'rival' | 'star' | 'boost';

export interface RoadItem {
  id: number;
  kind: RoadItemKind;
  /** Lane index: -1 (left), 0 (center), 1 (right) */
  lane: -1 | 0 | 1;
  /** Depth from horizon (0 = far horizon, 1 = player car, >1.15 = passed off-screen) */
  z: number;
  color: string;
  collected?: boolean;
}

export interface RaceState {
  phase: 'garage' | 'racing' | 'finished';
  /** Target discrete lane (-1, 0, 1) */
  targetLane: -1 | 0 | 1;
  /** Smoothly interpolated lane position (-1..1) */
  playerX: number;
  distance: number;
  speed: number;
  stars: number;
  /** Turbo charge 0..100 */
  turboCharge: number;
  /** Remaining active turbo seconds */
  turboTimer: number;
  /** Brief gentle bump recovery timer */
  bumpTimer: number;
  bumps: number;
  elapsedSec: number;
  nextSpawnIn: number;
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
    targetLane: 0,
    playerX: 0,
    distance: 0,
    speed: 0,
    stars: 0,
    turboCharge: 40,
    turboTimer: 0,
    bumpTimer: 0,
    bumps: 0,
    elapsedSec: 0,
    nextSpawnIn: 0.6,
    nextItemId: 1,
    items: [],
  };
}

export interface TickEvents {
  gotStar: boolean;
  gotBoost: boolean;
  bumped: boolean;
  finished: boolean;
}

const RIVAL_COLORS = ['#f97316', '#a855f7', '#eab308', '#ec4899', '#14b8a6'];
const LANES: (-1 | 0 | 1)[] = [-1, 0, 1];

/**
 * Advance the race simulation by `dt` seconds (pure immutable-friendly updater).
 * Kid-friendly: bumping a rival bounces gently & briefly slows down — never Game Over!
 */
export function tickRace(
  state: RaceState,
  dt: number,
  track: TrackConfig,
  vehicle: VehicleConfig,
  rng: () => number = Math.random
): { state: RaceState; events: TickEvents } {
  const events: TickEvents = { gotStar: false, gotBoost: false, bumped: false, finished: false };
  if (state.phase !== 'racing') return { state, events };

  const clampedDt = Math.min(0.05, Math.max(0.001, dt));
  let turboTimer = Math.max(0, state.turboTimer - clampedDt);
  let bumpTimer = Math.max(0, state.bumpTimer - clampedDt);
  let turboCharge = Math.min(100, state.turboCharge + clampedDt * 8);

  // Target speed depends on track + vehicle + turbo / bump
  const cruiseSpeed = (track.baseSpeed + vehicle.topSpeed) * 0.5;
  const desiredSpeed =
    bumpTimer > 0 ? cruiseSpeed * 0.48 : turboTimer > 0 ? cruiseSpeed * 1.48 : cruiseSpeed;
  const speed = state.speed + (desiredSpeed - state.speed) * Math.min(1, clampedDt * 5.5);

  // Smooth steering toward target lane
  const diffX = state.targetLane - state.playerX;
  const playerX =
    Math.abs(diffX) < 0.01
      ? state.targetLane
      : state.playerX + diffX * Math.min(1, clampedDt * vehicle.handling);

  const distance = Math.min(track.distanceGoal, state.distance + speed * clampedDt);
  const elapsedSec = state.elapsedSec + clampedDt;

  // Move existing road items toward the player
  const zSpeed = (speed / 115) * 0.72;
  let stars = state.stars;
  let bumps = state.bumps;
  const items: RoadItem[] = [];

  for (let i = 0; i < state.items.length; i++) {
    const it = state.items[i];
    const nextZ = it.z + (it.kind === 'rival' ? zSpeed * 0.78 : zSpeed) * clampedDt;
    if (nextZ > 1.2) continue;

    let collected = it.collected;
    // Check collision near player plane (z between 0.86 and 1.03)
    if (!collected && nextZ >= 0.86 && nextZ <= 1.03 && Math.abs(it.lane - playerX) < 0.48) {
      collected = true;
      if (it.kind === 'star') {
        stars += 1;
        turboCharge = Math.min(100, turboCharge + 22);
        events.gotStar = true;
      } else if (it.kind === 'boost') {
        turboTimer = Math.max(turboTimer, 2.2);
        events.gotBoost = true;
      } else if (it.kind === 'rival' && bumpTimer <= 0 && turboTimer <= 0) {
        bumpTimer = 0.75;
        bumps += 1;
        events.bumped = true;
      }
    }

    if (!collected || it.kind === 'rival') {
      items.push({ ...it, z: nextZ, collected });
    }
  }

  // Spawn new items near the horizon if not right at the finish line
  let nextSpawnIn = state.nextSpawnIn - clampedDt;
  let nextItemId = state.nextItemId;
  if (nextSpawnIn <= 0 && distance < track.distanceGoal - 120) {
    nextSpawnIn = track.trafficRate * (0.75 + rng() * 0.45);
    const lane = LANES[Math.floor(rng() * 3)];
    const roll = rng();
    if (roll < 0.46) {
      // Spawn a rival car in one lane AND a rewarding star coin in another lane!
      items.push({
        id: nextItemId++,
        kind: 'rival',
        lane,
        z: 0.04,
        color: RIVAL_COLORS[Math.floor(rng() * RIVAL_COLORS.length)],
      });
      const otherLanes = LANES.filter((l) => l !== lane);
      const starLane = otherLanes[Math.floor(rng() * otherLanes.length)];
      items.push({
        id: nextItemId++,
        kind: 'star',
        lane: starLane,
        z: 0.04,
        color: '#fde047',
      });
    } else if (roll < 0.78) {
      items.push({
        id: nextItemId++,
        kind: 'star',
        lane,
        z: 0.04,
        color: '#fde047',
      });
    } else {
      items.push({
        id: nextItemId++,
        kind: 'boost',
        lane,
        z: 0.04,
        color: '#22d3ee',
      });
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
      targetLane: state.targetLane,
      playerX,
      distance,
      speed,
      stars,
      turboCharge,
      turboTimer,
      bumpTimer,
      bumps,
      elapsedSec,
      nextSpawnIn,
      nextItemId,
      items,
    },
    events,
  };
}
