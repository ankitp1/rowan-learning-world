/**
 * Track Builder (Pipe / Rail Connect Spatial Puzzle) Logic, Path Tracer, Hint Engine & 24 Curated Levels.
 * Designed for Rowan (age 5) on Chromecast TV remote + iPad (including iOS 9.3.5 Safari).
 */

export type Direction = 'N' | 'E' | 'S' | 'W';
export type Rotation = 0 | 90 | 180 | 270;
export type TileType =
  | 'start'
  | 'end'
  | 'straight'
  | 'curve'
  | 'bridge'
  | 'rock'
  | 'tree'
  | 'pond'
  | 'empty';

export type TrackDifficulty =
  | 'Junior'
  | 'Beginner'
  | 'Intermediate'
  | 'Advanced'
  | 'Master'
  | 'Grandmaster'
  | 'Legend'
  | 'Titan'
  | 'Cosmic'
  | 'Immortal';

export const TRACK_DIFFICULTIES: {
  key: TrackDifficulty;
  label: string;
  badge: string;
  color: string;
  range: string;
}[] = [
  { key: 'Junior', label: 'Junior', badge: '🌱', color: '#4ade80', range: '4×4 · 3–5 tracks' },
  { key: 'Beginner', label: 'Beginner', badge: '🚂', color: '#38bdf8', range: '4×4 & 5×5 · Trees & Ponds' },
  { key: 'Intermediate', label: 'Intermediate', badge: '🌉', color: '#fbbf24', range: '5×5 · River Bridges' },
  { key: 'Advanced', label: 'Advanced', badge: '🏆', color: '#f87171', range: '6×6 · Mountain Routes' },
  { key: 'Master', label: 'Master', badge: '👑', color: '#c084fc', range: '6×6 & 7×7 · Grand Networks' },
  { key: 'Grandmaster', label: 'Grandmaster', badge: '🔥', color: '#f97316', range: '7×7 · Multi-Bridge Mazes' },
  { key: 'Legend', label: 'Legend', badge: '💎', color: '#22d3ee', range: '8×8 · Epic Rail Empires' },
  { key: 'Titan', label: 'Titan', badge: '⚡', color: '#a855f7', range: '8×8 · Grand Bridges & Decoys' },
  { key: 'Cosmic', label: 'Cosmic', badge: '🚀', color: '#ec4899', range: '9×9 · Mega Rail Networks' },
  { key: 'Immortal', label: 'Immortal', badge: '🌟', color: '#facc15', range: '9×9 · Ultimate Rail Empires' },
];

export interface TrackCell {
  row: number;
  col: number;
  type: TileType;
  rotation: Rotation;
  fixed: boolean;
  /** Explicit single port for 'start' (outgoing) and 'end' (incoming). */
  port?: Direction;
}

export interface TrackPathTrace {
  connectedCells: [number, number][];
  isComplete: boolean;
  breakPoint: { row: number; col: number } | null;
}

export interface TrackHint {
  row: number;
  col: number;
  currentRotation: Rotation;
  targetRotation: Rotation;
  clicksNeeded: number;
  pieceType: TileType;
  hintText: string;
  whyText: string;
}

export interface TrackLevel {
  id: number;
  title: string;
  difficulty: TrackDifficulty;
  size: number;
  grid: TrackCell[][];
  startRotations: Rotation[][];
  solutionRotations: Rotation[][];
  solutionPath: [number, number][];
  rotatableCount: number;
  minMoves: number;
  decoyCount: number;
}

export const OPPOSITE_DIR: Record<Direction, Direction> = {
  N: 'S',
  E: 'W',
  S: 'N',
  W: 'E',
};

export const DIR_DELTAS: Record<Direction, [number, number]> = {
  N: [-1, 0],
  E: [0, 1],
  S: [1, 0],
  W: [0, -1],
};

export const DIR_NAMES: Record<Direction, string> = {
  N: 'North (up)',
  E: 'East (right)',
  S: 'South (down)',
  W: 'West (left)',
};

export function dirToRotation(dir: Direction): Rotation {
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

export function rotationToDir(rot: Rotation): Direction {
  switch (rot) {
    case 90:
      return 'E';
    case 180:
      return 'S';
    case 270:
      return 'W';
    default:
      return 'N';
  }
}

export function isTileRotatable(cell: Pick<TrackCell, 'type' | 'fixed'>): boolean {
  if (cell.fixed) return false;
  return cell.type === 'straight' || cell.type === 'curve' || cell.type === 'bridge';
}

/**
 * Rotates a track tile 90° clockwise:
 * - 'straight' & rotatable 'bridge' toggle cleanly between 0° (N-S) and 90° (E-W).
 * - 'curve' cycles 0° -> 90° -> 180° -> 270° -> 0°.
 */
export function rotateTileClockwise(cell: Pick<TrackCell, 'type' | 'rotation' | 'fixed'>): Rotation {
  if (!isTileRotatable(cell)) return cell.rotation;
  if (cell.type === 'straight' || cell.type === 'bridge') {
    return cell.rotation % 180 === 0 ? 90 : 0;
  }
  return (((cell.rotation + 90) % 360) as Rotation);
}

/**
 * Returns the active rail ports for a cell at its current rotation.
 */
export function getTilePorts(cell: Pick<TrackCell, 'type' | 'rotation' | 'port'>): Direction[] {
  switch (cell.type) {
    case 'start':
    case 'end':
      return [cell.port ?? rotationToDir(cell.rotation)];
    case 'straight':
    case 'bridge':
      return cell.rotation % 180 === 0 ? ['N', 'S'] : ['E', 'W'];
    case 'curve':
      switch (cell.rotation) {
        case 0:
          return ['N', 'E'];
        case 90:
          return ['E', 'S'];
        case 180:
          return ['S', 'W'];
        case 270:
          return ['W', 'N'];
      }
      return ['N', 'E'];
    default:
      return [];
  }
}

/**
 * Returns a fresh TrackCell[][] grid with the given rotation matrix applied.
 */
export function applyRotations(
  levelOrGrid: TrackLevel | TrackCell[][],
  rotations: Rotation[][]
): TrackCell[][] {
  const baseGrid = Array.isArray(levelOrGrid) ? levelOrGrid : levelOrGrid.grid;
  return baseGrid.map((rowCells, r) =>
    rowCells.map((cell, c) => ({
      ...cell,
      rotation: cell.fixed ? cell.rotation : (rotations[r]?.[c] ?? cell.rotation),
    }))
  );
}

function isTrackPiece(type: TileType): boolean {
  return (
    type === 'start' ||
    type === 'end' ||
    type === 'straight' ||
    type === 'curve' ||
    type === 'bridge'
  );
}

/**
 * Traces the live connected rail path starting from the 'start' station,
 * following matching neighbor ports cell-by-cell.
 * Every cell in `connectedCells` lights up with golden powered rails!
 */
export function traceTrackPath(grid: TrackCell[][]): TrackPathTrace {
  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;

  let startCell: TrackCell | null = null;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c].type === 'start') {
        startCell = grid[r][c];
        break;
      }
    }
    if (startCell) break;
  }

  if (!startCell) {
    return { connectedCells: [], isComplete: false, breakPoint: null };
  }

  const connectedCells: [number, number][] = [[startCell.row, startCell.col]];
  const visited = new Set<string>([`${startCell.row},${startCell.col}`]);

  let curRow = startCell.row;
  let curCol = startCell.col;
  let outDir = getTilePorts(startCell)[0];

  while (outDir) {
    const [dr, dc] = DIR_DELTAS[outDir];
    const nextRow = curRow + dr;
    const nextCol = curCol + dc;

    // Off the board edge
    if (nextRow < 0 || nextRow >= rows || nextCol < 0 || nextCol >= cols) {
      return {
        connectedCells,
        isComplete: false,
        breakPoint: { row: curRow, col: curCol },
      };
    }

    const nextCell = grid[nextRow][nextCol];
    const neededInPort = OPPOSITE_DIR[outDir];
    const nextPorts = getTilePorts(nextCell);

    // Neighbor doesn't have a matching incoming rail port
    if (!nextPorts.includes(neededInPort)) {
      return {
        connectedCells,
        isComplete: false,
        breakPoint: isTrackPiece(nextCell.type)
          ? { row: nextRow, col: nextCol }
          : { row: curRow, col: curCol },
      };
    }

    const key = `${nextRow},${nextCol}`;
    if (visited.has(key)) {
      return {
        connectedCells,
        isComplete: false,
        breakPoint: { row: nextRow, col: nextCol },
      };
    }

    visited.add(key);
    connectedCells.push([nextRow, nextCol]);

    if (nextCell.type === 'end') {
      return {
        connectedCells,
        isComplete: true,
        breakPoint: null,
      };
    }

    // Find the exiting port on the 2-port track tile
    const nextOut = nextPorts.find((p) => p !== neededInPort);
    if (!nextOut) {
      return {
        connectedCells,
        isComplete: false,
        breakPoint: { row: nextRow, col: nextCol },
      };
    }

    curRow = nextRow;
    curCol = nextCol;
    outDir = nextOut;
  }

  return {
    connectedCells,
    isComplete: false,
    breakPoint: { row: curRow, col: curCol },
  };
}

function dirBetween(fromRow: number, fromCol: number, toRow: number, toCol: number): Direction {
  if (toRow === fromRow - 1 && toCol === fromCol) return 'N';
  if (toRow === fromRow + 1 && toCol === fromCol) return 'S';
  if (toRow === fromRow && toCol === fromCol + 1) return 'E';
  if (toRow === fromRow && toCol === fromCol - 1) return 'W';
  throw new Error(`Non-adjacent cells (${fromRow},${fromCol}) -> (${toRow},${toCol})`);
}

function clicksBetweenRotations(
  type: TileType,
  currentRot: Rotation,
  targetRot: Rotation
): number {
  if (type === 'straight' || type === 'bridge') {
    return currentRot % 180 === targetRot % 180 ? 0 : 1;
  }
  return (((targetRot - currentRot + 360) % 360) / 90);
}

function pieceFriendlyName(type: TileType): string {
  switch (type) {
    case 'curve':
      return 'curved track';
    case 'bridge':
      return 'river bridge track';
    case 'straight':
    default:
      return 'straight track';
  }
}

function describePointedObstacle(
  grid: TrackCell[][],
  row: number,
  col: number,
  badDir: Direction
): string {
  const [dr, dc] = DIR_DELTAS[badDir];
  const nr = row + dr;
  const nc = col + dc;
  if (nr < 0 || nr >= grid.length || nc < 0 || nc >= grid[0].length) {
    return 'off the edge of the meadow';
  }
  const neighbor = grid[nr][nc];
  switch (neighbor.type) {
    case 'tree':
      return 'into the pine trees';
    case 'rock':
      return 'into the rocky boulders';
    case 'pond':
      return 'into the blue water';
    case 'empty':
      return 'into the grass';
    default:
      return 'the wrong way';
  }
}

/**
 * Exact DFS solver that finds valid rotations connecting 'start' to 'end'
 * for any solvable TrackCell[][] grid.
 */
export function solveTrackGrid(grid: TrackCell[][]): Rotation[][] | null {
  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;
  let startCell: TrackCell | null = null;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c].type === 'start') {
        startCell = grid[r][c];
        break;
      }
    }
  }
  if (!startCell) return null;

  const rotMatrix: Rotation[][] = grid.map((row) => row.map((cell) => cell.rotation));
  const visited = new Set<string>([`${startCell.row},${startCell.col}`]);
  const startDir = getTilePorts(startCell)[0];

  function dfs(r: number, c: number, outDir: Direction): boolean {
    const [dr, dc] = DIR_DELTAS[outDir];
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) return false;
    const key = `${nr},${nc}`;
    if (visited.has(key)) return false;

    const cell = grid[nr][nc];
    const neededIn = OPPOSITE_DIR[outDir];

    if (cell.type === 'end') {
      const endPorts = getTilePorts(cell);
      return endPorts.includes(neededIn);
    }

    if (cell.type !== 'straight' && cell.type !== 'curve' && cell.type !== 'bridge') {
      return false;
    }

    const candidates: Rotation[] = cell.fixed
      ? [cell.rotation]
      : cell.type === 'curve'
      ? [0, 90, 180, 270]
      : [0, 90];

    visited.add(key);
    for (const candidateRot of candidates) {
      const ports = getTilePorts({ type: cell.type, rotation: candidateRot, port: cell.port });
      if (!ports.includes(neededIn)) continue;
      const nextOut = ports.find((p) => p !== neededIn);
      if (!nextOut) continue;
      rotMatrix[nr][nc] = candidateRot;
      if (dfs(nr, nc, nextOut)) {
        return true;
      }
    }
    visited.delete(key);
    return false;
  }

  return dfs(startCell.row, startCell.col, startDir) ? rotMatrix : null;
}

/**
 * Exact Solver & "Why?" Hint Engine.
 * Finds the first tile along the path from Start whose current rotation
 * does not connect properly to the next tile toward the Finish Station,
 * highlights that exact (row, col), and generates a kid-friendly "Why?" explanation.
 */
export function getTrackHint(
  level: TrackLevel,
  currentRotations: Rotation[][]
): TrackHint | null {
  const liveGrid = applyRotations(level, currentRotations);
  const currentTrace = traceTrackPath(liveGrid);
  if (currentTrace.isComplete) return null;

  const path = level.solutionPath;

  for (let i = 1; i < path.length - 1; i++) {
    const [r, c] = path[i];
    const [prevR, prevC] = path[i - 1];
    const [nextR, nextC] = path[i + 1];
    const cell = liveGrid[r][c];

    if (!isTileRotatable(cell)) continue;

    const reqIn = dirBetween(r, c, prevR, prevC);
    const reqOut = dirBetween(r, c, nextR, nextC);
    const curPorts = getTilePorts(cell);

    const hasBothRequired = curPorts.includes(reqIn) && curPorts.includes(reqOut);
    if (!hasBothRequired) {
      const targetRot =
        cell.type === 'straight' || cell.type === 'bridge'
          ? (level.solutionRotations[r][c] % 180 === 0 ? 0 : 90)
          : level.solutionRotations[r][c];

      const clicksNeeded = clicksBetweenRotations(cell.type, cell.rotation, targetRot);
      const pieceName = pieceFriendlyName(cell.type);

      // Pick a misdirected port to explain clearly why the current rotation fails
      const wrongPort = curPorts.find((p) => p !== reqIn && p !== reqOut) ?? curPorts[0];
      const obstacleDesc = wrongPort
        ? describePointedObstacle(liveGrid, r, c, wrongPort)
        : 'away from the track';

      const nextCell = liveGrid[nextR][nextC];
      const destinationPhrase =
        nextCell.type === 'end'
          ? 'right into the Finish Depot'
          : nextCell.type === 'bridge'
          ? 'across the river bridge toward the Finish Station'
          : 'toward the Finish Station';

      const hintText = `Tap Row ${r + 1}, Column ${c + 1} (${pieceName}) ${
        clicksNeeded === 1 ? '1 time' : `${clicksNeeded} times`
      } to connect the rails!`;

      const whyText = `Look at Row ${r + 1}, Column ${
        c + 1
      }! That ${pieceName} points ${obstacleDesc} — rotate it so the rails connect ${
        DIR_NAMES[reqIn]
      } to ${DIR_NAMES[reqOut]} ${destinationPhrase}!`;

      return {
        row: r,
        col: c,
        currentRotation: cell.rotation,
        targetRotation: targetRot,
        clicksNeeded,
        pieceType: cell.type,
        hintText,
        whyText,
      };
    }
  }

  return null;
}

/* ============================================================================
 * 24 VERIFIED CURATED LEVELS (6 Junior, 6 Beginner, 6 Intermediate, 6 Advanced)
 * ============================================================================ */

interface DecoySeed {
  row: number;
  col: number;
  type: 'straight' | 'curve';
  startRotation: Rotation;
}

interface ScenerySeed {
  row: number;
  col: number;
  type: 'tree' | 'rock' | 'pond';
}

interface LevelSeed {
  id: number;
  title: string;
  difficulty: TrackDifficulty;
  size: 4 | 5 | 6 | 7 | 8 | 9;
  path: [number, number][];
  bridges?: [number, number][];
  fixedBridges?: [number, number][];
  decoys?: DecoySeed[];
  scenery?: ScenerySeed[];
  /** Optional explicit clockwise scramble offsets (in 90° steps: 1, 2, or 3) for rotatable path tiles. */
  scrambleSteps?: number[];
}

function solvedPieceForStep(
  prev: [number, number],
  curr: [number, number],
  next: [number, number],
  isBridge: boolean
): { type: 'straight' | 'curve' | 'bridge'; solutionRotation: Rotation } {
  const d1 = dirBetween(curr[0], curr[1], prev[0], prev[1]);
  const d2 = dirBetween(curr[0], curr[1], next[0], next[1]);
  const set = new Set<Direction>([d1, d2]);

  if (set.has('N') && set.has('S')) {
    return { type: isBridge ? 'bridge' : 'straight', solutionRotation: 0 };
  }
  if (set.has('E') && set.has('W')) {
    return { type: isBridge ? 'bridge' : 'straight', solutionRotation: 90 };
  }
  if (set.has('N') && set.has('E')) {
    return { type: 'curve', solutionRotation: 0 };
  }
  if (set.has('E') && set.has('S')) {
    return { type: 'curve', solutionRotation: 90 };
  }
  if (set.has('S') && set.has('W')) {
    return { type: 'curve', solutionRotation: 180 };
  }
  return { type: 'curve', solutionRotation: 270 };
}

function buildLevel(seed: LevelSeed): TrackLevel {
  const { size, path } = seed;
  const bridgeSet = new Set((seed.bridges ?? []).map(([r, c]) => `${r},${c}`));
  const fixedBridgeSet = new Set((seed.fixedBridges ?? []).map(([r, c]) => `${r},${c}`));

  // Initialize empty meadow grid
  const grid: TrackCell[][] = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => ({
      row: r,
      col: c,
      type: 'empty' as TileType,
      rotation: 0 as Rotation,
      fixed: true,
    }))
  );

  const solutionRotations: Rotation[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => 0 as Rotation)
  );
  const startRotations: Rotation[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => 0 as Rotation)
  );

  const occupied = new Set<string>();

  // 1. Place Start Station
  const [startR, startC] = path[0];
  const [secondR, secondC] = path[1];
  const startPort = dirBetween(startR, startC, secondR, secondC);
  const startRot = dirToRotation(startPort);
  grid[startR][startC] = {
    row: startR,
    col: startC,
    type: 'start',
    rotation: startRot,
    fixed: true,
    port: startPort,
  };
  solutionRotations[startR][startC] = startRot;
  startRotations[startR][startC] = startRot;
  occupied.add(`${startR},${startC}`);

  // 2. Place Finish Flag Depot
  const [endR, endC] = path[path.length - 1];
  const [prevEndR, prevEndC] = path[path.length - 2];
  const endPort = dirBetween(endR, endC, prevEndR, prevEndC);
  const endRot = dirToRotation(endPort);
  grid[endR][endC] = {
    row: endR,
    col: endC,
    type: 'end',
    rotation: endRot,
    fixed: true,
    port: endPort,
  };
  solutionRotations[endR][endC] = endRot;
  startRotations[endR][endC] = endRot;
  occupied.add(`${endR},${endC}`);

  // 3. Place Interior Solution Track Pieces
  let rotatablePathIdx = 0;
  let minMoves = 0;

  for (let i = 1; i < path.length - 1; i++) {
    const curr = path[i];
    const key = `${curr[0]},${curr[1]}`;
    if (occupied.has(key)) {
      throw new Error(`Level ${seed.id} has self-intersecting path at (${key})`);
    }
    occupied.add(key);

    const isBridge = bridgeSet.has(key);
    const isFixed = fixedBridgeSet.has(key);
    const { type, solutionRotation } = solvedPieceForStep(path[i - 1], curr, path[i + 1], isBridge);

    solutionRotations[curr[0]][curr[1]] = solutionRotation;

    let initialRot: Rotation = solutionRotation;
    if (!isFixed) {
      if (type === 'straight' || type === 'bridge') {
        // Flip straight piece 90° so 1 clockwise tap solves it
        initialRot = solutionRotation === 0 ? 90 : 0;
      } else {
        // Deterministic scramble for curves so initial board is never pre-solved
        const customStep = seed.scrambleSteps?.[rotatablePathIdx];
        // Note: if startRot + clicks = solRot (mod 360), then startRot = solRot - clicks
        const clicksToSolve = customStep ?? ((rotatablePathIdx % 3) + 1);
        initialRot = (((solutionRotation - clicksToSolve * 90) % 360 + 360) % 360) as Rotation;
      }
      minMoves += clicksBetweenRotations(type, initialRot, solutionRotation);
      rotatablePathIdx++;
    }

    startRotations[curr[0]][curr[1]] = initialRot;
    grid[curr[0]][curr[1]] = {
      row: curr[0],
      col: curr[1],
      type,
      rotation: initialRot,
      fixed: isFixed,
    };
  }

  // 4. Place Decoy Rotatable Track Tiles (Intermediate & Advanced)
  let decoyCount = 0;
  for (const d of seed.decoys ?? []) {
    const key = `${d.row},${d.col}`;
    if (occupied.has(key)) {
      throw new Error(`Level ${seed.id} decoy overlaps occupied cell (${key})`);
    }
    occupied.add(key);
    decoyCount++;
    grid[d.row][d.col] = {
      row: d.row,
      col: d.col,
      type: d.type,
      rotation: d.startRotation,
      fixed: false,
    };
    startRotations[d.row][d.col] = d.startRotation;
    solutionRotations[d.row][d.col] = d.startRotation;
  }

  // 5. Place Scenic Obstacles (Pine Trees, Boulders, Ponds/Rivers)
  for (const s of seed.scenery ?? []) {
    const key = `${s.row},${s.col}`;
    if (occupied.has(key)) {
      throw new Error(`Level ${seed.id} scenery overlaps occupied cell (${key})`);
    }
    occupied.add(key);
    grid[s.row][s.col] = {
      row: s.row,
      col: s.col,
      type: s.type,
      rotation: 0,
      fixed: true,
    };
  }

  // Count total rotatable pieces
  let rotatableCount = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isTileRotatable(grid[r][c])) rotatableCount++;
    }
  }

  return {
    id: seed.id,
    title: seed.title,
    difficulty: seed.difficulty,
    size,
    grid,
    startRotations,
    solutionRotations,
    solutionPath: path,
    rotatableCount,
    minMoves,
    decoyCount,
  };
}

const LEVEL_SEEDS: LevelSeed[] = [
  /* ==================== TIER 1: JUNIOR (Levels 1–6) ====================
   * 4×4 grids, 3–5 rotatable pieces, 0 decoy pieces.
   */
  {
    id: 1,
    title: 'Level 1: Sunny Meadow Run',
    difficulty: 'Junior',
    size: 4,
    path: [
      [1, 0],
      [1, 1],
      [1, 2],
      [2, 2],
      [2, 3],
    ],
    scrambleSteps: [1, 1, 1], // Each of the 3 pieces needs 1 clockwise tap!
    scenery: [
      { row: 0, col: 2, type: 'tree' },
      { row: 3, col: 1, type: 'rock' },
    ],
  },
  {
    id: 2,
    title: 'Level 2: Pinecone Corner',
    difficulty: 'Junior',
    size: 4,
    path: [
      [0, 1],
      [1, 1],
      [2, 1],
      [2, 2],
      [2, 3],
    ],
    scrambleSteps: [1, 2, 1],
    scenery: [
      { row: 0, col: 3, type: 'tree' },
      { row: 1, col: 3, type: 'rock' },
      { row: 3, col: 0, type: 'tree' },
    ],
  },
  {
    id: 3,
    title: 'Level 3: Daisy Hill Turn',
    difficulty: 'Junior',
    size: 4,
    path: [
      [0, 0],
      [0, 1],
      [1, 1],
      [2, 1],
      [2, 2],
      [3, 2],
    ],
    scenery: [
      { row: 0, col: 3, type: 'tree' },
      { row: 2, col: 0, type: 'rock' },
      { row: 3, col: 0, type: 'tree' },
    ],
  },
  {
    id: 4,
    title: 'Level 4: Bumblebee Bend',
    difficulty: 'Junior',
    size: 4,
    path: [
      [3, 0],
      [2, 0],
      [2, 1],
      [2, 2],
      [1, 2],
      [1, 3],
    ],
    scenery: [
      { row: 0, col: 0, type: 'tree' },
      { row: 0, col: 2, type: 'rock' },
      { row: 3, col: 3, type: 'tree' },
    ],
  },
  {
    id: 5,
    title: 'Level 5: Acorn Station Loop',
    difficulty: 'Junior',
    size: 4,
    path: [
      [0, 0],
      [1, 0],
      [2, 0],
      [2, 1],
      [2, 2],
      [1, 2],
      [1, 3],
    ],
    scenery: [
      { row: 0, col: 2, type: 'tree' },
      { row: 3, col: 1, type: 'rock' },
      { row: 3, col: 3, type: 'tree' },
    ],
  },
  {
    id: 6,
    title: 'Level 6: Berry Patch Express',
    difficulty: 'Junior',
    size: 4,
    path: [
      [0, 3],
      [0, 2],
      [1, 2],
      [1, 1],
      [2, 1],
      [2, 2],
      [3, 2],
    ],
    scenery: [
      { row: 0, col: 0, type: 'tree' },
      { row: 2, col: 0, type: 'rock' },
      { row: 2, col: 3, type: 'tree' },
      { row: 3, col: 0, type: 'tree' },
    ],
  },

  /* ==================== TIER 2: BEGINNER (Levels 7–12) ====================
   * 4×4 & 5×5 grids, 5–7 rotatable pieces, trees & ponds, 0 decoys.
   */
  {
    id: 7,
    title: 'Level 7: Duck Pond Detour',
    difficulty: 'Beginner',
    size: 4,
    path: [
      [1, 0],
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 2],
      [2, 2],
      [2, 3],
    ],
    scenery: [
      { row: 1, col: 1, type: 'pond' },
      { row: 2, col: 1, type: 'pond' },
      { row: 3, col: 0, type: 'tree' },
      { row: 0, col: 3, type: 'tree' },
      { row: 3, col: 3, type: 'rock' },
    ],
  },
  {
    id: 8,
    title: 'Level 8: Lilypad Lagoon',
    difficulty: 'Beginner',
    size: 4,
    path: [
      [3, 0],
      [3, 1],
      [2, 1],
      [2, 0],
      [1, 0],
      [1, 1],
      [1, 2],
      [0, 2],
    ],
    scenery: [
      { row: 2, col: 2, type: 'pond' },
      { row: 2, col: 3, type: 'pond' },
      { row: 0, col: 0, type: 'tree' },
      { row: 0, col: 3, type: 'tree' },
      { row: 3, col: 3, type: 'rock' },
    ],
  },
  {
    id: 9,
    title: 'Level 9: Whispering Pines',
    difficulty: 'Beginner',
    size: 4,
    path: [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 2],
      [1, 1],
      [2, 1],
      [2, 2],
      [3, 2],
    ],
    scenery: [
      { row: 1, col: 0, type: 'pond' },
      { row: 2, col: 0, type: 'tree' },
      { row: 0, col: 3, type: 'tree' },
      { row: 1, col: 3, type: 'pond' },
      { row: 3, col: 0, type: 'rock' },
      { row: 3, col: 3, type: 'tree' },
    ],
  },
  {
    id: 10,
    title: 'Level 10: Mirror Lake Express',
    difficulty: 'Beginner',
    size: 5,
    path: [
      [2, 0],
      [1, 0],
      [1, 1],
      [1, 2],
      [1, 3],
      [2, 3],
      [3, 3],
      [3, 4],
    ],
    scenery: [
      { row: 2, col: 1, type: 'pond' },
      { row: 2, col: 2, type: 'pond' },
      { row: 3, col: 1, type: 'pond' },
      { row: 0, col: 2, type: 'tree' },
      { row: 0, col: 4, type: 'tree' },
      { row: 4, col: 0, type: 'tree' },
      { row: 4, col: 2, type: 'rock' },
    ],
  },
  {
    id: 11,
    title: 'Level 11: Frog Hollow Curve',
    difficulty: 'Beginner',
    size: 5,
    path: [
      [0, 1],
      [1, 1],
      [1, 0],
      [2, 0],
      [2, 1],
      [2, 2],
      [3, 2],
      [4, 2],
      [4, 3],
    ],
    scenery: [
      { row: 1, col: 2, type: 'pond' },
      { row: 1, col: 3, type: 'pond' },
      { row: 3, col: 0, type: 'tree' },
      { row: 3, col: 1, type: 'pond' },
      { row: 0, col: 4, type: 'tree' },
      { row: 2, col: 4, type: 'rock' },
      { row: 4, col: 0, type: 'tree' },
    ],
  },
  {
    id: 12,
    title: 'Level 12: Twin Ponds Valley',
    difficulty: 'Beginner',
    size: 5,
    path: [
      [4, 0],
      [3, 0],
      [3, 1],
      [2, 1],
      [1, 1],
      [1, 2],
      [1, 3],
      [2, 3],
      [2, 4],
    ],
    scenery: [
      { row: 2, col: 0, type: 'pond' },
      { row: 2, col: 2, type: 'pond' },
      { row: 3, col: 2, type: 'pond' },
      { row: 0, col: 0, type: 'tree' },
      { row: 0, col: 3, type: 'tree' },
      { row: 4, col: 2, type: 'rock' },
      { row: 4, col: 4, type: 'tree' },
    ],
  },

  /* ==================== TIER 3: INTERMEDIATE (Levels 13–18) ====================
   * 5×5 grids, 7–10 rotatable pieces, river bridges + decoy track tiles.
   */
  {
    id: 13,
    title: 'Level 13: Blue River Bridge',
    difficulty: 'Intermediate',
    size: 5,
    path: [
      [1, 0],
      [1, 1],
      [2, 1],
      [2, 2],
      [2, 3],
      [1, 3],
      [1, 4],
      [2, 4],
      [3, 4],
    ],
    bridges: [[2, 2]],
    decoys: [
      { row: 3, col: 1, type: 'curve', startRotation: 90 },
      { row: 0, col: 3, type: 'straight', startRotation: 0 },
    ],
    scenery: [
      { row: 0, col: 2, type: 'pond' },
      { row: 1, col: 2, type: 'pond' },
      { row: 3, col: 2, type: 'pond' },
      { row: 4, col: 2, type: 'pond' },
      { row: 0, col: 0, type: 'tree' },
      { row: 4, col: 0, type: 'rock' },
      { row: 4, col: 4, type: 'tree' },
    ],
  },
  {
    id: 14,
    title: 'Level 14: Creekside Crossing',
    difficulty: 'Intermediate',
    size: 5,
    path: [
      [0, 0],
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [3, 2],
      [3, 3],
      [4, 3],
      [4, 4],
    ],
    bridges: [[2, 1]],
    decoys: [
      { row: 0, col: 3, type: 'straight', startRotation: 90 },
      { row: 1, col: 3, type: 'curve', startRotation: 180 },
    ],
    scenery: [
      { row: 2, col: 0, type: 'pond' },
      { row: 2, col: 2, type: 'pond' },
      { row: 2, col: 3, type: 'pond' },
      { row: 2, col: 4, type: 'pond' },
      { row: 1, col: 0, type: 'tree' },
      { row: 4, col: 0, type: 'tree' },
      { row: 1, col: 4, type: 'rock' },
    ],
  },
  {
    id: 15,
    title: 'Level 15: Twin Bridges Run',
    difficulty: 'Intermediate',
    size: 5,
    path: [
      [1, 0],
      [1, 1],
      [1, 2],
      [0, 2],
      [0, 3],
      [1, 3],
      [2, 3],
      [3, 3],
      [3, 2],
    ],
    bridges: [
      [1, 1],
      [2, 3],
    ],
    decoys: [
      { row: 3, col: 0, type: 'straight', startRotation: 90 },
      { row: 4, col: 3, type: 'curve', startRotation: 0 },
    ],
    scenery: [
      { row: 0, col: 1, type: 'pond' },
      { row: 2, col: 1, type: 'pond' },
      { row: 2, col: 2, type: 'pond' },
      { row: 2, col: 4, type: 'pond' },
      { row: 0, col: 0, type: 'tree' },
      { row: 0, col: 4, type: 'rock' },
      { row: 4, col: 1, type: 'tree' },
      { row: 4, col: 4, type: 'tree' },
    ],
  },
  {
    id: 16,
    title: 'Level 16: Otter Rapids',
    difficulty: 'Intermediate',
    size: 5,
    path: [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 2],
      [2, 2],
      [2, 3],
      [2, 4],
      [3, 4],
      [4, 4],
    ],
    bridges: [
      [1, 2],
      [2, 3],
    ],
    decoys: [
      { row: 2, col: 1, type: 'curve', startRotation: 270 },
      { row: 3, col: 2, type: 'straight', startRotation: 0 },
    ],
    scenery: [
      { row: 1, col: 0, type: 'pond' },
      { row: 1, col: 1, type: 'pond' },
      { row: 1, col: 3, type: 'pond' },
      { row: 3, col: 3, type: 'pond' },
      { row: 4, col: 3, type: 'pond' },
      { row: 2, col: 0, type: 'tree' },
      { row: 4, col: 0, type: 'rock' },
      { row: 0, col: 4, type: 'tree' },
    ],
  },
  {
    id: 17,
    title: 'Level 17: Timber Trestle',
    difficulty: 'Intermediate',
    size: 5,
    path: [
      [4, 0],
      [3, 0],
      [2, 0],
      [2, 1],
      [2, 2],
      [1, 2],
      [1, 3],
      [1, 4],
      [2, 4],
      [3, 4],
    ],
    bridges: [
      [2, 1],
      [1, 3],
    ],
    decoys: [
      { row: 3, col: 2, type: 'curve', startRotation: 90 },
      { row: 4, col: 2, type: 'straight', startRotation: 90 },
    ],
    scenery: [
      { row: 0, col: 1, type: 'pond' },
      { row: 1, col: 1, type: 'pond' },
      { row: 3, col: 1, type: 'pond' },
      { row: 4, col: 1, type: 'pond' },
      { row: 0, col: 3, type: 'pond' },
      { row: 2, col: 3, type: 'pond' },
      { row: 3, col: 3, type: 'pond' },
      { row: 0, col: 0, type: 'tree' },
      { row: 0, col: 4, type: 'rock' },
      { row: 4, col: 4, type: 'tree' },
    ],
  },
  {
    id: 18,
    title: 'Level 18: Beaver Dam Junction',
    difficulty: 'Intermediate',
    size: 5,
    path: [
      [0, 4],
      [1, 4],
      [1, 3],
      [1, 2],
      [1, 1],
      [2, 1],
      [3, 1],
      [3, 2],
      [3, 3],
      [4, 3],
    ],
    bridges: [
      [1, 2],
      [3, 2],
    ],
    decoys: [
      { row: 2, col: 4, type: 'curve', startRotation: 180 },
      { row: 4, col: 0, type: 'straight', startRotation: 0 },
    ],
    scenery: [
      { row: 0, col: 2, type: 'pond' },
      { row: 2, col: 2, type: 'pond' },
      { row: 4, col: 2, type: 'pond' },
      { row: 0, col: 0, type: 'tree' },
      { row: 2, col: 0, type: 'rock' },
      { row: 4, col: 1, type: 'tree' },
      { row: 4, col: 4, type: 'rock' },
    ],
  },

  /* ==================== TIER 4: ADVANCED (Levels 19–24) ====================
   * 6×6 grids, 10–14 rotatable pieces, winding mountain & river routes!
   */
  {
    id: 19,
    title: 'Level 19: Rocky Mountain Pass',
    difficulty: 'Advanced',
    size: 6,
    path: [
      [0, 0],
      [1, 0],
      [1, 1],
      [1, 2],
      [1, 3],
      [2, 3],
      [3, 3],
      [3, 2],
      [3, 1],
      [4, 1],
      [4, 2],
      [4, 3],
    ],
    bridges: [
      [1, 2],
      [3, 2],
      [4, 2],
    ],
    decoys: [{ row: 1, col: 4, type: 'curve', startRotation: 90 }],
    scenery: [
      { row: 0, col: 2, type: 'pond' },
      { row: 2, col: 2, type: 'pond' },
      { row: 5, col: 2, type: 'pond' },
      { row: 0, col: 4, type: 'rock' },
      { row: 2, col: 0, type: 'rock' },
      { row: 2, col: 4, type: 'tree' },
      { row: 3, col: 5, type: 'rock' },
      { row: 5, col: 0, type: 'tree' },
      { row: 5, col: 4, type: 'rock' },
      { row: 5, col: 5, type: 'tree' },
    ],
  },
  {
    id: 20,
    title: 'Level 20: Granite Gorge Express',
    difficulty: 'Advanced',
    size: 6,
    path: [
      [5, 0],
      [4, 0],
      [3, 0],
      [3, 1],
      [2, 1],
      [1, 1],
      [1, 2],
      [1, 3],
      [2, 3],
      [3, 3],
      [3, 4],
      [4, 4],
    ],
    bridges: [
      [2, 1],
      [2, 3],
    ],
    decoys: [
      { row: 0, col: 2, type: 'straight', startRotation: 90 },
      { row: 4, col: 2, type: 'curve', startRotation: 0 },
    ],
    scenery: [
      { row: 2, col: 0, type: 'pond' },
      { row: 2, col: 2, type: 'pond' },
      { row: 2, col: 4, type: 'pond' },
      { row: 2, col: 5, type: 'pond' },
      { row: 0, col: 0, type: 'rock' },
      { row: 0, col: 4, type: 'tree' },
      { row: 1, col: 5, type: 'rock' },
      { row: 4, col: 1, type: 'rock' },
      { row: 5, col: 2, type: 'tree' },
      { row: 5, col: 5, type: 'rock' },
    ],
  },
  {
    id: 21,
    title: 'Level 21: Eagle Peak Switchback',
    difficulty: 'Advanced',
    size: 6,
    path: [
      [0, 5],
      [0, 4],
      [1, 4],
      [1, 3],
      [1, 2],
      [2, 2],
      [2, 1],
      [3, 1],
      [4, 1],
      [4, 2],
      [4, 3],
      [4, 4],
      [5, 4],
    ],
    bridges: [
      [1, 3],
      [4, 3],
    ],
    decoys: [{ row: 3, col: 4, type: 'straight', startRotation: 0 }],
    scenery: [
      { row: 0, col: 3, type: 'pond' },
      { row: 2, col: 3, type: 'pond' },
      { row: 3, col: 3, type: 'pond' },
      { row: 5, col: 3, type: 'pond' },
      { row: 0, col: 0, type: 'rock' },
      { row: 0, col: 1, type: 'tree' },
      { row: 1, col: 0, type: 'rock' },
      { row: 3, col: 0, type: 'tree' },
      { row: 2, col: 5, type: 'rock' },
      { row: 5, col: 0, type: 'rock' },
      { row: 5, col: 1, type: 'tree' },
    ],
  },
  {
    id: 22,
    title: 'Level 22: Whispering Falls Viaduct',
    difficulty: 'Advanced',
    size: 6,
    path: [
      [0, 1],
      [1, 1],
      [1, 0],
      [2, 0],
      [3, 0],
      [3, 1],
      [3, 2],
      [2, 2],
      [2, 3],
      [2, 4],
      [2, 5],
      [3, 5],
      [3, 4],
    ],
    bridges: [
      [3, 1],
      [2, 4],
    ],
    decoys: [
      { row: 0, col: 2, type: 'curve', startRotation: 90 },
      { row: 4, col: 3, type: 'straight', startRotation: 90 },
    ],
    scenery: [
      { row: 2, col: 1, type: 'pond' },
      { row: 4, col: 1, type: 'pond' },
      { row: 5, col: 1, type: 'pond' },
      { row: 0, col: 4, type: 'pond' },
      { row: 1, col: 4, type: 'pond' },
      { row: 0, col: 0, type: 'tree' },
      { row: 4, col: 0, type: 'rock' },
      { row: 5, col: 0, type: 'tree' },
      { row: 0, col: 5, type: 'rock' },
      { row: 5, col: 3, type: 'tree' },
      { row: 5, col: 5, type: 'rock' },
    ],
  },
  {
    id: 23,
    title: 'Level 23: Thunder Canyon Loop',
    difficulty: 'Advanced',
    size: 6,
    path: [
      [2, 0],
      [1, 0],
      [1, 1],
      [1, 2],
      [0, 2],
      [0, 3],
      [0, 4],
      [1, 4],
      [2, 4],
      [2, 3],
      [2, 2],
      [3, 2],
      [4, 2],
      [4, 3],
    ],
    bridges: [
      [0, 3],
      [2, 3],
    ],
    decoys: [{ row: 4, col: 0, type: 'curve', startRotation: 180 }],
    scenery: [
      { row: 1, col: 3, type: 'pond' },
      { row: 3, col: 3, type: 'pond' },
      { row: 0, col: 0, type: 'rock' },
      { row: 3, col: 0, type: 'tree' },
      { row: 5, col: 1, type: 'rock' },
      { row: 0, col: 5, type: 'tree' },
      { row: 3, col: 5, type: 'rock' },
      { row: 5, col: 4, type: 'tree' },
      { row: 5, col: 5, type: 'rock' },
    ],
  },
  {
    id: 24,
    title: 'Level 24: Grand Summit Express',
    difficulty: 'Advanced',
    size: 6,
    path: [
      [5, 1],
      [5, 0],
      [4, 0],
      [3, 0],
      [3, 1],
      [2, 1],
      [1, 1],
      [1, 2],
      [1, 3],
      [0, 3],
      [0, 4],
      [1, 4],
      [2, 4],
      [3, 4],
    ],
    bridges: [
      [2, 1],
      [2, 4],
    ],
    decoys: [
      { row: 4, col: 2, type: 'straight', startRotation: 90 },
      { row: 4, col: 4, type: 'curve', startRotation: 90 },
    ],
    scenery: [
      { row: 2, col: 0, type: 'pond' },
      { row: 2, col: 2, type: 'pond' },
      { row: 2, col: 3, type: 'pond' },
      { row: 2, col: 5, type: 'pond' },
      { row: 0, col: 0, type: 'rock' },
      { row: 0, col: 1, type: 'tree' },
      { row: 1, col: 5, type: 'rock' },
      { row: 3, col: 5, type: 'tree' },
      { row: 5, col: 3, type: 'rock' },
      { row: 5, col: 5, type: 'tree' },
    ],
  },
  // =========================================================================
  // MASTER TIER (Levels 25–36): 6×6 & 7×7 Grand Rail Networks
  // =========================================================================
  {
    id: 25,
    title: 'Level 25: Copper Ridge Loop',
    difficulty: 'Master',
    size: 6,
    path: [
      [0, 0], [0, 1], [1, 1], [1, 2], [0, 2], [0, 3], [0, 4], [1, 4],
      [2, 4], [2, 3], [2, 2], [3, 2], [4, 2], [4, 3], [4, 4], [5, 4], [5, 5],
    ],
    bridges: [[2, 4], [3, 2]],
    decoys: [
      { row: 1, col: 0, type: 'curve', startRotation: 0 },
      { row: 3, col: 4, type: 'straight', startRotation: 90 },
      { row: 5, col: 2, type: 'curve', startRotation: 180 },
    ],
    scenery: [
      { row: 3, col: 0, type: 'pond' }, { row: 3, col: 1, type: 'pond' },
      { row: 3, col: 3, type: 'pond' }, { row: 3, col: 5, type: 'pond' },
      { row: 0, col: 5, type: 'rock' }, { row: 5, col: 0, type: 'tree' },
    ],
  },
  {
    id: 26,
    title: 'Level 26: Silver River Zigzag',
    difficulty: 'Master',
    size: 6,
    path: [
      [5, 0], [4, 0], [3, 0], [3, 1], [2, 1], [1, 1], [1, 0], [0, 0],
      [0, 1], [0, 2], [1, 2], [2, 2], [2, 3], [2, 4], [3, 4], [4, 4], [4, 5], [5, 5],
    ],
    bridges: [[3, 0], [2, 2], [3, 4]],
    decoys: [
      { row: 4, col: 2, type: 'straight', startRotation: 0 },
      { row: 0, col: 4, type: 'curve', startRotation: 90 },
      { row: 5, col: 3, type: 'curve', startRotation: 270 },
    ],
    scenery: [
      { row: 3, col: 2, type: 'pond' }, { row: 3, col: 3, type: 'pond' },
      { row: 3, col: 5, type: 'pond' }, { row: 0, col: 5, type: 'rock' },
      { row: 1, col: 4, type: 'tree' }, { row: 5, col: 1, type: 'rock' },
    ],
  },
  {
    id: 27,
    title: 'Level 27: Alpine Switchback',
    difficulty: 'Master',
    size: 6,
    path: [
      [0, 5], [0, 4], [0, 3], [1, 3], [1, 2], [1, 1], [2, 1], [3, 1],
      [3, 2], [3, 3], [3, 4], [2, 4], [2, 5], [3, 5], [4, 5], [4, 4], [4, 3], [5, 3], [5, 2],
    ],
    bridges: [[2, 1], [2, 4]],
    decoys: [
      { row: 0, col: 1, type: 'curve', startRotation: 90 },
      { row: 4, col: 1, type: 'straight', startRotation: 0 },
      { row: 5, col: 5, type: 'curve', startRotation: 180 },
    ],
    scenery: [
      { row: 2, col: 0, type: 'pond' }, { row: 2, col: 2, type: 'pond' },
      { row: 2, col: 3, type: 'pond' }, { row: 0, col: 0, type: 'rock' },
      { row: 5, col: 0, type: 'tree' }, { row: 5, col: 4, type: 'rock' },
    ],
  },
  {
    id: 28,
    title: 'Level 28: Emerald Valley Express',
    difficulty: 'Master',
    size: 6,
    path: [
      [2, 0], [1, 0], [0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [3, 2],
      [3, 1], [4, 1], [5, 1], [5, 2], [5, 3], [4, 3], [3, 3], [2, 3],
      [1, 3], [1, 4], [1, 5], [2, 5], [3, 5],
    ],
    bridges: [[2, 2], [2, 3], [2, 5]],
    decoys: [
      { row: 4, col: 4, type: 'curve', startRotation: 0 },
      { row: 0, col: 4, type: 'straight', startRotation: 90 },
      { row: 5, col: 5, type: 'curve', startRotation: 270 },
    ],
    scenery: [
      { row: 2, col: 1, type: 'pond' }, { row: 2, col: 4, type: 'pond' },
      { row: 0, col: 5, type: 'tree' }, { row: 4, col: 0, type: 'rock' },
      { row: 5, col: 0, type: 'tree' }, { row: 4, col: 5, type: 'rock' },
    ],
  },
  {
    id: 29,
    title: 'Level 29: Cedar Canyon Viaduct',
    difficulty: 'Master',
    size: 7,
    path: [
      [0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [3, 1], [4, 1],
      [4, 2], [4, 3], [3, 3], [2, 3], [2, 4], [2, 5], [3, 5], [4, 5],
      [5, 5], [5, 4], [6, 4], [6, 5], [6, 6],
    ],
    bridges: [[3, 1], [3, 3], [3, 5]],
    decoys: [
      { row: 1, col: 4, type: 'straight', startRotation: 0 },
      { row: 5, col: 2, type: 'curve', startRotation: 90 },
      { row: 0, col: 5, type: 'curve', startRotation: 180 },
    ],
    scenery: [
      { row: 3, col: 0, type: 'pond' }, { row: 3, col: 2, type: 'pond' },
      { row: 3, col: 4, type: 'pond' }, { row: 3, col: 6, type: 'pond' },
      { row: 0, col: 6, type: 'rock' }, { row: 6, col: 0, type: 'tree' },
      { row: 6, col: 1, type: 'rock' },
    ],
  },
  {
    id: 30,
    title: 'Level 30: Twin Rivers Trestle',
    difficulty: 'Master',
    size: 7,
    path: [
      [6, 0], [6, 1], [5, 1], [4, 1], [3, 1], [3, 2], [3, 3], [2, 3],
      [1, 3], [0, 3], [0, 4], [0, 5], [1, 5], [2, 5], [3, 5], [4, 5],
      [4, 4], [5, 4], [6, 4], [6, 5], [6, 6],
    ],
    bridges: [[4, 1], [1, 3], [1, 5], [4, 5]],
    decoys: [
      { row: 2, col: 1, type: 'curve', startRotation: 0 },
      { row: 5, col: 2, type: 'straight', startRotation: 90 },
      { row: 2, col: 6, type: 'curve', startRotation: 270 },
    ],
    scenery: [
      { row: 1, col: 0, type: 'pond' }, { row: 1, col: 2, type: 'pond' },
      { row: 1, col: 4, type: 'pond' }, { row: 4, col: 0, type: 'pond' },
      { row: 4, col: 2, type: 'pond' }, { row: 4, col: 6, type: 'pond' },
      { row: 0, col: 0, type: 'rock' }, { row: 0, col: 6, type: 'tree' },
    ],
  },
  {
    id: 31,
    title: 'Level 31: Glacier Pass Winding',
    difficulty: 'Master',
    size: 7,
    path: [
      [0, 6], [0, 5], [1, 5], [1, 4], [1, 3], [0, 3], [0, 2], [0, 1],
      [1, 1], [2, 1], [3, 1], [3, 2], [3, 3], [4, 3], [5, 3], [5, 2],
      [5, 1], [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
    ],
    bridges: [[2, 1], [4, 3]],
    decoys: [
      { row: 2, col: 4, type: 'straight', startRotation: 0 },
      { row: 4, col: 5, type: 'curve', startRotation: 90 },
      { row: 5, col: 6, type: 'curve', startRotation: 180 },
    ],
    scenery: [
      { row: 2, col: 0, type: 'pond' }, { row: 2, col: 2, type: 'pond' },
      { row: 4, col: 0, type: 'rock' }, { row: 4, col: 1, type: 'tree' },
      { row: 4, col: 4, type: 'pond' }, { row: 2, col: 6, type: 'rock' },
      { row: 0, col: 0, type: 'tree' },
    ],
  },
  {
    id: 32,
    title: 'Level 32: Sunset Gorge Railway',
    difficulty: 'Master',
    size: 7,
    path: [
      [3, 0], [2, 0], [1, 0], [1, 1], [1, 2], [2, 2], [3, 2], [4, 2],
      [5, 2], [5, 3], [5, 4], [4, 4], [3, 4], [2, 4], [1, 4], [1, 5],
      [1, 6], [2, 6], [3, 6], [4, 6], [5, 6], [6, 6],
    ],
    bridges: [[3, 2], [3, 4], [3, 6]],
    decoys: [
      { row: 0, col: 3, type: 'straight', startRotation: 90 },
      { row: 6, col: 1, type: 'curve', startRotation: 0 },
      { row: 6, col: 4, type: 'curve', startRotation: 180 },
      { row: 4, col: 0, type: 'straight', startRotation: 0 },
    ],
    scenery: [
      { row: 3, col: 1, type: 'pond' }, { row: 3, col: 3, type: 'pond' },
      { row: 3, col: 5, type: 'pond' }, { row: 0, col: 0, type: 'rock' },
      { row: 0, col: 6, type: 'tree' }, { row: 6, col: 0, type: 'rock' },
    ],
  },
  {
    id: 33,
    title: 'Level 33: Redwood Spiral',
    difficulty: 'Master',
    size: 7,
    path: [
      [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 5], [2, 5],
      [3, 5], [4, 5], [5, 5], [5, 4], [5, 3], [5, 2], [5, 1], [4, 1],
      [3, 1], [2, 1], [2, 2], [2, 3], [3, 3],
    ],
    bridges: [[3, 5], [3, 1]],
    decoys: [
      { row: 6, col: 2, type: 'straight', startRotation: 90 },
      { row: 6, col: 5, type: 'curve', startRotation: 0 },
      { row: 1, col: 2, type: 'curve', startRotation: 180 },
      { row: 4, col: 3, type: 'straight', startRotation: 0 },
    ],
    scenery: [
      { row: 3, col: 0, type: 'pond' }, { row: 3, col: 2, type: 'pond' },
      { row: 3, col: 4, type: 'pond' }, { row: 3, col: 6, type: 'pond' },
      { row: 0, col: 6, type: 'tree' }, { row: 6, col: 0, type: 'rock' },
      { row: 6, col: 6, type: 'tree' },
    ],
  },
  {
    id: 34,
    title: 'Level 34: Thunder Falls Express',
    difficulty: 'Master',
    size: 7,
    path: [
      [6, 3], [6, 2], [6, 1], [5, 1], [4, 1], [4, 2], [4, 3], [3, 3],
      [2, 3], [2, 2], [2, 1], [1, 1], [0, 1], [0, 2], [0, 3], [0, 4],
      [0, 5], [1, 5], [2, 5], [3, 5], [4, 5], [5, 5], [5, 6],
    ],
    bridges: [[5, 1], [3, 3], [3, 5]],
    decoys: [
      { row: 5, col: 3, type: 'curve', startRotation: 90 },
      { row: 1, col: 3, type: 'straight', startRotation: 0 },
      { row: 6, col: 5, type: 'curve', startRotation: 270 },
      { row: 2, col: 6, type: 'straight', startRotation: 90 },
    ],
    scenery: [
      { row: 3, col: 0, type: 'pond' }, { row: 3, col: 1, type: 'pond' },
      { row: 3, col: 2, type: 'pond' }, { row: 3, col: 4, type: 'pond' },
      { row: 3, col: 6, type: 'pond' }, { row: 0, col: 0, type: 'rock' },
      { row: 6, col: 0, type: 'tree' }, { row: 0, col: 6, type: 'rock' },
    ],
  },
  {
    id: 35,
    title: 'Level 35: Starlight Viaduct',
    difficulty: 'Master',
    size: 7,
    path: [
      [0, 1], [1, 1], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [2, 2],
      [1, 2], [1, 3], [1, 4], [2, 4], [3, 4], [4, 4], [5, 4], [5, 3],
      [5, 2], [6, 2], [6, 3], [6, 4], [6, 5], [5, 5], [4, 5], [4, 6], [3, 6],
    ],
    bridges: [[2, 0], [2, 2], [2, 4], [5, 5]],
    decoys: [
      { row: 0, col: 4, type: 'curve', startRotation: 0 },
      { row: 4, col: 1, type: 'straight', startRotation: 90 },
      { row: 1, col: 6, type: 'curve', startRotation: 180 },
      { row: 6, col: 0, type: 'curve', startRotation: 90 },
    ],
    scenery: [
      { row: 2, col: 1, type: 'pond' }, { row: 2, col: 3, type: 'pond' },
      { row: 2, col: 5, type: 'pond' }, { row: 0, col: 0, type: 'rock' },
      { row: 0, col: 6, type: 'tree' }, { row: 6, col: 6, type: 'rock' },
    ],
  },
  {
    id: 36,
    title: 'Level 36: Grand Transcontinental',
    difficulty: 'Master',
    size: 7,
    path: [
      [6, 0], [5, 0], [4, 0], [4, 1], [3, 1], [2, 1], [1, 1], [0, 1],
      [0, 2], [0, 3], [1, 3], [2, 3], [2, 2], [3, 2], [4, 2], [5, 2],
      [5, 3], [5, 4], [4, 4], [3, 4], [2, 4], [1, 4], [1, 5], [1, 6],
      [2, 6], [3, 6], [4, 6], [5, 6], [6, 6],
    ],
    bridges: [[3, 1], [3, 2], [3, 4], [3, 6]],
    decoys: [
      { row: 6, col: 2, type: 'straight', startRotation: 90 },
      { row: 0, col: 5, type: 'curve', startRotation: 90 },
      { row: 6, col: 4, type: 'curve', startRotation: 180 },
      { row: 4, col: 5, type: 'straight', startRotation: 0 },
    ],
    scenery: [
      { row: 3, col: 0, type: 'pond' }, { row: 3, col: 3, type: 'pond' },
      { row: 3, col: 5, type: 'pond' }, { row: 0, col: 0, type: 'rock' },
      { row: 0, col: 6, type: 'tree' }, { row: 6, col: 1, type: 'rock' },
    ],
  },
];

interface HardTrackSpec {
  id: number;
  title: string;
  difficulty: 'Grandmaster' | 'Legend' | 'Titan' | 'Cosmic' | 'Immortal';
  size: 7 | 8 | 9;
  seed: number;
  targetLen: number;
  decoyCount: number;
}

const HARD_TRACK_SPECS: HardTrackSpec[] = [
  // Grandmaster (Levels 37-46, 7x7)
  { id: 37, title: 'Level 37: Iron Ridge Switchback', difficulty: 'Grandmaster', size: 7, seed: 3701, targetLen: 22, decoyCount: 4 },
  { id: 38, title: 'Level 38: Stormy Creek Trestle', difficulty: 'Grandmaster', size: 7, seed: 3809, targetLen: 23, decoyCount: 4 },
  { id: 39, title: 'Level 39: Sapphire Gorge Loop', difficulty: 'Grandmaster', size: 7, seed: 3917, targetLen: 24, decoyCount: 5 },
  { id: 40, title: 'Level 40: Wolf Canyon Express', difficulty: 'Grandmaster', size: 7, seed: 4025, targetLen: 24, decoyCount: 5 },
  { id: 41, title: 'Level 41: Golden Spike Summit', difficulty: 'Grandmaster', size: 7, seed: 4133, targetLen: 25, decoyCount: 5 },
  { id: 42, title: 'Level 42: Crimson Valley Viaduct', difficulty: 'Grandmaster', size: 7, seed: 4241, targetLen: 25, decoyCount: 5 },
  { id: 43, title: 'Level 43: Glacier Creek Run', difficulty: 'Grandmaster', size: 7, seed: 4349, targetLen: 26, decoyCount: 5 },
  { id: 44, title: 'Level 44: Falcon Peak Railway', difficulty: 'Grandmaster', size: 7, seed: 4457, targetLen: 26, decoyCount: 6 },
  { id: 45, title: 'Level 45: Obsidian Pass Crossing', difficulty: 'Grandmaster', size: 7, seed: 4565, targetLen: 27, decoyCount: 6 },
  { id: 46, title: 'Level 46: Grandmaster Depot', difficulty: 'Grandmaster', size: 7, seed: 4673, targetLen: 28, decoyCount: 6 },

  // Legend (Levels 47-56, 8x8)
  { id: 47, title: 'Level 47: Emerald Empire Rail', difficulty: 'Legend', size: 8, seed: 4703, targetLen: 28, decoyCount: 5 },
  { id: 48, title: 'Level 48: Titan Gorge Bridges', difficulty: 'Legend', size: 8, seed: 4811, targetLen: 30, decoyCount: 5 },
  { id: 49, title: 'Level 49: Aurora Valley Line', difficulty: 'Legend', size: 8, seed: 4919, targetLen: 31, decoyCount: 6 },
  { id: 50, title: 'Level 50: Dragon Spine Express', difficulty: 'Legend', size: 8, seed: 5027, targetLen: 32, decoyCount: 6 },
  { id: 51, title: 'Level 51: Meteor Crater Loop', difficulty: 'Legend', size: 8, seed: 5135, targetLen: 32, decoyCount: 6 },
  { id: 52, title: 'Level 52: Cobalt River Network', difficulty: 'Legend', size: 8, seed: 5243, targetLen: 33, decoyCount: 6 },
  { id: 53, title: 'Level 53: Summit of Giants', difficulty: 'Legend', size: 8, seed: 5351, targetLen: 34, decoyCount: 7 },
  { id: 54, title: 'Level 54: Polar Star Viaduct', difficulty: 'Legend', size: 8, seed: 5459, targetLen: 35, decoyCount: 7 },
  { id: 55, title: 'Level 55: Diamond Canyon Run', difficulty: 'Legend', size: 8, seed: 5567, targetLen: 36, decoyCount: 7 },
  { id: 56, title: 'Level 56: Rowan’s Legend Express', difficulty: 'Legend', size: 8, seed: 5675, targetLen: 38, decoyCount: 7 },

  // Titan (Levels 57-66, 8x8 extra-long winding routes)
  { id: 57, title: 'Level 57: Thunder Gorge Rail', difficulty: 'Titan', size: 8, seed: 5701, targetLen: 35, decoyCount: 7 },
  { id: 58, title: 'Level 58: Ironclad Switchback', difficulty: 'Titan', size: 8, seed: 5809, targetLen: 36, decoyCount: 7 },
  { id: 59, title: 'Level 59: Sapphire Summit Line', difficulty: 'Titan', size: 8, seed: 5917, targetLen: 37, decoyCount: 7 },
  { id: 60, title: 'Level 60: Tempest River Viaduct', difficulty: 'Titan', size: 8, seed: 6025, targetLen: 38, decoyCount: 8 },
  { id: 61, title: 'Level 61: Volcano Rim Express', difficulty: 'Titan', size: 8, seed: 6133, targetLen: 38, decoyCount: 8 },
  { id: 62, title: 'Level 62: Crystal Trestle Loop', difficulty: 'Titan', size: 8, seed: 6241, targetLen: 39, decoyCount: 8 },
  { id: 63, title: 'Level 63: Cyclone Pass Railway', difficulty: 'Titan', size: 8, seed: 6349, targetLen: 40, decoyCount: 8 },
  { id: 64, title: 'Level 64: Phoenix Valley Run', difficulty: 'Titan', size: 8, seed: 6457, targetLen: 41, decoyCount: 8 },
  { id: 65, title: 'Level 65: Obsidian Bridge Network', difficulty: 'Titan', size: 8, seed: 6565, targetLen: 42, decoyCount: 9 },
  { id: 66, title: 'Level 66: Titan Central Depot', difficulty: 'Titan', size: 8, seed: 6673, targetLen: 43, decoyCount: 9 },

  // Cosmic (Levels 67-76, brand-new 9x9 mega grids!)
  { id: 67, title: 'Level 67: Starport Rail One', difficulty: 'Cosmic', size: 9, seed: 6703, targetLen: 38, decoyCount: 8 },
  { id: 68, title: 'Level 68: Comet Tail Viaduct', difficulty: 'Cosmic', size: 9, seed: 6811, targetLen: 40, decoyCount: 8 },
  { id: 69, title: 'Level 69: Nebula Canyon Loop', difficulty: 'Cosmic', size: 9, seed: 6919, targetLen: 41, decoyCount: 8 },
  { id: 70, title: 'Level 70: Orbit Ring Express', difficulty: 'Cosmic', size: 9, seed: 7027, targetLen: 42, decoyCount: 8 },
  { id: 71, title: 'Level 71: Moonbeam Crossing', difficulty: 'Cosmic', size: 9, seed: 7135, targetLen: 43, decoyCount: 9 },
  { id: 72, title: 'Level 72: Solar Flare Trestle', difficulty: 'Cosmic', size: 9, seed: 7243, targetLen: 44, decoyCount: 9 },
  { id: 73, title: 'Level 73: Asteroid Belt Line', difficulty: 'Cosmic', size: 9, seed: 7351, targetLen: 45, decoyCount: 9 },
  { id: 74, title: 'Level 74: Supernova Switchyard', difficulty: 'Cosmic', size: 9, seed: 7459, targetLen: 46, decoyCount: 9 },
  { id: 75, title: 'Level 75: Galaxy Spire Railway', difficulty: 'Cosmic', size: 9, seed: 7567, targetLen: 47, decoyCount: 10 },
  { id: 76, title: 'Level 76: Cosmic Grand Central', difficulty: 'Cosmic', size: 9, seed: 7675, targetLen: 48, decoyCount: 10 },

  // Immortal (Levels 77-86, 9x9 ultimate grand rail empires!)
  { id: 77, title: 'Level 77: Olympus Cloud Line', difficulty: 'Immortal', size: 9, seed: 7709, targetLen: 45, decoyCount: 9 },
  { id: 78, title: 'Level 78: Lightning Ridge Rail', difficulty: 'Immortal', size: 9, seed: 7817, targetLen: 46, decoyCount: 9 },
  { id: 79, title: 'Level 79: Golden Crown Viaduct', difficulty: 'Immortal', size: 9, seed: 7925, targetLen: 47, decoyCount: 10 },
  { id: 80, title: 'Level 80: Dragonspire Express', difficulty: 'Immortal', size: 9, seed: 8033, targetLen: 48, decoyCount: 10 },
  { id: 81, title: 'Level 81: Celestial Bridge Run', difficulty: 'Immortal', size: 9, seed: 8141, targetLen: 49, decoyCount: 10 },
  { id: 82, title: 'Level 82: Emerald Horizon Loop', difficulty: 'Immortal', size: 9, seed: 8249, targetLen: 50, decoyCount: 10 },
  { id: 83, title: 'Level 83: Diamond Peak Network', difficulty: 'Immortal', size: 9, seed: 8357, targetLen: 51, decoyCount: 10 },
  { id: 84, title: 'Level 84: Sovereign Sky Rail', difficulty: 'Immortal', size: 9, seed: 8465, targetLen: 52, decoyCount: 11 },
  { id: 85, title: 'Level 85: Infinite Horizon Line', difficulty: 'Immortal', size: 9, seed: 8573, targetLen: 53, decoyCount: 11 },
  { id: 86, title: 'Level 86: Rowan’s Immortal Express', difficulty: 'Immortal', size: 9, seed: 8681, targetLen: 54, decoyCount: 11 },
];

function buildHardTrackSeed(spec: HardTrackSpec): LevelSeed {
  const N = spec.size;
  let t = spec.seed >>> 0;
  const rng = () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };

  // Carve a long, winding self-avoiding path using randomized DFS with restarts
  let bestPath: [number, number][] = [];
  for (let attempt = 0; attempt < 40; attempt++) {
    const startCorner: [number, number][] = [
      [0, 0],
      [N - 1, 0],
      [0, N - 1],
      [N - 1, N - 1],
    ];
    const start = startCorner[attempt % 4];
    const used = new Set<string>([`${start[0]},${start[1]}`]);
    const path: [number, number][] = [start];

    const dirs: [number, number][] = [[-1, 0], [0, 1], [1, 0], [0, -1]];
    let guard = 0;
    while (path.length < spec.targetLen && guard++ < 400) {
      const [r, c] = path[path.length - 1];
      const opts = dirs
        .map(([dr, dc]) => [r + dr, c + dc] as [number, number])
        .filter(([nr, nc]) => nr >= 0 && nc >= 0 && nr < N && nc < N && !used.has(`${nr},${nc}`));
      if (opts.length === 0) break;
      // Prefer cells with fewer visited neighbors to keep winding space open
      opts.sort((a, b) => {
        const na = dirs.filter(([dr, dc]) => used.has(`${a[0] + dr},${a[1] + dc}`)).length;
        const nb = dirs.filter(([dr, dc]) => used.has(`${b[0] + dr},${b[1] + dc}`)).length;
        return na - nb + (rng() - 0.5) * 1.4;
      });
      const next = opts[0];
      used.add(`${next[0]},${next[1]}`);
      path.push(next);
    }

    if (path.length > bestPath.length) bestPath = path;
    if (bestPath.length >= spec.targetLen) break;
  }

  const pathSet = new Set(bestPath.map(([r, c]) => `${r},${c}`));

  // Pick 2-6 straight interior tiles along the path to turn into river bridges!
  const maxBridges = N >= 9 ? 6 : 4;
  const bridges: [number, number][] = [];
  for (let i = 1; i < bestPath.length - 1 && bridges.length < maxBridges; i++) {
    const [pr, pc] = bestPath[i - 1];
    const [r, c] = bestPath[i];
    const [nr, nc] = bestPath[i + 1];
    const isStraight = (pr === r && nr === r) || (pc === c && nc === c);
    if (isStraight && i % 4 === 2) {
      bridges.push([r, c]);
    }
  }

  // Collect empty off-path cells for decoys and scenery
  const emptyCells: [number, number][] = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (!pathSet.has(`${r},${c}`)) emptyCells.push([r, c]);
    }
  }
  const takeCell = (): [number, number] | null => {
    if (!emptyCells.length) return null;
    const idx = Math.floor(rng() * emptyCells.length);
    return emptyCells.splice(idx, 1)[0];
  };

  const decoys: LevelSeed['decoys'] = [];
  const rots: Rotation[] = [0, 90, 180, 270];
  for (let d = 0; d < spec.decoyCount; d++) {
    const cell = takeCell();
    if (!cell) break;
    decoys.push({
      row: cell[0],
      col: cell[1],
      type: d % 2 === 0 ? 'curve' : 'straight',
      startRotation: rots[Math.floor(rng() * rots.length)],
    });
  }

  const scenery: LevelSeed['scenery'] = [];
  const sceneryTypes: ('rock' | 'tree' | 'pond')[] = ['pond', 'rock', 'tree'];
  const sceneryGoal = Math.min(emptyCells.length, 8);
  for (let s = 0; s < sceneryGoal; s++) {
    const cell = takeCell();
    if (!cell) break;
    scenery.push({
      row: cell[0],
      col: cell[1],
      type: sceneryTypes[s % sceneryTypes.length],
    });
  }

  return {
    id: spec.id,
    title: spec.title,
    difficulty: spec.difficulty,
    size: spec.size,
    path: bestPath,
    bridges,
    decoys,
    scenery,
  };
}

const ALL_SEEDS: LevelSeed[] = [...LEVEL_SEEDS, ...HARD_TRACK_SPECS.map(buildHardTrackSeed)];

export const TRACK_BUILDER_LEVELS: TrackLevel[] = ALL_SEEDS.map(buildLevel);
