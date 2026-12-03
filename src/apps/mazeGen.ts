export interface Cell { N: boolean; E: boolean; S: boolean; W: boolean }
export interface Maze { w: number; h: number; cells: Cell[][]; numbers: { x: number; y: number; n: number }[] }
export type Dir = 'N' | 'E' | 'S' | 'W';

export const STEP: Record<Dir, [number, number]> = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
const OPP: Record<Dir, Dir> = { N: 'S', S: 'N', E: 'W', W: 'E' };
const DIRS: Dir[] = ['N', 'E', 'S', 'W'];

export type MazeDifficulty = 'Junior' | 'Beginner' | 'Intermediate' | 'Advanced';

export interface MazeDifficultyConfig {
  key: MazeDifficulty;
  label: string;
  badge: string;
  color: string;
  baseSize: number;
  maxSize: number;
  numbers: number;
  desc: string;
}

export const MAZE_DIFFICULTIES: MazeDifficultyConfig[] = [
  { key: 'Junior', label: 'Junior', badge: '🌱', color: '#4ade80', baseSize: 8, maxSize: 10, numbers: 3, desc: '8×8–10×10 · 3 numbers' },
  { key: 'Beginner', label: 'Beginner', badge: '🧭', color: '#38bdf8', baseSize: 12, maxSize: 14, numbers: 4, desc: '12×12–14×14 · 4 numbers' },
  { key: 'Intermediate', label: 'Intermediate', badge: '🌟', color: '#fbbf24', baseSize: 16, maxSize: 18, numbers: 5, desc: '16×16–18×18 · 5 numbers' },
  { key: 'Advanced', label: 'Advanced', badge: '🏆', color: '#f87171', baseSize: 20, maxSize: 24, numbers: 6, desc: '20×20–24×24 · 6 numbers' },
];

export function specForTier(tier: MazeDifficulty, tierLevel: number): { size: number; numbers: number } {
  const cfg = MAZE_DIFFICULTIES.find((d) => d.key === tier) || MAZE_DIFFICULTIES[0];
  const size = Math.min(cfg.baseSize + Math.floor(tierLevel / 2) * 2, cfg.maxSize);
  return { size, numbers: cfg.numbers };
}

/** Maze size and how many numbers to collect, by level. Level 0 is already 12x12; the cap is 30x30 with 6 numbers. */
export function mazeSpec(level: number) {
  return { size: Math.min(12 + level * 2, 30), numbers: Math.min(3 + Math.floor(level / 2), 6) };
}

/**
 * Perfect maze (exactly one route between any two cells) via an iterative depth-first search, which makes
 * long winding corridors with many dead ends. Numbers 1..k sit far from the start and spread out.
 */
export function generateMaze(w: number, h: number, k: number, rng: () => number = Math.random): Maze {
  const cells: Cell[][] = Array.from({ length: h }, () => Array.from({ length: w }, () => ({ N: true, E: true, S: true, W: true })));
  const seen = Array.from({ length: h }, () => Array<boolean>(w).fill(false));
  const stack: [number, number][] = [[0, 0]];
  seen[0][0] = true;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const opts = DIRS.filter((d) => {
      const nx = x + STEP[d][0], ny = y + STEP[d][1];
      return nx >= 0 && ny >= 0 && nx < w && ny < h && !seen[ny][nx];
    });
    if (!opts.length) { stack.pop(); continue; }
    const d = opts[Math.floor(rng() * opts.length)];
    const nx = x + STEP[d][0], ny = y + STEP[d][1];
    cells[y][x][d] = false;
    cells[ny][nx][OPP[d]] = false;
    seen[ny][nx] = true;
    stack.push([nx, ny]);
  }
  // numbers: spread across the maze, each in its own horizontal band so he must explore, not just run a line
  const taken = new Set(['0,0', `${w - 1},${h - 1}`]);
  const numbers: Maze['numbers'] = [];
  for (let i = 0; i < k; i++) {
    let guard = 0;
    while (guard++ < 800) {
      const x = Math.floor(rng() * w);
      const bandH = h / k;
      const y = Math.min(h - 1, Math.floor(bandH * ((i + Math.floor(rng() * 1.99)) % k) + rng() * bandH));
      if (taken.has(`${x},${y}`) || x + y < 3) continue;
      taken.add(`${x},${y}`);
      numbers.push({ x, y, n: 0 });
      break;
    }
  }
  numbers.sort(() => rng() - 0.5).forEach((n, i) => { n.n = i + 1; });
  return { w, h, cells, numbers };
}

export const openDirs = (m: Maze, x: number, y: number): Dir[] => DIRS.filter((d) => !m.cells[y][x][d]);

/**
 * Run along a corridor: keep moving until a junction, dead end, target number or the exit.
 * If targetNumber is provided, only stops at that specific number (so players can freely pass
 * higher numbers without stopping when navigating to their current target number).
 */
export function slide(m: Maze, x: number, y: number, d: Dir, targetNumber?: number): { x: number; y: number }[] {
  const path: { x: number; y: number }[] = [];
  let dir = d;
  if (m.cells[y][x][dir]) return path;
  for (let i = 0; i < m.w * m.h; i++) {
    x += STEP[dir][0]; y += STEP[dir][1];
    path.push({ x, y });
    const hitTarget = targetNumber !== undefined
      ? m.numbers.some((n) => n.x === x && n.y === y && n.n === targetNumber)
      : m.numbers.some((n) => n.x === x && n.y === y);
    if (hitTarget || (x === m.w - 1 && y === m.h - 1)) break;
    const exits = openDirs(m, x, y).filter((o) => o !== OPP[dir]);
    if (exits.length !== 1) break; // junction or dead end
    dir = exits[0];
  }
  return path;
}

/** Can you walk from (0,0) to every cell? (used by tests) */
export function reachable(m: Maze): number {
  const seen = new Set<string>(['0,0']);
  const q: [number, number][] = [[0, 0]];
  while (q.length) {
    const [x, y] = q.pop()!;
    for (const d of openDirs(m, x, y)) {
      const nx = x + STEP[d][0], ny = y + STEP[d][1];
      if (!seen.has(`${nx},${ny}`)) { seen.add(`${nx},${ny}`); q.push([nx, ny]); }
    }
  }
  return seen.size;
}

/** Length of the shortest route from start to exit (used by tests / difficulty checks). */
export function solutionLength(m: Maze): number {
  const dist = new Map<string, number>([['0,0', 0]]);
  const q: [number, number][] = [[0, 0]];
  while (q.length) {
    const [x, y] = q.shift()!;
    for (const d of openDirs(m, x, y)) {
      const nx = x + STEP[d][0], ny = y + STEP[d][1], k = `${nx},${ny}`;
      if (!dist.has(k)) { dist.set(k, dist.get(`${x},${y}`)! + 1); q.push([nx, ny]); }
    }
  }
  return dist.get(`${m.w - 1},${m.h - 1}`) ?? -1;
}

/** Shortest BFS path between any two cells (used for the kid-friendly 💡 Hint breadcrumb trail). */
export function shortestPath(
  m: Maze,
  startX: number,
  startY: number,
  targetX: number,
  targetY: number
): { x: number; y: number }[] {
  const startKey = `${startX},${startY}`;
  const targetKey = `${targetX},${targetY}`;
  if (startKey === targetKey) return [{ x: startX, y: startY }];
  const parent = new Map<string, string | null>([[startKey, null]]);
  const q: [number, number][] = [[startX, startY]];
  while (q.length) {
    const [x, y] = q.shift()!;
    const key = `${x},${y}`;
    if (key === targetKey) break;
    for (const d of openDirs(m, x, y)) {
      const nx = x + STEP[d][0];
      const ny = y + STEP[d][1];
      const nk = `${nx},${ny}`;
      if (!parent.has(nk)) {
        parent.set(nk, key);
        q.push([nx, ny]);
      }
    }
  }
  if (!parent.has(targetKey)) return [];
  const rev: { x: number; y: number }[] = [];
  let cur: string | null = targetKey;
  while (cur) {
    const [cx, cy] = cur.split(',').map(Number);
    rev.push({ x: cx, y: cy });
    cur = parent.get(cur) ?? null;
  }
  return rev.reverse();
}
