/**
 * Robot Turtles: Early Coding & Debugging Engine, Simulator & BFS Optimal Solver
 * Designed for Rowan (age 5) on Chromecast TV Remote + iPad (including iOS 9.3.5 Safari).
 */

export type TurtleCommand = 'F' | 'L' | 'R' | 'LASER';
export type Direction = 'N' | 'E' | 'S' | 'W';
export type CellType = 'empty' | 'rock' | 'ice' | 'gem';
export type RobotTurtlesDifficulty = 'Junior' | 'Beginner' | 'Intermediate' | 'Advanced';

export interface Coord {
  row: number;
  col: number;
}

export interface RobotTurtlesLevel {
  id: number;
  title: string;
  difficulty: RobotTurtlesDifficulty;
  gridSize: number;
  minCommands: number;
  startRow: number;
  startCol: number;
  startDir: Direction;
  gem: Coord;
  rocks: Coord[];
  ice: Coord[];
  story: string;
}

export interface SimulationFrame {
  stepIndex: number;
  command: TurtleCommand;
  row: number;
  col: number;
  dir: Direction;
  remainingIce: Set<string>;
  status: 'ok' | 'bump' | 'won';
  bumpStepIndex?: number;
  bumpReason?: 'rock' | 'ice' | 'wall';
  bumpedCell?: Coord;
  meltedCell?: Coord;
  laserBeam?: { fromRow: number; fromCol: number; toRow: number; toCol: number };
  explanation: string;
}

export interface NextHintDetails {
  command: TurtleCommand | null;
  action: 'append' | 'remove_bump' | 'ready_to_run';
  bumpStepIndex?: number;
  headline: string;
  why: string;
}

export const ROBOT_TURTLES_DIFFICULTIES: {
  key: RobotTurtlesDifficulty;
  label: string;
  badge: string;
  color: string;
  range: string;
}[] = [
  { key: 'Junior', label: 'Junior', badge: '🌱', color: '#4ade80', range: '4×4 · 2–4 steps' },
  { key: 'Beginner', label: 'Beginner', badge: '🐢', color: '#38bdf8', range: '5×5 · Rocks + Turns' },
  { key: 'Intermediate', label: 'Intermediate', badge: '🧊', color: '#fbbf24', range: '5×5 · Ice + Laser' },
  { key: 'Advanced', label: 'Advanced', badge: '🏆', color: '#f87171', range: '6×6 · 7–11 steps' },
];

export const COMMAND_META: Record<
  TurtleCommand,
  { label: string; shortLabel: string; icon: string; color: string; description: string }
> = {
  F: {
    label: 'Forward',
    shortLabel: 'Fwd',
    icon: '⬆️',
    color: '#22c55e',
    description: 'Walk 1 tile ahead',
  },
  L: {
    label: 'Turn Left',
    shortLabel: 'Left',
    icon: '↩️',
    color: '#38bdf8',
    description: 'Spin left in place',
  },
  R: {
    label: 'Turn Right',
    shortLabel: 'Right',
    icon: '↪️',
    color: '#a855f7',
    description: 'Spin right in place',
  },
  LASER: {
    label: 'Laser',
    shortLabel: 'Zap!',
    icon: '🔥',
    color: '#f97316',
    description: 'Melt an Ice Wall ahead',
  },
};

export function coordKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function turnLeft(dir: Direction): Direction {
  switch (dir) {
    case 'N':
      return 'W';
    case 'W':
      return 'S';
    case 'S':
      return 'E';
    case 'E':
      return 'N';
  }
}

export function turnRight(dir: Direction): Direction {
  switch (dir) {
    case 'N':
      return 'E';
    case 'E':
      return 'S';
    case 'S':
      return 'W';
    case 'W':
      return 'N';
  }
}

export function directionName(dir: Direction): string {
  switch (dir) {
    case 'N':
      return 'North';
    case 'E':
      return 'East';
    case 'S':
      return 'South';
    case 'W':
      return 'West';
  }
}

export function stepInDirection(row: number, col: number, dir: Direction): Coord {
  switch (dir) {
    case 'N':
      return { row: row - 1, col };
    case 'E':
      return { row, col: col + 1 };
    case 'S':
      return { row: row + 1, col };
    case 'W':
      return { row, col: col - 1 };
  }
}

/**
 * Casts a heat-ray laser straight ahead from (row, col) in `dir` until the first obstacle or board edge.
 */
export function castLaserRay(
  level: RobotTurtlesLevel,
  row: number,
  col: number,
  dir: Direction,
  iceSet: Set<string>,
  rockSet: Set<string>
): {
  toRow: number;
  toCol: number;
  meltedCell?: Coord;
  hitKind: 'ice' | 'rock' | 'gem' | 'edge';
} {
  let r = row;
  let c = col;
  while (true) {
    const next = stepInDirection(r, c, dir);
    if (next.row < 0 || next.row >= level.gridSize || next.col < 0 || next.col >= level.gridSize) {
      return { toRow: r, toCol: c, hitKind: 'edge' };
    }
    const key = coordKey(next.row, next.col);
    if (iceSet.has(key)) {
      return {
        toRow: next.row,
        toCol: next.col,
        meltedCell: { row: next.row, col: next.col },
        hitKind: 'ice',
      };
    }
    if (rockSet.has(key)) {
      return { toRow: next.row, toCol: next.col, hitKind: 'rock' };
    }
    if (next.row === level.gem.row && next.col === level.gem.col) {
      return { toRow: next.row, toCol: next.col, hitKind: 'gem' };
    }
    r = next.row;
    c = next.col;
  }
}

/**
 * Simulates a sequence of Robot Turtle commands step by step.
 * Stops early if the turtle bumps into an obstacle/wall or collects the target gem.
 */
export function simulateProgram(
  level: RobotTurtlesLevel,
  commands: TurtleCommand[]
): SimulationFrame[] {
  const frames: SimulationFrame[] = [];
  let row = level.startRow;
  let col = level.startCol;
  let dir = level.startDir;
  let iceSet = new Set<string>(level.ice.map((c) => coordKey(c.row, c.col)));
  const rockSet = new Set<string>(level.rocks.map((c) => coordKey(c.row, c.col)));

  for (let i = 0; i < commands.length; i++) {
    const cmd = commands[i];
    const nextIce = new Set<string>(iceSet);

    if (cmd === 'L') {
      dir = turnLeft(dir);
      frames.push({
        stepIndex: i,
        command: cmd,
        row,
        col,
        dir,
        remainingIce: nextIce,
        status: 'ok',
        explanation: `Step ${i + 1}: Turned Left to face ${directionName(dir)}.`,
      });
    } else if (cmd === 'R') {
      dir = turnRight(dir);
      frames.push({
        stepIndex: i,
        command: cmd,
        row,
        col,
        dir,
        remainingIce: nextIce,
        status: 'ok',
        explanation: `Step ${i + 1}: Turned Right to face ${directionName(dir)}.`,
      });
    } else if (cmd === 'LASER') {
      const ray = castLaserRay(level, row, col, dir, nextIce, rockSet);
      let explanation = `Step ${i + 1}: Fired Laser beam, but there was no ice ahead to melt!`;
      if (ray.meltedCell) {
        nextIce.delete(coordKey(ray.meltedCell.row, ray.meltedCell.col));
        explanation = `Step ${i + 1}: ZAP! Fired Laser and melted the Ice Wall into water!`;
      } else if (ray.hitKind === 'rock') {
        explanation = `Step ${i + 1}: Laser bounced off the tough stone boulder!`;
      } else if (ray.hitKind === 'gem') {
        explanation = `Step ${i + 1}: Laser made the Gem sparkle! Walk forward to pick it up!`;
      }
      iceSet = nextIce;
      frames.push({
        stepIndex: i,
        command: cmd,
        row,
        col,
        dir,
        remainingIce: nextIce,
        status: 'ok',
        meltedCell: ray.meltedCell,
        laserBeam: {
          fromRow: row,
          fromCol: col,
          toRow: ray.toRow,
          toCol: ray.toCol,
        },
        explanation,
      });
    } else if (cmd === 'F') {
      const next = stepInDirection(row, col, dir);
      if (next.row < 0 || next.row >= level.gridSize || next.col < 0 || next.col >= level.gridSize) {
        frames.push({
          stepIndex: i,
          command: cmd,
          row,
          col,
          dir,
          remainingIce: nextIce,
          status: 'bump',
          bumpStepIndex: i,
          bumpReason: 'wall',
          bumpedCell: next,
          explanation: `Step ${i + 1}: Bonk! Bumped into the edge of the board!`,
        });
        break;
      }
      const nextKey = coordKey(next.row, next.col);
      if (rockSet.has(nextKey)) {
        frames.push({
          stepIndex: i,
          command: cmd,
          row,
          col,
          dir,
          remainingIce: nextIce,
          status: 'bump',
          bumpStepIndex: i,
          bumpReason: 'rock',
          bumpedCell: next,
          explanation: `Step ${i + 1}: Bonk! Bumped into a stone rock!`,
        });
        break;
      }
      if (nextIce.has(nextKey)) {
        frames.push({
          stepIndex: i,
          command: cmd,
          row,
          col,
          dir,
          remainingIce: nextIce,
          status: 'bump',
          bumpStepIndex: i,
          bumpReason: 'ice',
          bumpedCell: next,
          explanation: `Step ${i + 1}: Brrr! Bumped into a frozen Ice Wall! Use Laser 🔥 first!`,
        });
        break;
      }

      row = next.row;
      col = next.col;
      const reachedGem = row === level.gem.row && col === level.gem.col;
      frames.push({
        stepIndex: i,
        command: cmd,
        row,
        col,
        dir,
        remainingIce: nextIce,
        status: reachedGem ? 'won' : 'ok',
        explanation: reachedGem
          ? `Step ${i + 1}: Hooray! Reached the sparkling Emerald Gem!`
          : `Step ${i + 1}: Walked forward 1 tile ${directionName(dir)}.`,
      });
      if (reachedGem) {
        break;
      }
    }
  }

  return frames;
}

function serializeTurtleState(
  row: number,
  col: number,
  dir: Direction,
  iceSet: Set<string>
): string {
  const sortedIce = Array.from(iceSet).sort().join(';');
  return `${row},${col},${dir}|${sortedIce}`;
}

/**
 * Shortest-path BFS solver from any arbitrary turtle state on the board.
 */
export function solveFromState(
  level: RobotTurtlesLevel,
  startRow: number,
  startCol: number,
  startDir: Direction,
  initialIce: Set<string>
): TurtleCommand[] | null {
  if (startRow === level.gem.row && startCol === level.gem.col) {
    return [];
  }

  const rockSet = new Set<string>(level.rocks.map((c) => coordKey(c.row, c.col)));

  interface QueueNode {
    row: number;
    col: number;
    dir: Direction;
    ice: Set<string>;
    path: TurtleCommand[];
  }

  const visited = new Set<string>();
  visited.add(serializeTurtleState(startRow, startCol, startDir, initialIce));

  const queue: QueueNode[] = [
    {
      row: startRow,
      col: startCol,
      dir: startDir,
      ice: new Set<string>(initialIce),
      path: [],
    },
  ];

  let head = 0;
  let iterations = 0;
  const maxIterations = 50000;

  while (head < queue.length && iterations++ < maxIterations) {
    const curr = queue[head++];

    // 1. Try Forward ('F')
    const nextPos = stepInDirection(curr.row, curr.col, curr.dir);
    if (
      nextPos.row >= 0 &&
      nextPos.row < level.gridSize &&
      nextPos.col >= 0 &&
      nextPos.col < level.gridSize
    ) {
      const nextKey = coordKey(nextPos.row, nextPos.col);
      if (!rockSet.has(nextKey) && !curr.ice.has(nextKey)) {
        const nextPath: TurtleCommand[] = [...curr.path, 'F'];
        if (nextPos.row === level.gem.row && nextPos.col === level.gem.col) {
          return nextPath;
        }
        const sKey = serializeTurtleState(nextPos.row, nextPos.col, curr.dir, curr.ice);
        if (!visited.has(sKey)) {
          visited.add(sKey);
          queue.push({
            row: nextPos.row,
            col: nextPos.col,
            dir: curr.dir,
            ice: curr.ice,
            path: nextPath,
          });
        }
      }
    }

    // 2. Try Turn Left ('L')
    const leftDir = turnLeft(curr.dir);
    const leftKey = serializeTurtleState(curr.row, curr.col, leftDir, curr.ice);
    if (!visited.has(leftKey)) {
      visited.add(leftKey);
      queue.push({
        row: curr.row,
        col: curr.col,
        dir: leftDir,
        ice: curr.ice,
        path: [...curr.path, 'L'],
      });
    }

    // 3. Try Turn Right ('R')
    const rightDir = turnRight(curr.dir);
    const rightKey = serializeTurtleState(curr.row, curr.col, rightDir, curr.ice);
    if (!visited.has(rightKey)) {
      visited.add(rightKey);
      queue.push({
        row: curr.row,
        col: curr.col,
        dir: rightDir,
        ice: curr.ice,
        path: [...curr.path, 'R'],
      });
    }

    // 4. Try Laser ('LASER') — only changes board state when an Ice Wall is melted
    if (curr.ice.size > 0) {
      const ray = castLaserRay(level, curr.row, curr.col, curr.dir, curr.ice, rockSet);
      if (ray.meltedCell) {
        const meltedIce = new Set<string>(curr.ice);
        meltedIce.delete(coordKey(ray.meltedCell.row, ray.meltedCell.col));
        const laserKey = serializeTurtleState(curr.row, curr.col, curr.dir, meltedIce);
        if (!visited.has(laserKey)) {
          visited.add(laserKey);
          queue.push({
            row: curr.row,
            col: curr.col,
            dir: curr.dir,
            ice: meltedIce,
            path: [...curr.path, 'LASER'],
          });
        }
      }
    }
  }

  return null;
}

/**
 * Built-in BFS Optimal Solver from the level's starting position.
 */
export function solveRobotTurtles(level: RobotTurtlesLevel): TurtleCommand[] | null {
  const initialIce = new Set<string>(level.ice.map((c) => coordKey(c.row, c.col)));
  return solveFromState(level, level.startRow, level.startCol, level.startDir, initialIce);
}

/**
 * Computes structured hint & debugging advice for the child's current command queue.
 */
export function getNextHintDetails(
  level: RobotTurtlesLevel,
  currentCommands: TurtleCommand[]
): NextHintDetails {
  const frames = simulateProgram(level, currentCommands);
  const lastFrame = frames.length > 0 ? frames[frames.length - 1] : null;

  // Case 1: Current program has a bug (bump!)
  if (lastFrame && lastFrame.status === 'bump' && lastFrame.bumpStepIndex !== undefined) {
    const stepNum = lastFrame.bumpStepIndex + 1;
    let why = `Step ${stepNum} bumped into an obstacle! Tap Undo or tap Step ${stepNum} to remove it.`;
    if (lastFrame.bumpReason === 'rock') {
      why = `Step ${stepNum} bumped into a stone rock! Tap Undo or delete Step ${stepNum}.`;
    } else if (lastFrame.bumpReason === 'ice') {
      why = `Step ${stepNum} bumped into an Ice Block! Fire the Laser before moving forward, or delete Step ${stepNum}.`;
    } else if (lastFrame.bumpReason === 'wall') {
      why = `Step ${stepNum} bumped into the edge of the board! Tap Undo or delete Step ${stepNum}.`;
    }
    return {
      command: null,
      action: 'remove_bump',
      bumpStepIndex: lastFrame.bumpStepIndex,
      headline: `Debug Step ${stepNum}! 🛠️`,
      why,
    };
  }

  // Case 2: Current program already reaches the gem!
  if (lastFrame && lastFrame.status === 'won') {
    return {
      command: null,
      action: 'ready_to_run',
      headline: 'Code Ready! ▶',
      why: 'Your program reaches the sparkling Gem! Press Run Code to watch your turtle win!',
    };
  }

  // Case 3: Valid partial (or empty) program -> find optimal next command from end state
  const curRow = lastFrame ? lastFrame.row : level.startRow;
  const curCol = lastFrame ? lastFrame.col : level.startCol;
  const curDir = lastFrame ? lastFrame.dir : level.startDir;
  const curIce = lastFrame
    ? lastFrame.remainingIce
    : new Set<string>(level.ice.map((c) => coordKey(c.row, c.col)));

  const rest = solveFromState(level, curRow, curCol, curDir, curIce);
  if (!rest || rest.length === 0) {
    return {
      command: null,
      action: 'ready_to_run',
      headline: 'Try Fresh Code!',
      why: 'Tap Clear to start a fresh path to the sparkling Gem!',
    };
  }

  const nextCmd = rest[0];
  const rockSet = new Set<string>(level.rocks.map((c) => coordKey(c.row, c.col)));
  const ahead = stepInDirection(curRow, curCol, curDir);

  if (nextCmd === 'LASER') {
    const isAdjacentIce = curIce.has(coordKey(ahead.row, ahead.col));
    const why = isAdjacentIce
      ? 'An Ice Block is right in front of your nose! Fire the Laser to melt it!'
      : 'An Ice Block is straight ahead in your lane! Fire the Laser beam to melt it into water!';
    return {
      command: 'LASER',
      action: 'append',
      headline: 'Hint: Add 🔥 Laser!',
      why,
    };
  }

  if (nextCmd === 'F') {
    const isGemNext = ahead.row === level.gem.row && ahead.col === level.gem.col;
    const why = isGemNext
      ? 'The sparkling Gem is right in front of your turtle! Move Forward 1 step to grab it!'
      : `Your turtle is facing ${directionName(curDir)} down an open path — move Forward closer to the Gem!`;
    return {
      command: 'F',
      action: 'append',
      headline: 'Hint: Add ⬆️ Forward!',
      why,
    };
  }

  // Turn Left ('L') or Turn Right ('R')
  const turnWord = nextCmd === 'L' ? 'Left' : 'Right';
  const targetDir = nextCmd === 'L' ? turnLeft(curDir) : turnRight(curDir);
  const aheadOutOfBounds =
    ahead.row < 0 ||
    ahead.row >= level.gridSize ||
    ahead.col < 0 ||
    ahead.col >= level.gridSize;
  const aheadBlockedByRock = !aheadOutOfBounds && rockSet.has(coordKey(ahead.row, ahead.col));

  let why: string;
  if (aheadBlockedByRock) {
    why = `A stone rock is blocking ${directionName(curDir)}, so turn ${turnWord} to face ${directionName(targetDir)} around it!`;
  } else if (aheadOutOfBounds) {
    why = `The edge of the board is ahead, so turn ${turnWord} to face ${directionName(targetDir)}!`;
  } else {
    const gemIsTargetDir =
      (targetDir === 'N' && level.gem.row < curRow) ||
      (targetDir === 'S' && level.gem.row > curRow) ||
      (targetDir === 'E' && level.gem.col > curCol) ||
      (targetDir === 'W' && level.gem.col < curCol);
    why = gemIsTargetDir
      ? `Your turtle is facing ${directionName(curDir)}, and the gem is ${directionName(targetDir)} — turn ${turnWord} first!`
      : `Your turtle is facing ${directionName(curDir)} — turn ${turnWord} to face ${directionName(targetDir)} toward the open path!`;
  }

  return {
    command: nextCmd,
    action: 'append',
    headline: `Hint: Add ${nextCmd === 'L' ? '↩️ Turn Left' : '↪️ Turn Right'}!`,
    why,
  };
}

/**
 * Returns a kid-friendly explanation string explaining WHY the next command (or bug fix) is needed.
 */
export function explainNextCommand(
  level: RobotTurtlesLevel,
  currentCommands: TurtleCommand[]
): string {
  return getNextHintDetails(level, currentCommands).why;
}

/**
 * 20 BFS-verified curated Robot Turtles levels across 4 progressive tiers (5 per tier).
 */
export const ROBOT_TURTLES_LEVELS: RobotTurtlesLevel[] = [
  // ==================== TIER 1: JUNIOR (4x4, 2-4 commands, Forward + Turn) ====================
  {
    id: 1,
    title: 'Level 1: Two Hops Up',
    difficulty: 'Junior',
    gridSize: 4,
    minCommands: 2,
    startRow: 3,
    startCol: 1,
    startDir: 'N',
    gem: { row: 1, col: 1 },
    rocks: [],
    ice: [],
    story: 'Walk straight ahead two squares to reach the Emerald Gem!',
  },
  {
    id: 2,
    title: 'Level 2: Sunny Meadow Walk',
    difficulty: 'Junior',
    gridSize: 4,
    minCommands: 3,
    startRow: 2,
    startCol: 0,
    startDir: 'E',
    gem: { row: 2, col: 3 },
    rocks: [],
    ice: [],
    story: 'Count three tiles East to collect the shiny jewel!',
  },
  {
    id: 3,
    title: 'Level 3: Right Turn Corner',
    difficulty: 'Junior',
    gridSize: 4,
    minCommands: 3,
    startRow: 2,
    startCol: 1,
    startDir: 'N',
    gem: { row: 1, col: 2 },
    rocks: [],
    ice: [],
    story: 'Hop forward once, turn Right, and hop onto the Gem!',
  },
  {
    id: 4,
    title: 'Level 4: Spin Left & Go',
    difficulty: 'Junior',
    gridSize: 4,
    minCommands: 3,
    startRow: 2,
    startCol: 2,
    startDir: 'E',
    gem: { row: 0, col: 2 },
    rocks: [],
    ice: [],
    story: 'Turn Left to face North, then march up to the Gem!',
  },
  {
    id: 5,
    title: 'Level 5: L-Shape Trail',
    difficulty: 'Junior',
    gridSize: 4,
    minCommands: 4,
    startRow: 3,
    startCol: 0,
    startDir: 'N',
    gem: { row: 1, col: 1 },
    rocks: [],
    ice: [],
    story: 'Walk up two steps, turn the corner, and grab the treasure!',
  },

  // ==================== TIER 2: BEGINNER (5x5, 4-6 commands, Rocks + Turns) ====================
  {
    id: 6,
    title: 'Level 6: Around the Boulder',
    difficulty: 'Beginner',
    gridSize: 5,
    minCommands: 4,
    startRow: 3,
    startCol: 2,
    startDir: 'N',
    gem: { row: 2, col: 3 },
    rocks: [{ row: 2, col: 2 }],
    ice: [],
    story: 'A big stone boulder blocks the road! Sidestep right to get around it.',
  },
  {
    id: 7,
    title: 'Level 7: Pebble Detour',
    difficulty: 'Beginner',
    gridSize: 5,
    minCommands: 5,
    startRow: 4,
    startCol: 1,
    startDir: 'N',
    gem: { row: 2, col: 2 },
    rocks: [
      { row: 2, col: 1 },
      { row: 2, col: 0 },
      { row: 3, col: 0 },
    ],
    ice: [],
    story: 'Steer around the rocky wall to reach the sparkling Gem!',
  },
  {
    id: 8,
    title: 'Level 8: Stone Archway',
    difficulty: 'Beginner',
    gridSize: 5,
    minCommands: 6,
    startRow: 1,
    startCol: 0,
    startDir: 'E',
    gem: { row: 2, col: 3 },
    rocks: [
      { row: 0, col: 2 },
      { row: 1, col: 2 },
      { row: 3, col: 2 },
      { row: 4, col: 2 },
    ],
    ice: [],
    story: 'Thread your Robot Turtle right through the narrow stone gate!',
  },
  {
    id: 9,
    title: 'Level 9: Zig-Zag Garden',
    difficulty: 'Beginner',
    gridSize: 5,
    minCommands: 5,
    startRow: 3,
    startCol: 0,
    startDir: 'E',
    gem: { row: 2, col: 2 },
    rocks: [
      { row: 2, col: 0 },
      { row: 3, col: 2 },
      { row: 1, col: 1 },
    ],
    ice: [],
    story: 'Zig-zag between the garden boulders without bumping!',
  },
  {
    id: 10,
    title: 'Level 10: Canyon Sweep',
    difficulty: 'Beginner',
    gridSize: 5,
    minCommands: 6,
    startRow: 4,
    startCol: 1,
    startDir: 'N',
    gem: { row: 2, col: 3 },
    rocks: [
      { row: 3, col: 1 },
      { row: 3, col: 2 },
      { row: 1, col: 3 },
    ],
    ice: [],
    story: 'Swing wide to the East and climb up the open canyon lane!',
  },

  // ==================== TIER 3: INTERMEDIATE (5x5, 5-8 commands, Ice Walls + Laser) ====================
  {
    id: 11,
    title: 'Level 11: First Laser Blast!',
    difficulty: 'Intermediate',
    gridSize: 5,
    minCommands: 5,
    startRow: 3,
    startCol: 1,
    startDir: 'E',
    gem: { row: 1, col: 2 },
    rocks: [
      { row: 2, col: 0 },
      { row: 2, col: 1 },
      { row: 2, col: 3 },
      { row: 2, col: 4 },
    ],
    ice: [{ row: 2, col: 2 }],
    story: 'Line up with the frozen Ice Wall and fire your 🔥 Laser to melt it!',
  },
  {
    id: 12,
    title: 'Level 12: Frozen Bridge',
    difficulty: 'Intermediate',
    gridSize: 5,
    minCommands: 6,
    startRow: 2,
    startCol: 0,
    startDir: 'N',
    gem: { row: 2, col: 4 },
    rocks: [
      { row: 0, col: 2 },
      { row: 1, col: 2 },
      { row: 3, col: 2 },
      { row: 4, col: 2 },
    ],
    ice: [{ row: 2, col: 2 }],
    story: 'Turn East, zap the icy doorway with your Laser, and march straight across!',
  },
  {
    id: 13,
    title: 'Level 13: Frosty Corner',
    difficulty: 'Intermediate',
    gridSize: 5,
    minCommands: 7,
    startRow: 4,
    startCol: 1,
    startDir: 'N',
    gem: { row: 1, col: 3 },
    rocks: [
      { row: 2, col: 0 },
      { row: 2, col: 2 },
      { row: 2, col: 3 },
      { row: 2, col: 4 },
    ],
    ice: [{ row: 2, col: 1 }],
    story: 'Melt through the icy wall, then turn East to claim the Gem!',
  },
  {
    id: 14,
    title: 'Level 14: Double Ice Melt',
    difficulty: 'Intermediate',
    gridSize: 5,
    minCommands: 8,
    startRow: 3,
    startCol: 0,
    startDir: 'N',
    gem: { row: 1, col: 3 },
    rocks: [
      { row: 2, col: 1 },
      { row: 2, col: 2 },
      { row: 2, col: 3 },
      { row: 2, col: 4 },
      { row: 0, col: 2 },
    ],
    ice: [
      { row: 2, col: 0 },
      { row: 1, col: 2 },
    ],
    story: 'Two frozen Ice Blocks guard this vault — zap them both with your Laser!',
  },
  {
    id: 15,
    title: 'Level 15: Glacier Keyhole',
    difficulty: 'Intermediate',
    gridSize: 5,
    minCommands: 8,
    startRow: 4,
    startCol: 4,
    startDir: 'W',
    gem: { row: 2, col: 1 },
    rocks: [
      { row: 3, col: 0 },
      { row: 3, col: 1 },
      { row: 3, col: 3 },
      { row: 3, col: 4 },
      { row: 1, col: 2 },
      { row: 2, col: 3 },
    ],
    ice: [{ row: 3, col: 2 }],
    story: 'Walk West, turn North to melt the glacier keyhole, and sneak left to the Gem!',
  },

  // ==================== TIER 4: ADVANCED (6x6, 7-11 commands, Rock + Ice Mazes) ====================
  {
    id: 16,
    title: 'Level 16: Crystal Tunnel',
    difficulty: 'Advanced',
    gridSize: 6,
    minCommands: 9,
    startRow: 5,
    startCol: 1,
    startDir: 'N',
    gem: { row: 2, col: 4 },
    rocks: [
      { row: 3, col: 0 },
      { row: 3, col: 2 },
      { row: 3, col: 3 },
      { row: 3, col: 4 },
      { row: 3, col: 5 },
      { row: 1, col: 1 },
      { row: 1, col: 2 },
      { row: 1, col: 3 },
      { row: 1, col: 4 },
    ],
    ice: [
      { row: 3, col: 1 },
      { row: 2, col: 3 },
    ],
    story: 'Blast into the stone tunnel and melt the second crystal wall inside!',
  },
  {
    id: 17,
    title: 'Level 17: Ice Keep Rampart',
    difficulty: 'Advanced',
    gridSize: 6,
    minCommands: 8,
    startRow: 5,
    startCol: 0,
    startDir: 'E',
    gem: { row: 3, col: 3 },
    rocks: [
      { row: 5, col: 3 },
      { row: 4, col: 0 },
      { row: 4, col: 1 },
      { row: 4, col: 3 },
      { row: 4, col: 4 },
      { row: 4, col: 5 },
      { row: 2, col: 2 },
    ],
    ice: [{ row: 4, col: 2 }],
    story: 'March to the fortress gate, melt the icy portcullis, and turn right to win!',
  },
  {
    id: 18,
    title: 'Level 18: Twin Ice Bridges',
    difficulty: 'Advanced',
    gridSize: 6,
    minCommands: 10,
    startRow: 0,
    startCol: 1,
    startDir: 'S',
    gem: { row: 4, col: 3 },
    rocks: [
      { row: 0, col: 2 },
      { row: 2, col: 2 },
      { row: 3, col: 2 },
      { row: 4, col: 2 },
      { row: 5, col: 2 },
      { row: 3, col: 4 },
      { row: 3, col: 5 },
    ],
    ice: [
      { row: 1, col: 2 },
      { row: 3, col: 3 },
    ],
    story: 'Cross two frozen chasms by aiming your Laser East and then South!',
  },
  {
    id: 19,
    title: 'Level 19: Spiral Ice Cavern',
    difficulty: 'Advanced',
    gridSize: 6,
    minCommands: 10,
    startRow: 5,
    startCol: 5,
    startDir: 'N',
    gem: { row: 1, col: 2 },
    rocks: [
      { row: 5, col: 4 },
      { row: 4, col: 4 },
      { row: 3, col: 4 },
      { row: 2, col: 4 },
      { row: 0, col: 5 },
      { row: 0, col: 4 },
      { row: 0, col: 3 },
      { row: 0, col: 2 },
      { row: 2, col: 2 },
      { row: 2, col: 3 },
    ],
    ice: [
      { row: 3, col: 5 },
      { row: 1, col: 3 },
    ],
    story: 'Climb the eastern cliff, zap through the ice, and spiral West to the treasure!',
  },
  {
    id: 20,
    title: 'Level 20: Grand Master Ruby!',
    difficulty: 'Advanced',
    gridSize: 6,
    minCommands: 11,
    startRow: 5,
    startCol: 0,
    startDir: 'N',
    gem: { row: 4, col: 2 },
    rocks: [
      { row: 5, col: 1 },
      { row: 4, col: 1 },
      { row: 3, col: 1 },
      { row: 1, col: 0 },
      { row: 1, col: 1 },
      { row: 1, col: 2 },
      { row: 1, col: 3 },
      { row: 2, col: 3 },
      { row: 3, col: 3 },
      { row: 4, col: 3 },
      { row: 5, col: 2 },
    ],
    ice: [
      { row: 3, col: 0 },
      { row: 3, col: 2 },
    ],
    story: 'The ultimate Robot Turtle U-turn maze! Melt both ice gates to claim victory!',
  },
];
