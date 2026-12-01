/**
 * Rush Hour / Traffic Jam Puzzle Engine & Solver
 * Standard 6x6 Traffic Grid with an exit on the right of Row 2.
 * Red Car (Hero) is 2-tiles long, horizontal, located on Row 2.
 * Objective: Slide vehicles along their lanes until the Red Car can exit!
 */

export type Orientation = 'H' | 'V';

export interface Vehicle {
  id: string;
  name: string;
  icon: string;
  row: number; // 0..5 (top cell for vertical, row for horizontal)
  col: number; // 0..5 (left cell for horizontal, col for vertical)
  length: 2 | 3; // 2 for cars, 3 for trucks
  orientation: Orientation;
  color: string;
  isTarget?: boolean; // Red Car
}

export type RushHourDifficulty = 'Junior' | 'Beginner' | 'Intermediate' | 'Advanced';

export const RUSH_HOUR_DIFFICULTIES: {
  key: RushHourDifficulty;
  label: string;
  badge: string;
  color: string;
  range: string;
}[] = [
  { key: 'Junior', label: 'Junior', badge: '🌱', color: '#4ade80', range: 'Ages 4–6 · 2–4 moves' },
  { key: 'Beginner', label: 'Beginner', badge: '🚗', color: '#38bdf8', range: 'Ages 6–8 · 5–8 moves' },
  { key: 'Intermediate', label: 'Intermediate', badge: '🚛', color: '#fbbf24', range: '9–14 moves' },
  { key: 'Advanced', label: 'Advanced', badge: '🏆', color: '#f87171', range: '15–20 moves' },
];

export interface RushHourLevel {
  id: number;
  title: string;
  difficulty: RushHourDifficulty;
  minMoves: number;
  description: string;
  vehicles: Vehicle[];
}

export type GridOccupancy = (string | null)[][];

export const BOARD_SIZE = 6;
export const EXIT_ROW = 2; // 0-indexed row 2 (3rd row)
export const EXIT_COL = 5; // Exit gate on right edge of row 2

/**
 * Builds a 6x6 grid matrix where each cell has the vehicle ID or null.
 */
export function buildOccupancyGrid(vehicles: Vehicle[], excludeId?: string): GridOccupancy {
  const grid: GridOccupancy = Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null)
  );

  for (const v of vehicles) {
    if (v.id === excludeId) continue;
    if (v.orientation === 'H') {
      for (let c = v.col; c < v.col + v.length; c++) {
        if (c >= 0 && c < BOARD_SIZE && v.row >= 0 && v.row < BOARD_SIZE) {
          grid[v.row][c] = v.id;
        }
      }
    } else {
      for (let r = v.row; r < v.row + v.length; r++) {
        if (r >= 0 && r < BOARD_SIZE && v.col >= 0 && v.col < BOARD_SIZE) {
          grid[r][v.col] = v.id;
        }
      }
    }
  }

  return grid;
}

/**
 * Returns min and max valid positions the vehicle can slide to in one continuous line.
 */
export function getSlideRange(
  v: Vehicle,
  vehicles: Vehicle[]
): { min: number; max: number; current: number } {
  const grid = buildOccupancyGrid(vehicles, v.id);

  if (v.orientation === 'H') {
    let minCol = v.col;
    while (minCol > 0 && grid[v.row][minCol - 1] === null) {
      minCol--;
    }
    let maxCol = v.col;
    while (maxCol + v.length < BOARD_SIZE && grid[v.row][maxCol + v.length] === null) {
      maxCol++;
    }
    return { min: minCol, max: maxCol, current: v.col };
  } else {
    let minRow = v.row;
    while (minRow > 0 && grid[minRow - 1][v.col] === null) {
      minRow--;
    }
    let maxRow = v.row;
    while (maxRow + v.length < BOARD_SIZE && grid[maxRow + v.length][v.col] === null) {
      maxRow++;
    }
    return { min: minRow, max: maxRow, current: v.row };
  }
}

/**
 * Checks if moving vehicle to a new position is valid.
 */
export function isValidMove(v: Vehicle, newPos: number, vehicles: Vehicle[]): boolean {
  const range = getSlideRange(v, vehicles);
  return newPos >= range.min && newPos <= range.max;
}

/**
 * Returns the vehicle immediately blocking `v` when trying to move 1 step in `direction` (-1 or +1),
 * or null if the path is open or hits the board boundary.
 */
export function findBlockingVehicle(
  v: Vehicle,
  direction: -1 | 1,
  vehicles: Vehicle[]
): Vehicle | null {
  const checkRow = v.orientation === 'V' ? (direction < 0 ? v.row - 1 : v.row + v.length) : v.row;
  const checkCol = v.orientation === 'H' ? (direction < 0 ? v.col - 1 : v.col + v.length) : v.col;

  if (checkRow < 0 || checkRow >= BOARD_SIZE || checkCol < 0 || checkCol >= BOARD_SIZE) {
    return null;
  }

  const grid = buildOccupancyGrid(vehicles, v.id);
  const blockerId = grid[checkRow][checkCol];
  if (!blockerId) return null;
  return vehicles.find((item) => item.id === blockerId) || null;
}

/**
 * Checks if the board state has been won (Red car reaches exit col 4 or beyond).
 */
export function isLevelSolved(vehicles: Vehicle[]): boolean {
  const red = vehicles.find((v) => v.isTarget);
  if (!red) return false;
  // If red car is at col 4 and row 2, it is directly at the exit opening
  return red.row === EXIT_ROW && red.col >= 4;
}

/**
 * Serializes board state into a compact string key for BFS visited map.
 */
export function serializeState(vehicles: Vehicle[]): string {
  // Sort by id for deterministic key
  return [...vehicles]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((v) => `${v.id}:${v.orientation === 'H' ? v.col : v.row}`)
    .join('|');
}

export interface MoveStep {
  vehicleId: string;
  vehicleName: string;
  direction: 'left' | 'right' | 'up' | 'down';
  delta: number;
  why?: string;
}

/**
 * Explains WHY a particular move is necessary in kid-friendly terms.
 */
export function explainMoveStep(
  step: MoveStep,
  fullPath: MoveStep[],
  vehicles: Vehicle[]
): string {
  const v = vehicles.find((item) => item.id === step.vehicleId);
  const redCar = vehicles.find((item) => item.isTarget);
  if (!v || !redCar) return 'Clears space in the traffic jam!';

  if (v.isTarget) {
    return 'The exit track is clear! Slide the Red Racer forward into freedom!';
  }

  // Check if this vehicle is currently blocking Row 2 (the exit row) ahead of the red car
  const isDirectlyBlockingExit =
    v.orientation === 'V' &&
    v.row <= EXIT_ROW &&
    v.row + v.length > EXIT_ROW &&
    v.col >= redCar.col + redCar.length;

  if (isDirectlyBlockingExit) {
    const dirWord = step.direction === 'up' ? 'up and away' : 'down and away';
    return `The ${v.name} is blocking Row 2! Sliding it ${dirWord} opens up the exit lane for the Red Racer!`;
  }

  // Check if moving this vehicle makes room for the NEXT vehicle in the solution sequence
  if (fullPath.length > 1) {
    const nextStep = fullPath[1];
    const nextVehicle = vehicles.find((item) => item.id === nextStep.vehicleId);
    if (nextVehicle) {
      if (nextVehicle.isTarget) {
        return `Sliding the ${v.name} gives the Red Racer room to zoom ahead!`;
      }
      return `The ${nextVehicle.name} is trapped! Sliding the ${v.name} clears a lane so the ${nextVehicle.name} can move out of the way!`;
    }
  }

  // General traffic jam loosening
  return `This shifts traffic so other blocked cars can slide and clear the path!`;
}

/**
 * Breadth-First Search (BFS) optimal solver.
 * Finds the shortest move sequence to solve the puzzle.
 */
export function solveRushHour(vehicles: Vehicle[]): MoveStep[] | null {
  interface QueueNode {
    state: Vehicle[];
    path: MoveStep[];
  }

  const startKey = serializeState(vehicles);
  const visited = new Set<string>();
  visited.add(startKey);

  const queue: QueueNode[] = [{ state: vehicles, path: [] }];

  // Limit iterations to prevent memory lockup in extreme cases
  let head = 0;
  let iterations = 0;
  const maxIterations = 45000;

  while (head < queue.length && iterations++ < maxIterations) {
    const { state, path } = queue[head++];

    if (isLevelSolved(state)) {
      return path;
    }

    // Try moving each vehicle
    for (const v of state) {
      const range = getSlideRange(v, state);
      const curr = range.current;

      // Try every valid destination in range
      for (let target = range.min; target <= range.max; target++) {
        if (target === curr) continue;

        const delta = target - curr;
        let dir: 'left' | 'right' | 'up' | 'down';
        if (v.orientation === 'H') {
          dir = delta > 0 ? 'right' : 'left';
        } else {
          dir = delta > 0 ? 'down' : 'up';
        }

        const nextState = state.map((item) =>
          item.id === v.id
            ? {
                ...item,
                col: item.orientation === 'H' ? target : item.col,
                row: item.orientation === 'V' ? target : item.row,
              }
            : item
        );

        const key = serializeState(nextState);
        if (!visited.has(key)) {
          visited.add(key);
          queue.push({
            state: nextState,
            path: [
              ...path,
              {
                vehicleId: v.id,
                vehicleName: v.name,
                direction: dir,
                delta: Math.abs(delta),
              },
            ],
          });
        }
      }
    }
  }

  return null;
}


export { RUSH_HOUR_LEVELS } from './rushHourLevels';
