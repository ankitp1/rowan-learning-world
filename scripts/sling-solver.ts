/**
 * Sling Birds level solver.
 *
 * Plays every level with a greedy brute-force search over (angle, power, ability timing)
 * using the real physics engine, to prove each level can be beaten with the birds it
 * gives you and to report the best opening shot (used for X-Ray hints).
 *
 *   npx vite-node scripts/sling-solver.ts            # all levels
 *   npx vite-node scripts/sling-solver.ts 5 6 7      # specific level ids
 *   npx vite-node scripts/sling-solver.ts --json out.json
 */
import {
  activateBirdAbility,
  createInitialSimState,
  launchBird,
  stepSlingPhysics,
  SLING_BIRDS_LEVELS,
  type SlingLevel,
  type SlingSimState,
} from '../src/apps/slingBirdsLogic';

const DT = 1 / 60;
const ABILITY_TIMES = [null, 0.35, 0.6, 0.85, 1.15, 1.6, 2.2, 2.9];
const NO_ABILITY = new Set(['terence']);

export interface ShotChoice {
  angle: number;
  power: number;
  tapAt: number | null;
}

export interface ShotResult {
  shot: ShotChoice;
  state: SlingSimState;
  popped: number;
  damage: number;
}

function livePigs(s: SlingSimState) {
  return s.pigs.filter((p) => !p.popped).length;
}

function hpLeft(s: SlingSimState) {
  let t = 0;
  for (const p of s.pigs) if (!p.popped) t += Math.max(0, p.hp);
  return t;
}

/** Fires one bird and runs physics until the turn ends. */
export function playShot(state: SlingSimState, shot: ShotChoice): SlingSimState {
  let s = launchBird(state, shot.angle, shot.power);
  let t = 0;
  let tapped = shot.tapAt === null;
  while ((s.phase === 'flying' || s.phase === 'settling') && t < 25) {
    if (!tapped && t >= (shot.tapAt as number)) {
      tapped = true;
      s = activateBirdAbility(s).state;
    }
    s = stepSlingPhysics(s, DT);
    t += DT;
  }
  return s;
}

function powersFor(gravityScale: number): number[] {
  const lo = gravityScale < 0.3 ? 10 : gravityScale < 0.5 ? 20 : 40;
  const out: number[] = [];
  for (let p = lo; p <= 100; p += gravityScale < 0.5 ? 6 : 8) out.push(p);
  if (out[out.length - 1] !== 100) out.push(100);
  return out;
}

function angles(): number[] {
  // Search outward from 35° so natural parabolic arcs are preferred for X-Ray hints.
  return [35, 30, 40, 25, 45, 20, 50, 15, 55, 10, 60, 5, 65, 0, 70, -5, 75, -10, 80];
}

function better(a: ShotResult, b: ShotResult | null) {
  if (!b) return true;
  if (a.popped !== b.popped) return a.popped > b.popped;
  return a.damage > b.damage;
}

/** Best single shot from `state` for the next bird in the queue. */
export function bestShot(state: SlingSimState): ShotResult {
  const bird = state.queue[0];
  const before = livePigs(state);
  const hpBefore = hpLeft(state);
  const taps = NO_ABILITY.has(bird) ? [null] : ABILITY_TIMES;
  let best: ShotResult | null = null;
  for (const angle of angles()) {
    for (const power of powersFor(state.gravityScale)) {
      for (const tapAt of taps) {
        const shot = { angle, power, tapAt };
        const after = playShot(state, shot);
        const res: ShotResult = {
          shot,
          state: after,
          popped: before - livePigs(after),
          damage: hpBefore - hpLeft(after),
        };
        if (better(res, best)) best = res;
        if (livePigs(after) === 0) return res;
      }
    }
  }
  return best as ShotResult;
}

export interface LevelReport {
  id: number;
  title: string;
  solved: boolean;
  birdsUsed: number;
  birdsGiven: number;
  shots: ShotChoice[];
  firstShotWinRegion: number; // how many grid shots pop ≥1 pig on bird #1 (rough forgiveness)
  selfCollapse: boolean;
}

export function solveLevel(level: SlingLevel): LevelReport {
  // Stability check: a dud shot that lands near the sling must not pop any pig.
  const init = createInitialSimState(level);
  const dud = playShot(init, { angle: -15, power: 10, tapAt: null });
  const selfCollapse = livePigs(dud) < livePigs(init);

  let s = init;
  const shots: ShotChoice[] = [];
  while (s.phase === 'aiming' && s.queue.length > 0) {
    const r = bestShot(s);
    shots.push(r.shot);
    s = r.state;
  }

  // Forgiveness: count opening shots that pop at least one pig.
  let region = 0;
  const bird = init.queue[0];
  const taps = NO_ABILITY.has(bird) ? [null] : ABILITY_TIMES;
  for (const angle of angles()) {
    for (const power of powersFor(init.gravityScale)) {
      let hit = false;
      for (const tapAt of taps) {
        if (livePigs(playShot(init, { angle, power, tapAt })) < livePigs(init)) {
          hit = true;
          break;
        }
      }
      if (hit) region++;
    }
  }

  return {
    id: level.id,
    title: level.title,
    solved: s.phase === 'won',
    birdsUsed: shots.length,
    birdsGiven: level.birds.length,
    shots,
    firstShotWinRegion: region,
    selfCollapse,
  };
}

const isMain =
  typeof process !== 'undefined' &&
  Boolean(process.argv[1]?.includes('vite-node')) &&
  process.env.SLING_LIB !== '1';
if (isMain) {
  const args = process.argv.slice(2);
  const jsonIdx = args.indexOf('--json');
  const jsonOut = jsonIdx >= 0 ? args[jsonIdx + 1] : null;
  const ids = args.filter((a, i) => /^\d+$/.test(a) && (jsonIdx < 0 || i !== jsonIdx + 1)).map(Number);
  const levels = ids.length ? SLING_BIRDS_LEVELS.filter((l) => ids.includes(l.id)) : SLING_BIRDS_LEVELS;
  const reports: LevelReport[] = [];
  for (const lvl of levels) {
    const t0 = Date.now();
    const r = solveLevel(lvl);
    reports.push(r);
    const first = r.shots[0];
    console.log(
      `${r.solved ? 'OK  ' : 'FAIL'} #${r.id} ${r.title} — ${r.birdsUsed}/${r.birdsGiven} birds` +
        (first ? ` · opener ${first.angle}° ${first.power}% tap ${first.tapAt ?? '-'}` : '') +
        ` · hitRegion ${r.firstShotWinRegion}${r.selfCollapse ? ' · SELF-COLLAPSE!' : ''}` +
        ` · ${((Date.now() - t0) / 1000).toFixed(1)}s`
    );
  }
  if (jsonOut) {
    const fs = await import('node:fs');
    fs.writeFileSync(jsonOut, JSON.stringify(reports, null, 2));
  }
}
