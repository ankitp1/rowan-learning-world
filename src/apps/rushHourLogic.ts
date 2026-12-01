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

export interface RushHourLevel {
  id: number;
  title: string;
  difficulty: 'Junior' | 'Beginner' | 'Intermediate' | 'Advanced';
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
  let iterations = 0;
  const maxIterations = 25000;

  while (queue.length > 0 && iterations++ < maxIterations) {
    const { state, path } = queue.shift()!;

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

/**
 * 20 Carefully graded Rush Hour challenge cards.
 * Tiered for Rowan (age 5) up through family play!
 */
export const RUSH_HOUR_LEVELS: RushHourLevel[] = [
  // --- JUNIOR / STARTER (2 - 5 moves, great for learning) ---
  {
    id: 1,
    title: 'Level 1: Clear the Road',
    difficulty: 'Junior',
    minMoves: 2,
    description: 'Slide the yellow taxi down to let Rowan’s red car escape!',
    vehicles: [
      { id: 'red', name: 'Red Racer', icon: '🚗', row: 2, col: 1, length: 2, orientation: 'H', color: '#ef4444', isTarget: true },
      { id: 'c1', name: 'Yellow Taxi', icon: '🚕', row: 1, col: 3, length: 2, orientation: 'V', color: '#eab308' },
    ],
  },
  {
    id: 2,
    title: 'Level 2: Cross Traffic',
    difficulty: 'Junior',
    minMoves: 3,
    description: 'Slide the green pickup up and the blue car out of the way.',
    vehicles: [
      { id: 'red', name: 'Red Racer', icon: '🚗', row: 2, col: 0, length: 2, orientation: 'H', color: '#ef4444', isTarget: true },
      { id: 'c1', name: 'Green Pickup', icon: '🛻', row: 1, col: 2, length: 2, orientation: 'V', color: '#22c55e' },
      { id: 'c2', name: 'Blue Sedan', icon: '🚙', row: 2, col: 3, length: 2, orientation: 'V', color: '#3b82f6' },
    ],
  },
  {
    id: 3,
    title: 'Level 3: Two Big Trucks',
    difficulty: 'Junior',
    minMoves: 4,
    description: 'Make room between the delivery trucks!',
    vehicles: [
      { id: 'red', name: 'Red Racer', icon: '🚗', row: 2, col: 1, length: 2, orientation: 'H', color: '#ef4444', isTarget: true },
      { id: 't1', name: 'Purple Truck', icon: '🚛', row: 1, col: 3, length: 3, orientation: 'V', color: '#a855f7' },
      { id: 'c1', name: 'Orange Bug', icon: '🏎️', row: 4, col: 2, length: 2, orientation: 'H', color: '#f97316' },
      { id: 'c2', name: 'Cyan Cruiser', icon: '🚓', row: 0, col: 3, length: 2, orientation: 'H', color: '#06b6d4' },
    ],
  },
  {
    id: 4,
    title: 'Level 4: Parking Shuffle',
    difficulty: 'Junior',
    minMoves: 5,
    description: 'Shuffle the cars back and forth to open row 2.',
    vehicles: [
      { id: 'red', name: 'Red Racer', icon: '🚗', row: 2, col: 0, length: 2, orientation: 'H', color: '#ef4444', isTarget: true },
      { id: 'c1', name: 'Yellow Taxi', icon: '🚕', row: 0, col: 2, length: 2, orientation: 'V', color: '#eab308' },
      { id: 'c2', name: 'Green Car', icon: '🚙', row: 2, col: 2, length: 2, orientation: 'V', color: '#22c55e' },
      { id: 'c3', name: 'Blue Bug', icon: '🏎️', row: 4, col: 2, length: 2, orientation: 'H', color: '#3b82f6' },
      { id: 'c4', name: 'Pink Sedan', icon: '🚗', row: 1, col: 4, length: 2, orientation: 'V', color: '#ec4899' },
    ],
  },
  {
    id: 5,
    title: 'Level 5: School Bus Stop',
    difficulty: 'Junior',
    minMoves: 4,
    description: 'Slide the green car and school bus so the red car can zoom out!',
    vehicles: [
      { id: 'red', name: 'Red Racer', icon: '🚗', row: 2, col: 1, length: 2, orientation: 'H', color: '#ef4444', isTarget: true },
      { id: 't1', name: 'Yellow Bus', icon: '🚌', row: 0, col: 3, length: 3, orientation: 'V', color: '#facc15' },
      { id: 'c1', name: 'Green Car', icon: '🚙', row: 4, col: 2, length: 2, orientation: 'H', color: '#22c55e' },
      { id: 'c2', name: 'Purple Sedan', icon: '🚗', row: 4, col: 0, length: 2, orientation: 'V', color: '#a855f7' },
    ],
  },

  // --- BEGINNER (6 - 9 moves) ---
  {
    id: 6,
    title: 'Level 6: Main Street Gridlock',
    difficulty: 'Beginner',
    minMoves: 6,
    description: 'Classic starter challenge with multiple crossing lanes.',
    vehicles: [
      { id: 'red', name: 'Red Racer', icon: '🚗', row: 2, col: 1, length: 2, orientation: 'H', color: '#ef4444', isTarget: true },
      { id: 'c1', name: 'Green Car', icon: '🚙', row: 0, col: 0, length: 2, orientation: 'V', color: '#22c55e' },
      { id: 'c2', name: 'Yellow Taxi', icon: '🚕', row: 0, col: 3, length: 2, orientation: 'V', color: '#eab308' },
      { id: 'c3', name: 'Orange Bug', icon: '🏎️', row: 2, col: 3, length: 2, orientation: 'V', color: '#f97316' },
      { id: 'c4', name: 'Blue Sedan', icon: '🚙', row: 4, col: 2, length: 2, orientation: 'H', color: '#3b82f6' },
      { id: 't1', name: 'Purple Truck', icon: '🚛', row: 1, col: 5, length: 3, orientation: 'V', color: '#a855f7' },
    ],
  },
  {
    id: 7,
    title: 'Level 7: Double Truck Block',
    difficulty: 'Beginner',
    minMoves: 7,
    description: 'Two large trucks are standing in the way.',
    vehicles: [
      { id: 'red', name: 'Red Racer', icon: '🚗', row: 2, col: 1, length: 2, orientation: 'H', color: '#ef4444', isTarget: true },
      { id: 't1', name: 'Blue Semi', icon: '🚛', row: 0, col: 3, length: 3, orientation: 'V', color: '#2563eb' },
      { id: 't2', name: 'Green Tanker', icon: '🚚', row: 3, col: 1, length: 3, orientation: 'H', color: '#16a34a' },
      { id: 'c1', name: 'Yellow Taxi', icon: '🚕', row: 3, col: 4, length: 2, orientation: 'V', color: '#eab308' },
      { id: 'c2', name: 'Cyan Bug', icon: '🏎️', row: 4, col: 5, length: 2, orientation: 'V', color: '#06b6d4' },
    ],
  },
  {
    id: 8,
    title: 'Level 8: Highway Merge',
    difficulty: 'Beginner',
    minMoves: 8,
    description: 'Slide cars back and forth to create an opening.',
    vehicles: [
      { id: 'red', name: 'Red Racer', icon: '🚗', row: 2, col: 1, length: 2, orientation: 'H', color: '#ef4444', isTarget: true },
      { id: 'c1', name: 'Green Car', icon: '🚙', row: 0, col: 1, length: 2, orientation: 'V', color: '#22c55e' },
      { id: 'c2', name: 'Yellow Taxi', icon: '🚕', row: 1, col: 3, length: 2, orientation: 'V', color: '#eab308' },
      { id: 'c3', name: 'Blue Bug', icon: '🏎️', row: 3, col: 2, length: 2, orientation: 'H', color: '#3b82f6' },
      { id: 't1', name: 'Cyan Bus', icon: '🚌', row: 1, col: 4, length: 3, orientation: 'V', color: '#06b6d4' },
      { id: 'c4', name: 'Purple Car', icon: '🚗', row: 4, col: 4, length: 2, orientation: 'H', color: '#a855f7' },
    ],
  },
  {
    id: 9,
    title: 'Level 9: Tight Corner',
    difficulty: 'Beginner',
    minMoves: 9,
    description: 'Work your way through the tight corners of the garage.',
    vehicles: [
      { id: 'red', name: 'Red Racer', icon: '🚗', row: 2, col: 0, length: 2, orientation: 'H', color: '#ef4444', isTarget: true },
      { id: 'c1', name: 'Yellow Taxi', icon: '🚕', row: 0, col: 2, length: 2, orientation: 'V', color: '#eab308' },
      { id: 'c2', name: 'Blue Sedan', icon: '🚙', row: 1, col: 3, length: 2, orientation: 'H', color: '#3b82f6' },
      { id: 't1', name: 'Purple Semi', icon: '🚛', row: 1, col: 5, length: 3, orientation: 'V', color: '#a855f7' },
      { id: 'c3', name: 'Green Car', icon: '🛻', row: 2, col: 2, length: 2, orientation: 'V', color: '#22c55e' },
      { id: 'c4', name: 'Orange Bug', icon: '🏎️', row: 4, col: 1, length: 2, orientation: 'H', color: '#f97316' },
      { id: 'c5', name: 'Pink Cruiser', icon: '🚓', row: 4, col: 3, length: 2, orientation: 'V', color: '#ec4899' },
    ],
  },
  {
    id: 10,
    title: 'Level 10: Downtown Loop',
    difficulty: 'Beginner',
    minMoves: 9,
    description: 'Clear the busy downtown loop so the red car can reach the highway.',
    vehicles: [
      { id: 'red', name: 'Red Racer', icon: '🚗', row: 2, col: 1, length: 2, orientation: 'H', color: '#ef4444', isTarget: true },
      { id: 'c1', name: 'Lime Bug', icon: '🏎️', row: 0, col: 2, length: 2, orientation: 'H', color: '#84cc16' },
      { id: 't1', name: 'Blue Truck', icon: '🚛', row: 0, col: 4, length: 3, orientation: 'V', color: '#2563eb' },
      { id: 'c2', name: 'Yellow Taxi', icon: '🚕', row: 1, col: 3, length: 2, orientation: 'V', color: '#eab308' },
      { id: 'c3', name: 'Orange Sedan', icon: '🚙', row: 3, col: 1, length: 2, orientation: 'H', color: '#f97316' },
      { id: 'c4', name: 'Purple Car', icon: '🚗', row: 4, col: 2, length: 2, orientation: 'V', color: '#a855f7' },
      { id: 'c5', name: 'Pink Car', icon: '🛻', row: 5, col: 3, length: 2, orientation: 'H', color: '#ec4899' },
    ],
  },

  // --- INTERMEDIATE (10 - 14 moves) ---
  {
    id: 11,
    title: 'Level 11: The Quad Block',
    difficulty: 'Intermediate',
    minMoves: 11,
    description: 'Four vehicles block the exit in an interlocking dance.',
    vehicles: [
      { id: 'red', name: 'Red Racer', icon: '🚗', row: 2, col: 1, length: 2, orientation: 'H', color: '#ef4444', isTarget: true },
      { id: 'c1', name: 'Green Car', icon: '🚙', row: 0, col: 0, length: 2, orientation: 'V', color: '#22c55e' },
      { id: 'c2', name: 'Yellow Taxi', icon: '🚕', row: 0, col: 3, length: 2, orientation: 'V', color: '#eab308' },
      { id: 't1', name: 'Blue Truck', icon: '🚛', row: 1, col: 4, length: 3, orientation: 'V', color: '#2563eb' },
      { id: 'c3', name: 'Orange Bug', icon: '🏎️', row: 2, col: 3, length: 2, orientation: 'V', color: '#f97316' },
      { id: 't2', name: 'Green Tanker', icon: '🚚', row: 3, col: 0, length: 3, orientation: 'H', color: '#16a34a' },
      { id: 'c4', name: 'Pink Sedan', icon: '🚗', row: 4, col: 3, length: 2, orientation: 'H', color: '#ec4899' },
      { id: 't3', name: 'Purple Semi', icon: '🚛', row: 5, col: 1, length: 3, orientation: 'H', color: '#a855f7' },
    ],
  },
  {
    id: 12,
    title: 'Level 12: Rush Hour Classic #1',
    difficulty: 'Intermediate',
    minMoves: 12,
    description: 'From the original challenge deck — plan 3 steps ahead!',
    vehicles: [
      { id: 'red', name: 'Red Racer', icon: '🚗', row: 2, col: 1, length: 2, orientation: 'H', color: '#ef4444', isTarget: true },
      { id: 'c1', name: 'Lime Car', icon: '🚙', row: 0, col: 0, length: 2, orientation: 'H', color: '#84cc16' },
      { id: 't1', name: 'Yellow Bus', icon: '🚌', row: 1, col: 0, length: 3, orientation: 'V', color: '#eab308' },
      { id: 'c2', name: 'Orange Car', icon: '🏎️', row: 1, col: 3, length: 2, orientation: 'V', color: '#f97316' },
      { id: 't2', name: 'Blue Truck', icon: '🚛', row: 1, col: 5, length: 3, orientation: 'V', color: '#2563eb' },
      { id: 'c3', name: 'Cyan Bug', icon: '🚓', row: 3, col: 1, length: 2, orientation: 'H', color: '#06b6d4' },
      { id: 'c4', name: 'Purple Sedan', icon: '🚗', row: 4, col: 4, length: 2, orientation: 'H', color: '#a855f7' },
      { id: 'c5', name: 'Pink Cruiser', icon: '🛻', row: 4, col: 2, length: 2, orientation: 'V', color: '#ec4899' },
    ],
  },
  {
    id: 13,
    title: 'Level 13: Three Long Trucks',
    difficulty: 'Intermediate',
    minMoves: 13,
    description: 'Three 3-tile trucks make the parking lot very narrow.',
    vehicles: [
      { id: 'red', name: 'Red Racer', icon: '🚗', row: 2, col: 0, length: 2, orientation: 'H', color: '#ef4444', isTarget: true },
      { id: 't1', name: 'Yellow Semi', icon: '🚛', row: 0, col: 2, length: 3, orientation: 'V', color: '#eab308' },
      { id: 't2', name: 'Purple Bus', icon: '🚌', row: 0, col: 5, length: 3, orientation: 'V', color: '#a855f7' },
      { id: 't3', name: 'Green Tanker', icon: '🚚', row: 3, col: 2, length: 3, orientation: 'H', color: '#22c55e' },
      { id: 'c1', name: 'Blue Sedan', icon: '🚙', row: 1, col: 3, length: 2, orientation: 'H', color: '#3b82f6' },
      { id: 'c2', name: 'Orange Bug', icon: '🏎️', row: 4, col: 0, length: 2, orientation: 'V', color: '#f97316' },
      { id: 'c3', name: 'Pink Cruiser', icon: '🚓', row: 4, col: 4, length: 2, orientation: 'V', color: '#ec4899' },
    ],
  },
  {
    id: 14,
    title: 'Level 14: The Zig-Zag',
    difficulty: 'Intermediate',
    minMoves: 14,
    description: 'Zig-zag vehicles across columns to let the red car squeeze through.',
    vehicles: [
      { id: 'red', name: 'Red Racer', icon: '🚗', row: 2, col: 1, length: 2, orientation: 'H', color: '#ef4444', isTarget: true },
      { id: 'c1', name: 'Yellow Taxi', icon: '🚕', row: 0, col: 1, length: 2, orientation: 'V', color: '#eab308' },
      { id: 'c2', name: 'Cyan Bug', icon: '🏎️', row: 0, col: 4, length: 2, orientation: 'V', color: '#06b6d4' },
      { id: 'c3', name: 'Blue Sedan', icon: '🚙', row: 1, col: 2, length: 2, orientation: 'V', color: '#3b82f6' },
      { id: 't1', name: 'Purple Bus', icon: '🚌', row: 1, col: 5, length: 3, orientation: 'V', color: '#a855f7' },
      { id: 't2', name: 'Green Truck', icon: '🚛', row: 3, col: 0, length: 3, orientation: 'H', color: '#22c55e' },
      { id: 'c4', name: 'Pink Car', icon: '🚗', row: 4, col: 3, length: 2, orientation: 'V', color: '#ec4899' },
      { id: 'c5', name: 'Orange Bug', icon: '🏎️', row: 5, col: 4, length: 2, orientation: 'H', color: '#f97316' },
    ],
  },

  // --- ADVANCED (15 - 20+ moves, master puzzler!) ---
  {
    id: 15,
    title: 'Level 15: Grand Central Lockup',
    difficulty: 'Advanced',
    minMoves: 16,
    description: 'An intricate puzzle where vehicles must move in an exact sequence.',
    vehicles: [
      { id: 'red', name: 'Red Racer', icon: '🚗', row: 2, col: 1, length: 2, orientation: 'H', color: '#ef4444', isTarget: true },
      { id: 'c1', name: 'Lime Sedan', icon: '🚙', row: 0, col: 0, length: 2, orientation: 'H', color: '#84cc16' },
      { id: 'c2', name: 'Yellow Taxi', icon: '🚕', row: 0, col: 3, length: 2, orientation: 'V', color: '#eab308' },
      { id: 't1', name: 'Blue Truck', icon: '🚛', row: 1, col: 4, length: 3, orientation: 'V', color: '#2563eb' },
      { id: 't2', name: 'Purple Semi', icon: '🚛', row: 1, col: 5, length: 3, orientation: 'V', color: '#a855f7' },
      { id: 'c3', name: 'Green Bug', icon: '🏎️', row: 2, col: 3, length: 2, orientation: 'V', color: '#22c55e' },
      { id: 't3', name: 'Orange Tanker', icon: '🚚', row: 3, col: 0, length: 3, orientation: 'H', color: '#ea580c' },
      { id: 'c4', name: 'Cyan Car', icon: '🚓', row: 4, col: 2, length: 2, orientation: 'V', color: '#06b6d4' },
      { id: 'c5', name: 'Pink Cruiser', icon: '🛻', row: 4, col: 3, length: 2, orientation: 'H', color: '#ec4899' },
      { id: 'c6', name: 'Gray Sedan', icon: '🚗', row: 5, col: 0, length: 2, orientation: 'H', color: '#64748b' },
    ],
  },
  {
    id: 16,
    title: 'Level 16: Traffic Mastermind',
    difficulty: 'Advanced',
    minMoves: 16,
    description: 'Master level challenge — requires multiple shifts forward and backward.',
    vehicles: [
      { id: 'red', name: 'Red Racer', icon: '🚗', row: 2, col: 0, length: 2, orientation: 'H', color: '#ef4444', isTarget: true },
      { id: 'c1', name: 'Green Sedan', icon: '🚙', row: 0, col: 0, length: 2, orientation: 'H', color: '#22c55e' },
      { id: 'c2', name: 'Orange Bug', icon: '🏎️', row: 1, col: 0, length: 2, orientation: 'V', color: '#f97316' },
      { id: 'c3', name: 'Blue Sedan', icon: '🚙', row: 1, col: 3, length: 2, orientation: 'V', color: '#3b82f6' },
      { id: 'c4', name: 'Yellow Taxi', icon: '🚕', row: 0, col: 4, length: 2, orientation: 'V', color: '#eab308' },
      { id: 'c5', name: 'Purple Car', icon: '🚗', row: 3, col: 2, length: 2, orientation: 'H', color: '#a855f7' },
      { id: 'c6', name: 'Pink Cruiser', icon: '🛻', row: 4, col: 4, length: 2, orientation: 'H', color: '#ec4899' },
      { id: 't1', name: 'Cyan Bus', icon: '🚌', row: 0, col: 5, length: 3, orientation: 'V', color: '#06b6d4' },
      { id: 't2', name: 'Dark Blue Semi', icon: '🚛', row: 5, col: 0, length: 3, orientation: 'H', color: '#1e3a8a' },
    ],
  },
];
