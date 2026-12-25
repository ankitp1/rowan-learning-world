/**
 * Robot Turtles: Early Coding & Debugging Engine, Simulator & BFS Optimal Solver
 * Designed for Rowan (age 5) on Chromecast TV Remote + iPad (including iOS 9.3.5 Safari).
 */

export type TurtleCommand = 'F' | 'L' | 'R' | 'LASER' | 'SWIM' | 'JUMP';
export type Direction = 'N' | 'E' | 'S' | 'W';
export type CellType = 'empty' | 'rock' | 'ice' | 'water' | 'crate' | 'bridge' | 'key' | 'gate' | 'gem';
export type RobotTurtlesDifficulty =
  | 'Junior'
  | 'Beginner'
  | 'Intermediate'
  | 'Advanced'
  | 'River'
  | 'Acrobat'
  | 'Adventure';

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
  water?: Coord[];
  crates?: Coord[];
  keyPos?: Coord;
  gate?: Coord;
  allowJump?: boolean;
  story: string;
}

export interface SimulationFrame {
  stepIndex: number;
  command: TurtleCommand;
  row: number;
  col: number;
  dir: Direction;
  remainingIce: Set<string>;
  crates: Set<string>;
  bridges: Set<string>;
  hasKey: boolean;
  gateOpen: boolean;
  isSwimming: boolean;
  status: 'ok' | 'bump' | 'won';
  bumpStepIndex?: number;
  bumpReason?:
    | 'rock'
    | 'ice'
    | 'wall'
    | 'water'
    | 'dry'
    | 'crate_blocked'
    | 'gate'
    | 'jump_blocked';
  bumpedCell?: Coord;
  meltedCell?: Coord;
  pushedCrate?: { from: Coord; to: Coord; madeBridge: boolean };
  collectedKeyAt?: Coord;
  swimPath?: Coord[];
  jumpArc?: {
    fromRow: number;
    fromCol: number;
    overRow: number;
    overCol: number;
    toRow: number;
    toCol: number;
  };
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
  { key: 'River', label: 'River Swim', badge: '🌊', color: '#22d3ee', range: '5×5 · Swim + Crates' },
  { key: 'Acrobat', label: 'Super Jump', badge: '🦘', color: '#e879f9', range: '5×5–6×6 · Jump + Keys' },
  { key: 'Adventure', label: 'Grand Quest', badge: '👑', color: '#facc15', range: '6×6 · All Powers!' },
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
    description: 'Walk 1 tile ahead (or push a crate!)',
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
  SWIM: {
    label: 'Swim',
    shortLabel: 'Swim',
    icon: '🌊',
    color: '#0284c7',
    description: 'Glide across a stretch of water',
  },
  JUMP: {
    label: 'Super Jump',
    shortLabel: 'Jump',
    icon: '🦘',
    color: '#db2777',
    description: 'Hop over 1 boulder, crate, or stream',
  },
};

export function coordKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function inBounds(gridSize: number, row: number, col: number): boolean {
  return row >= 0 && row < gridSize && col >= 0 && col < gridSize;
}

/**
 * Returns the exact set of commands enabled on a given level (for both UI palette & BFS solver).
 */
export function getAvailableCommands(level: RobotTurtlesLevel): TurtleCommand[] {
  const cmds: TurtleCommand[] = ['F', 'L', 'R'];
  if (level.ice.length > 0) {
    cmds.push('LASER');
  }
  if ((level.water?.length ?? 0) > 0) {
    cmds.push('SWIM');
  }
  if (level.allowJump) {
    cmds.push('JUMP');
  }
  return cmds;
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
 * Casts a heat-ray laser straight ahead from (row, col) in `dir` until the first solid obstacle or board edge.
 * Passes cleanly over grass, open water, floating bridges, keys, and open gates.
 */
export function castLaserRay(
  level: RobotTurtlesLevel,
  row: number,
  col: number,
  dir: Direction,
  iceSet: Set<string>,
  rockSet: Set<string>,
  crateSet: Set<string> = new Set(),
  gateOpen = true
): {
  toRow: number;
  toCol: number;
  meltedCell?: Coord;
  hitKind: 'ice' | 'rock' | 'crate' | 'gate' | 'gem' | 'edge';
} {
  let r = row;
  let c = col;
  const gateKey = level.gate ? coordKey(level.gate.row, level.gate.col) : null;
  while (true) {
    const next = stepInDirection(r, c, dir);
    if (!inBounds(level.gridSize, next.row, next.col)) {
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
    if (crateSet.has(key)) {
      return { toRow: next.row, toCol: next.col, hitKind: 'crate' };
    }
    if (gateKey === key && !gateOpen) {
      return { toRow: next.row, toCol: next.col, hitKind: 'gate' };
    }
    if (next.row === level.gem.row && next.col === level.gem.col) {
      return { toRow: next.row, toCol: next.col, hitKind: 'gem' };
    }
    r = next.row;
    c = next.col;
  }
}

export interface DynamicBoardState {
  ice: Set<string>;
  crates: Set<string>;
  bridges: Set<string>;
  hasKey: boolean;
}

export function getInitialBoardState(level: RobotTurtlesLevel): DynamicBoardState {
  return {
    ice: new Set<string>(level.ice.map((c) => coordKey(c.row, c.col))),
    crates: new Set<string>((level.crates ?? []).map((c) => coordKey(c.row, c.col))),
    bridges: new Set<string>(),
    hasKey: !level.keyPos,
  };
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

  const rockSet = new Set<string>(level.rocks.map((c) => coordKey(c.row, c.col)));
  const waterSet = new Set<string>((level.water ?? []).map((c) => coordKey(c.row, c.col)));
  const keyTarget = level.keyPos ? coordKey(level.keyPos.row, level.keyPos.col) : null;
  const gateTarget = level.gate ? coordKey(level.gate.row, level.gate.col) : null;

  let iceSet = new Set<string>(level.ice.map((c) => coordKey(c.row, c.col)));
  let crateSet = new Set<string>((level.crates ?? []).map((c) => coordKey(c.row, c.col)));
  let bridgeSet = new Set<string>();
  let hasKey = !level.keyPos;

  const isOpenWater = (key: string, bridges: Set<string>) =>
    waterSet.has(key) && !bridges.has(key);

  const isGateLocked = (key: string, keyOwned: boolean) =>
    gateTarget !== null && gateTarget === key && !keyOwned;

  for (let i = 0; i < commands.length; i++) {
    const cmd = commands[i];
    const nextIce = new Set<string>(iceSet);
    const nextCrates = new Set<string>(crateSet);
    const nextBridges = new Set<string>(bridgeSet);
    let nextHasKey = hasKey;

    const makeBaseFrame = (overrides: Partial<SimulationFrame>): SimulationFrame => {
      const finalRow = overrides.row ?? row;
      const finalCol = overrides.col ?? col;
      const finalBridges = overrides.bridges ?? nextBridges;
      const finalHasKey = overrides.hasKey ?? nextHasKey;
      return {
        stepIndex: i,
        command: cmd,
        row: finalRow,
        col: finalCol,
        dir: overrides.dir ?? dir,
        remainingIce: overrides.remainingIce ?? nextIce,
        crates: overrides.crates ?? nextCrates,
        bridges: finalBridges,
        hasKey: finalHasKey,
        gateOpen: !gateTarget || finalHasKey,
        isSwimming: overrides.isSwimming ?? isOpenWater(coordKey(finalRow, finalCol), finalBridges),
        status: 'ok',
        explanation: '',
        ...overrides,
      };
    };

    if (cmd === 'L') {
      dir = turnLeft(dir);
      frames.push(
        makeBaseFrame({
          dir,
          explanation: `Step ${i + 1}: Turned Left to face ${directionName(dir)}.`,
        })
      );
    } else if (cmd === 'R') {
      dir = turnRight(dir);
      frames.push(
        makeBaseFrame({
          dir,
          explanation: `Step ${i + 1}: Turned Right to face ${directionName(dir)}.`,
        })
      );
    } else if (cmd === 'LASER') {
      const gateOpenNow = !gateTarget || nextHasKey;
      const ray = castLaserRay(level, row, col, dir, nextIce, rockSet, nextCrates, gateOpenNow);
      let explanation = `Step ${i + 1}: Fired Laser beam, but there was no ice ahead to melt!`;
      if (ray.meltedCell) {
        nextIce.delete(coordKey(ray.meltedCell.row, ray.meltedCell.col));
        explanation = `Step ${i + 1}: ZAP! Fired Laser and melted the Ice Wall!`;
      } else if (ray.hitKind === 'rock') {
        explanation = `Step ${i + 1}: Laser bounced off the tough stone boulder!`;
      } else if (ray.hitKind === 'crate') {
        explanation = `Step ${i + 1}: Laser warmed the Wooden Crate — walk Forward to push it!`;
      } else if (ray.hitKind === 'gate') {
        explanation = `Step ${i + 1}: Laser sparked off the locked Treasure Gate! Grab the 🗝️ Key first!`;
      } else if (ray.hitKind === 'gem') {
        explanation = `Step ${i + 1}: Laser made the Gem sparkle! Move ahead to pick it up!`;
      }
      iceSet = nextIce;
      frames.push(
        makeBaseFrame({
          meltedCell: ray.meltedCell,
          laserBeam: {
            fromRow: row,
            fromCol: col,
            toRow: ray.toRow,
            toCol: ray.toCol,
          },
          explanation,
        })
      );
    } else if (cmd === 'F') {
      const next = stepInDirection(row, col, dir);
      if (!inBounds(level.gridSize, next.row, next.col)) {
        frames.push(
          makeBaseFrame({
            status: 'bump',
            bumpStepIndex: i,
            bumpReason: 'wall',
            bumpedCell: next,
            explanation: `Step ${i + 1}: Bonk! Bumped into the edge of the board!`,
          })
        );
        break;
      }

      const nextKey = coordKey(next.row, next.col);
      if (rockSet.has(nextKey)) {
        frames.push(
          makeBaseFrame({
            status: 'bump',
            bumpStepIndex: i,
            bumpReason: 'rock',
            bumpedCell: next,
            explanation: `Step ${i + 1}: Bonk! Bumped into a stone rock!`,
          })
        );
        break;
      }
      if (nextIce.has(nextKey)) {
        frames.push(
          makeBaseFrame({
            status: 'bump',
            bumpStepIndex: i,
            bumpReason: 'ice',
            bumpedCell: next,
            explanation: `Step ${i + 1}: Brrr! Bumped into a frozen Ice Wall! Use Laser 🔥 first!`,
          })
        );
        break;
      }
      if (isGateLocked(nextKey, nextHasKey)) {
        frames.push(
          makeBaseFrame({
            status: 'bump',
            bumpStepIndex: i,
            bumpReason: 'gate',
            bumpedCell: next,
            explanation: `Step ${i + 1}: Locked! Grab the shiny 🗝️ Golden Key first to open the Treasure Gate!`,
          })
        );
        break;
      }

      // Check for Pushable Wooden Crate!
      let pushedCrate: SimulationFrame['pushedCrate'];
      if (nextCrates.has(nextKey)) {
        const beyond = stepInDirection(next.row, next.col, dir);
        if (!inBounds(level.gridSize, beyond.row, beyond.col)) {
          frames.push(
            makeBaseFrame({
              status: 'bump',
              bumpStepIndex: i,
              bumpReason: 'crate_blocked',
              bumpedCell: beyond,
              explanation: `Step ${i + 1}: Bonk! Can't push the Wooden Crate off the edge of the board!`,
            })
          );
          break;
        }
        const beyondKey = coordKey(beyond.row, beyond.col);
        const beyondIsGem = beyond.row === level.gem.row && beyond.col === level.gem.col;
        const beyondIsKeyOnLand =
          !nextHasKey && keyTarget === beyondKey && !isOpenWater(beyondKey, nextBridges);

        if (
          rockSet.has(beyondKey) ||
          nextIce.has(beyondKey) ||
          nextCrates.has(beyondKey) ||
          isGateLocked(beyondKey, nextHasKey) ||
          beyondIsGem ||
          beyondIsKeyOnLand
        ) {
          frames.push(
            makeBaseFrame({
              status: 'bump',
              bumpStepIndex: i,
              bumpReason: 'crate_blocked',
              bumpedCell: beyond,
              explanation: `Step ${i + 1}: Bonk! Something is blocking the Wooden Crate from sliding!`,
            })
          );
          break;
        }

        nextCrates.delete(nextKey);
        if (isOpenWater(beyondKey, nextBridges)) {
          nextBridges.add(beyondKey);
          pushedCrate = { from: next, to: beyond, madeBridge: true };
        } else {
          nextCrates.add(beyondKey);
          pushedCrate = { from: next, to: beyond, madeBridge: false };
        }
      } else if (isOpenWater(nextKey, nextBridges)) {
        frames.push(
          makeBaseFrame({
            status: 'bump',
            bumpStepIndex: i,
            bumpReason: 'water',
            bumpedCell: next,
            explanation: `Step ${i + 1}: Splash! Deep water ahead — use 🌊 Swim to glide across (or push a 📦 Crate in)!`,
          })
        );
        break;
      }

      row = next.row;
      col = next.col;
      let collectedKeyAt: Coord | undefined;
      if (!nextHasKey && keyTarget === nextKey) {
        nextHasKey = true;
        collectedKeyAt = { row, col };
      }

      crateSet = nextCrates;
      bridgeSet = nextBridges;
      hasKey = nextHasKey;

      const reachedGem = row === level.gem.row && col === level.gem.col;
      let explanation = `Step ${i + 1}: Walked forward 1 tile ${directionName(dir)}.`;
      if (reachedGem) {
        explanation = `Step ${i + 1}: Hooray! Reached the sparkling Emerald Gem!`;
      } else if (pushedCrate?.madeBridge) {
        explanation = `Step ${i + 1}: Splash! Pushed the 📦 Crate into the water to build a Floating Bridge!`;
      } else if (pushedCrate) {
        explanation = `Step ${i + 1}: Pushed the 📦 Wooden Crate ahead 1 tile!`;
      } else if (collectedKeyAt) {
        explanation = `Step ${i + 1}: Grabbed the 🗝️ Golden Key! Click-clack — the Treasure Gate unlocked!`;
      }

      frames.push(
        makeBaseFrame({
          row,
          col,
          pushedCrate,
          collectedKeyAt,
          status: reachedGem ? 'won' : 'ok',
          explanation,
        })
      );
      if (reachedGem) {
        break;
      }
    } else if (cmd === 'SWIM') {
      const first = stepInDirection(row, col, dir);
      if (!inBounds(level.gridSize, first.row, first.col)) {
        frames.push(
          makeBaseFrame({
            status: 'bump',
            bumpStepIndex: i,
            bumpReason: 'wall',
            bumpedCell: first,
            explanation: `Step ${i + 1}: Bonk! Can't swim off the edge of the board!`,
          })
        );
        break;
      }

      const firstKey = coordKey(first.row, first.col);
      if (!isOpenWater(firstKey, nextBridges)) {
        frames.push(
          makeBaseFrame({
            status: 'bump',
            bumpStepIndex: i,
            bumpReason: 'dry',
            bumpedCell: first,
            explanation: `Step ${i + 1}: Oops! No open water right ahead — use ⬆️ Forward on dry land or bridges!`,
          })
        );
        break;
      }

      // Glide straight across all consecutive open water tiles until reaching land or a solid obstacle!
      const swimPath: Coord[] = [{ row, col }];
      let cur = first;
      let collectedKeyAt: Coord | undefined;
      let reachedGem = false;

      while (true) {
        swimPath.push({ row: cur.row, col: cur.col });
        const curKey = coordKey(cur.row, cur.col);
        if (!nextHasKey && keyTarget === curKey) {
          nextHasKey = true;
          collectedKeyAt = { row: cur.row, col: cur.col };
        }
        if (cur.row === level.gem.row && cur.col === level.gem.col) {
          reachedGem = true;
          break;
        }

        const after = stepInDirection(cur.row, cur.col, dir);
        if (!inBounds(level.gridSize, after.row, after.col)) {
          // Stop floating at edge of river
          break;
        }
        const afterKey = coordKey(after.row, after.col);
        if (isOpenWater(afterKey, nextBridges)) {
          // Keep gliding across consecutive water!
          cur = after;
          continue;
        }
        if (
          rockSet.has(afterKey) ||
          nextIce.has(afterKey) ||
          nextCrates.has(afterKey) ||
          isGateLocked(afterKey, nextHasKey)
        ) {
          // Stop floating in the water right before the boulder / ice / crate / locked gate!
          break;
        }

        // Walkable shore / floating bridge / open gate / gem reached! Climb right onto it!
        cur = after;
        swimPath.push({ row: cur.row, col: cur.col });
        if (!nextHasKey && keyTarget === afterKey) {
          nextHasKey = true;
          collectedKeyAt = { row: cur.row, col: cur.col };
        }
        if (cur.row === level.gem.row && cur.col === level.gem.col) {
          reachedGem = true;
        }
        break;
      }

      row = cur.row;
      col = cur.col;
      hasKey = nextHasKey;
      const endedInWater = isOpenWater(coordKey(row, col), nextBridges);

      let explanation = endedInWater
        ? `Step ${i + 1}: Swam ${directionName(dir)} through the river and stopped at the bend!`
        : `Step ${i + 1}: Glided across the sparkling water onto the ${directionName(dir)} shore!`;
      if (collectedKeyAt && !reachedGem) {
        explanation = `Step ${i + 1}: Swam across the water and scooped up the 🗝️ Golden Key! Gate unlocked!`;
      } else if (reachedGem) {
        explanation = `Step ${i + 1}: Splash-hooray! Glided across the water to claim the Emerald Gem!`;
      }

      frames.push(
        makeBaseFrame({
          row,
          col,
          swimPath,
          collectedKeyAt,
          isSwimming: endedInWater,
          status: reachedGem ? 'won' : 'ok',
          explanation,
        })
      );
      if (reachedGem) {
        break;
      }
    } else if (cmd === 'JUMP') {
      const mid = stepInDirection(row, col, dir);
      const dest = stepInDirection(mid.row, mid.col, dir);
      if (!inBounds(level.gridSize, mid.row, mid.col) || !inBounds(level.gridSize, dest.row, dest.col)) {
        frames.push(
          makeBaseFrame({
            status: 'bump',
            bumpStepIndex: i,
            bumpReason: 'wall',
            bumpedCell: !inBounds(level.gridSize, mid.row, mid.col) ? mid : dest,
            explanation: `Step ${i + 1}: Bonk! Not enough room ahead for a 2-tile 🦘 Super Jump!`,
          })
        );
        break;
      }

      const midKey = coordKey(mid.row, mid.col);
      // Tall Ice Walls and Locked Gates cannot be vaulted over!
      if (nextIce.has(midKey)) {
        frames.push(
          makeBaseFrame({
            status: 'bump',
            bumpStepIndex: i,
            bumpReason: 'ice',
            bumpedCell: mid,
            explanation: `Step ${i + 1}: Brrr! That tall Ice Wall is too high to jump over — melt it with 🔥 Laser!`,
          })
        );
        break;
      }
      if (isGateLocked(midKey, nextHasKey)) {
        frames.push(
          makeBaseFrame({
            status: 'bump',
            bumpStepIndex: i,
            bumpReason: 'gate',
            bumpedCell: mid,
            explanation: `Step ${i + 1}: Bonk! Can't jump over the locked Treasure Gate — grab the 🗝️ Key first!`,
          })
        );
        break;
      }

      const destKey = coordKey(dest.row, dest.col);
      if (rockSet.has(destKey)) {
        frames.push(
          makeBaseFrame({
            status: 'bump',
            bumpStepIndex: i,
            bumpReason: 'rock',
            bumpedCell: dest,
            explanation: `Step ${i + 1}: Bonk! Can't land a Super Jump on top of a stone boulder!`,
          })
        );
        break;
      }
      if (nextIce.has(destKey)) {
        frames.push(
          makeBaseFrame({
            status: 'bump',
            bumpStepIndex: i,
            bumpReason: 'ice',
            bumpedCell: dest,
            explanation: `Step ${i + 1}: Brrr! Can't land a Super Jump on a frozen Ice Wall!`,
          })
        );
        break;
      }
      if (nextCrates.has(destKey)) {
        frames.push(
          makeBaseFrame({
            status: 'bump',
            bumpStepIndex: i,
            bumpReason: 'jump_blocked',
            bumpedCell: dest,
            explanation: `Step ${i + 1}: Bonk! Can't land on top of a Wooden Crate!`,
          })
        );
        break;
      }
      if (isGateLocked(destKey, nextHasKey)) {
        frames.push(
          makeBaseFrame({
            status: 'bump',
            bumpStepIndex: i,
            bumpReason: 'gate',
            bumpedCell: dest,
            explanation: `Step ${i + 1}: Locked! Grab the 🗝️ Golden Key before jumping into the Treasure Gate!`,
          })
        );
        break;
      }
      if (isOpenWater(destKey, nextBridges)) {
        frames.push(
          makeBaseFrame({
            status: 'bump',
            bumpStepIndex: i,
            bumpReason: 'water',
            bumpedCell: dest,
            explanation: `Step ${i + 1}: Splash! Super Jump landed in deep water — jump onto dry land or use 🌊 Swim!`,
          })
        );
        break;
      }

      const prevRow = row;
      const prevCol = col;
      row = dest.row;
      col = dest.col;
      let collectedKeyAt: Coord | undefined;
      if (!nextHasKey && keyTarget === destKey) {
        nextHasKey = true;
        collectedKeyAt = { row, col };
      }
      hasKey = nextHasKey;

      const reachedGem = row === level.gem.row && col === level.gem.col;
      let explanation = `Step ${i + 1}: Boing! Super Jumped 2 tiles ${directionName(dir)}!`;
      if (reachedGem) {
        explanation = `Step ${i + 1}: Super Jump victory! Landed right on the sparkling Gem!`;
      } else if (collectedKeyAt) {
        explanation = `Step ${i + 1}: Boing! Leaped right onto the 🗝️ Golden Key and unlocked the Gate!`;
      }

      frames.push(
        makeBaseFrame({
          row,
          col,
          collectedKeyAt,
          jumpArc: {
            fromRow: prevRow,
            fromCol: prevCol,
            overRow: mid.row,
            overCol: mid.col,
            toRow: dest.row,
            toCol: dest.col,
          },
          status: reachedGem ? 'won' : 'ok',
          explanation,
        })
      );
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
  state: DynamicBoardState
): string {
  const sortedIce = Array.from(state.ice).sort().join(';');
  const sortedCrates = Array.from(state.crates).sort().join(';');
  const sortedBridges = Array.from(state.bridges).sort().join(';');
  return `${row},${col},${dir}|${sortedIce}|${sortedCrates}|${sortedBridges}|${state.hasKey ? '1' : '0'}`;
}

/**
 * Shortest-path BFS solver from any arbitrary turtle & board state.
 */
export function solveFromState(
  level: RobotTurtlesLevel,
  startRow: number,
  startCol: number,
  startDir: Direction,
  initialIceOrState: Set<string> | DynamicBoardState
): TurtleCommand[] | null {
  if (startRow === level.gem.row && startCol === level.gem.col) {
    return [];
  }

  const initialState: DynamicBoardState =
    initialIceOrState instanceof Set
      ? {
          ...getInitialBoardState(level),
          ice: new Set<string>(initialIceOrState),
        }
      : {
          ice: new Set<string>(initialIceOrState.ice),
          crates: new Set<string>(initialIceOrState.crates),
          bridges: new Set<string>(initialIceOrState.bridges),
          hasKey: initialIceOrState.hasKey,
        };

  const available = getAvailableCommands(level);
  const canLaser = available.indexOf('LASER') !== -1;
  const canSwim = available.indexOf('SWIM') !== -1;
  const canJump = available.indexOf('JUMP') !== -1;

  const rockSet = new Set<string>(level.rocks.map((c) => coordKey(c.row, c.col)));
  const waterSet = new Set<string>((level.water ?? []).map((c) => coordKey(c.row, c.col)));
  const keyTarget = level.keyPos ? coordKey(level.keyPos.row, level.keyPos.col) : null;
  const gateTarget = level.gate ? coordKey(level.gate.row, level.gate.col) : null;

  const isOpenWater = (key: string, bridges: Set<string>) =>
    waterSet.has(key) && !bridges.has(key);

  const isGateLocked = (key: string, keyOwned: boolean) =>
    gateTarget !== null && gateTarget === key && !keyOwned;

  interface QueueNode {
    row: number;
    col: number;
    dir: Direction;
    state: DynamicBoardState;
    path: TurtleCommand[];
  }

  const visited = new Set<string>();
  visited.add(serializeTurtleState(startRow, startCol, startDir, initialState));

  const queue: QueueNode[] = [
    {
      row: startRow,
      col: startCol,
      dir: startDir,
      state: initialState,
      path: [],
    },
  ];

  let head = 0;
  let iterations = 0;
  const maxIterations = 120000;

  while (head < queue.length && iterations++ < maxIterations) {
    const curr = queue[head++];
    const { ice, crates, bridges, hasKey } = curr.state;

    // 1. Try Forward ('F') — walk 1 tile OR push crate!
    const nextPos = stepInDirection(curr.row, curr.col, curr.dir);
    if (inBounds(level.gridSize, nextPos.row, nextPos.col)) {
      const nextKey = coordKey(nextPos.row, nextPos.col);
      if (
        !rockSet.has(nextKey) &&
        !ice.has(nextKey) &&
        !isGateLocked(nextKey, hasKey)
      ) {
        if (crates.has(nextKey)) {
          const beyond = stepInDirection(nextPos.row, nextPos.col, curr.dir);
          if (inBounds(level.gridSize, beyond.row, beyond.col)) {
            const beyondKey = coordKey(beyond.row, beyond.col);
            const beyondIsGem = beyond.row === level.gem.row && beyond.col === level.gem.col;
            const beyondIsKeyOnLand =
              !hasKey && keyTarget === beyondKey && !isOpenWater(beyondKey, bridges);

            if (
              !rockSet.has(beyondKey) &&
              !ice.has(beyondKey) &&
              !crates.has(beyondKey) &&
              !isGateLocked(beyondKey, hasKey) &&
              !beyondIsGem &&
              !beyondIsKeyOnLand
            ) {
              const nextCrates = new Set<string>(crates);
              const nextBridges = new Set<string>(bridges);
              nextCrates.delete(nextKey);
              if (isOpenWater(beyondKey, bridges)) {
                nextBridges.add(beyondKey);
              } else {
                nextCrates.add(beyondKey);
              }
              const nextHasKey = hasKey || keyTarget === nextKey;
              const nextPath: TurtleCommand[] = [...curr.path, 'F'];
              if (nextPos.row === level.gem.row && nextPos.col === level.gem.col) {
                return nextPath;
              }
              const nextState: DynamicBoardState = {
                ice,
                crates: nextCrates,
                bridges: nextBridges,
                hasKey: nextHasKey,
              };
              const sKey = serializeTurtleState(nextPos.row, nextPos.col, curr.dir, nextState);
              if (!visited.has(sKey)) {
                visited.add(sKey);
                queue.push({
                  row: nextPos.row,
                  col: nextPos.col,
                  dir: curr.dir,
                  state: nextState,
                  path: nextPath,
                });
              }
            }
          }
        } else if (!isOpenWater(nextKey, bridges)) {
          const nextHasKey = hasKey || keyTarget === nextKey;
          const nextPath: TurtleCommand[] = [...curr.path, 'F'];
          if (nextPos.row === level.gem.row && nextPos.col === level.gem.col) {
            return nextPath;
          }
          const nextState: DynamicBoardState =
            nextHasKey === hasKey
              ? curr.state
              : { ice, crates, bridges, hasKey: nextHasKey };
          const sKey = serializeTurtleState(nextPos.row, nextPos.col, curr.dir, nextState);
          if (!visited.has(sKey)) {
            visited.add(sKey);
            queue.push({
              row: nextPos.row,
              col: nextPos.col,
              dir: curr.dir,
              state: nextState,
              path: nextPath,
            });
          }
        }
      }
    }

    // 2. Try Swim ('SWIM') — glide across consecutive open water tiles!
    if (canSwim) {
      const first = stepInDirection(curr.row, curr.col, curr.dir);
      if (
        inBounds(level.gridSize, first.row, first.col) &&
        isOpenWater(coordKey(first.row, first.col), bridges)
      ) {
        let cur = first;
        let nextHasKey = hasKey;
        let wonSwim = false;

        while (true) {
          const curKey = coordKey(cur.row, cur.col);
          if (!nextHasKey && keyTarget === curKey) {
            nextHasKey = true;
          }
          if (cur.row === level.gem.row && cur.col === level.gem.col) {
            wonSwim = true;
            break;
          }
          const after = stepInDirection(cur.row, cur.col, curr.dir);
          if (!inBounds(level.gridSize, after.row, after.col)) {
            break;
          }
          const afterKey = coordKey(after.row, after.col);
          if (isOpenWater(afterKey, bridges)) {
            cur = after;
            continue;
          }
          if (
            rockSet.has(afterKey) ||
            ice.has(afterKey) ||
            crates.has(afterKey) ||
            isGateLocked(afterKey, nextHasKey)
          ) {
            break;
          }
          cur = after;
          if (!nextHasKey && keyTarget === afterKey) {
            nextHasKey = true;
          }
          if (cur.row === level.gem.row && cur.col === level.gem.col) {
            wonSwim = true;
          }
          break;
        }

        const swimPathCmds: TurtleCommand[] = [...curr.path, 'SWIM'];
        if (wonSwim) {
          return swimPathCmds;
        }
        const nextState: DynamicBoardState =
          nextHasKey === hasKey
            ? curr.state
            : { ice, crates, bridges, hasKey: nextHasKey };
        const swimKey = serializeTurtleState(cur.row, cur.col, curr.dir, nextState);
        if (!visited.has(swimKey)) {
          visited.add(swimKey);
          queue.push({
            row: cur.row,
            col: cur.col,
            dir: curr.dir,
            state: nextState,
            path: swimPathCmds,
          });
        }
      }
    }

    // 3. Try Super Jump ('JUMP') — hop over 1 non-tall tile onto walkable land/bridge!
    if (canJump) {
      const mid = stepInDirection(curr.row, curr.col, curr.dir);
      const dest = stepInDirection(mid.row, mid.col, curr.dir);
      if (
        inBounds(level.gridSize, mid.row, mid.col) &&
        inBounds(level.gridSize, dest.row, dest.col)
      ) {
        const midKey = coordKey(mid.row, mid.col);
        const destKey = coordKey(dest.row, dest.col);
        if (
          !ice.has(midKey) &&
          !isGateLocked(midKey, hasKey) &&
          !rockSet.has(destKey) &&
          !ice.has(destKey) &&
          !crates.has(destKey) &&
          !isGateLocked(destKey, hasKey) &&
          !isOpenWater(destKey, bridges)
        ) {
          const nextHasKey = hasKey || keyTarget === destKey;
          const jumpCmds: TurtleCommand[] = [...curr.path, 'JUMP'];
          if (dest.row === level.gem.row && dest.col === level.gem.col) {
            return jumpCmds;
          }
          const nextState: DynamicBoardState =
            nextHasKey === hasKey
              ? curr.state
              : { ice, crates, bridges, hasKey: nextHasKey };
          const jKey = serializeTurtleState(dest.row, dest.col, curr.dir, nextState);
          if (!visited.has(jKey)) {
            visited.add(jKey);
            queue.push({
              row: dest.row,
              col: dest.col,
              dir: curr.dir,
              state: nextState,
              path: jumpCmds,
            });
          }
        }
      }
    }

    // 4. Try Turn Left ('L')
    const leftDir = turnLeft(curr.dir);
    const leftKey = serializeTurtleState(curr.row, curr.col, leftDir, curr.state);
    if (!visited.has(leftKey)) {
      visited.add(leftKey);
      queue.push({
        row: curr.row,
        col: curr.col,
        dir: leftDir,
        state: curr.state,
        path: [...curr.path, 'L'],
      });
    }

    // 5. Try Turn Right ('R')
    const rightDir = turnRight(curr.dir);
    const rightKey = serializeTurtleState(curr.row, curr.col, rightDir, curr.state);
    if (!visited.has(rightKey)) {
      visited.add(rightKey);
      queue.push({
        row: curr.row,
        col: curr.col,
        dir: rightDir,
        state: curr.state,
        path: [...curr.path, 'R'],
      });
    }

    // 6. Try Laser ('LASER') — only changes board state when an Ice Wall is melted
    if (canLaser && ice.size > 0) {
      const gateOpenNow = !gateTarget || hasKey;
      const ray = castLaserRay(level, curr.row, curr.col, curr.dir, ice, rockSet, crates, gateOpenNow);
      if (ray.meltedCell) {
        const meltedIce = new Set<string>(ice);
        meltedIce.delete(coordKey(ray.meltedCell.row, ray.meltedCell.col));
        const nextState: DynamicBoardState = {
          ice: meltedIce,
          crates,
          bridges,
          hasKey,
        };
        const laserKey = serializeTurtleState(curr.row, curr.col, curr.dir, nextState);
        if (!visited.has(laserKey)) {
          visited.add(laserKey);
          queue.push({
            row: curr.row,
            col: curr.col,
            dir: curr.dir,
            state: nextState,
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
  return solveFromState(
    level,
    level.startRow,
    level.startCol,
    level.startDir,
    getInitialBoardState(level)
  );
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
      why = `Step ${stepNum} bumped into an Ice Block! Fire the 🔥 Laser before moving, or delete Step ${stepNum}.`;
    } else if (lastFrame.bumpReason === 'wall') {
      why = `Step ${stepNum} hit the edge of the board! Tap Undo or delete Step ${stepNum}.`;
    } else if (lastFrame.bumpReason === 'water') {
      why = `Step ${stepNum} splashed into deep water! Use 🌊 Swim to glide across (or push a 📦 Crate in), or delete Step ${stepNum}.`;
    } else if (lastFrame.bumpReason === 'dry') {
      why = `Step ${stepNum} tried to 🌊 Swim on dry ground! Use ⬆️ Forward on grass or bridges, or delete Step ${stepNum}.`;
    } else if (lastFrame.bumpReason === 'crate_blocked') {
      why = `Step ${stepNum} jammed a 📦 Wooden Crate into an obstacle! Delete Step ${stepNum} and try another angle.`;
    } else if (lastFrame.bumpReason === 'gate') {
      why = `Step ${stepNum} hit the locked 🔒 Treasure Gate! Collect the shiny 🗝️ Golden Key first, or delete Step ${stepNum}.`;
    } else if (lastFrame.bumpReason === 'jump_blocked') {
      why = `Step ${stepNum} couldn't land the 🦘 Super Jump! Make sure the tile 2 steps ahead is clear land.`;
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
  const curState: DynamicBoardState = lastFrame
    ? {
        ice: lastFrame.remainingIce,
        crates: lastFrame.crates,
        bridges: lastFrame.bridges,
        hasKey: lastFrame.hasKey,
      }
    : getInitialBoardState(level);

  const rest = solveFromState(level, curRow, curCol, curDir, curState);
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
  const waterSet = new Set<string>((level.water ?? []).map((c) => coordKey(c.row, c.col)));
  const ahead = stepInDirection(curRow, curCol, curDir);
  const aheadKey = coordKey(ahead.row, ahead.col);

  if (nextCmd === 'LASER') {
    const isAdjacentIce = curState.ice.has(aheadKey);
    const why = isAdjacentIce
      ? 'An Ice Block is right in front of your nose! Fire the 🔥 Laser to melt it!'
      : 'An Ice Block is straight ahead in your lane! Fire the 🔥 Laser beam to clear the path!';
    return {
      command: 'LASER',
      action: 'append',
      headline: 'Hint: Add 🔥 Laser!',
      why,
    };
  }

  if (nextCmd === 'SWIM') {
    const keyIsAheadInWater =
      !curState.hasKey &&
      level.keyPos !== undefined &&
      ((level.keyPos.row === curRow && (curDir === 'E' || curDir === 'W')) ||
        (level.keyPos.col === curCol && (curDir === 'N' || curDir === 'S')));
    const why = keyIsAheadInWater
      ? 'Sparkling river water is ahead with the 🗝️ Golden Key! Use 🌊 Swim to glide across and scoop it up!'
      : 'Deep blue water is right ahead! Use 🌊 Swim to glide straight across the river!';
    return {
      command: 'SWIM',
      action: 'append',
      headline: 'Hint: Add 🌊 Swim!',
      why,
    };
  }

  if (nextCmd === 'JUMP') {
    const landing = stepInDirection(ahead.row, ahead.col, curDir);
    const landsOnKey =
      !curState.hasKey &&
      level.keyPos !== undefined &&
      landing.row === level.keyPos.row &&
      landing.col === level.keyPos.col;
    const landsOnGem = landing.row === level.gem.row && landing.col === level.gem.col;
    let why = `Use 🦘 Super Jump to leap 2 squares ${directionName(curDir)}!`;
    if (landsOnGem) {
      why = 'Use 🦘 Super Jump to vault right over the obstacle and land on the Emerald Gem!';
    } else if (landsOnKey) {
      why = 'Use 🦘 Super Jump to leap over the hurdle and land right on the 🗝️ Golden Key!';
    } else if (rockSet.has(aheadKey)) {
      why = 'A low stone boulder blocks the trail — use 🦘 Super Jump to hop right over it!';
    } else if (waterSet.has(aheadKey) && !curState.bridges.has(aheadKey)) {
      why = 'A narrow creek is ahead — use 🦘 Super Jump to leap right over the water!';
    } else if (curState.crates.has(aheadKey)) {
      why = 'Hop right over the 📦 Wooden Crate with 🦘 Super Jump!';
    }
    return {
      command: 'JUMP',
      action: 'append',
      headline: 'Hint: Add 🦘 Super Jump!',
      why,
    };
  }

  if (nextCmd === 'F') {
    const isGemNext = ahead.row === level.gem.row && ahead.col === level.gem.col;
    const isKeyNext =
      !curState.hasKey &&
      level.keyPos !== undefined &&
      ahead.row === level.keyPos.row &&
      ahead.col === level.keyPos.col;
    const isCrateNext = curState.crates.has(aheadKey);
    const beyond = stepInDirection(ahead.row, ahead.col, curDir);
    const beyondKey = coordKey(beyond.row, beyond.col);
    const pushesCrateIntoWater =
      isCrateNext && waterSet.has(beyondKey) && !curState.bridges.has(beyondKey);

    let why = `Your turtle is facing ${directionName(curDir)} down an open path — move Forward!`;
    if (isGemNext) {
      why = 'The sparkling Gem is right in front of your turtle! Move Forward 1 step to grab it!';
    } else if (pushesCrateIntoWater) {
      why = 'A 📦 Wooden Crate sits at the riverbank! Move Forward to push it into the water and build a Floating Bridge!';
    } else if (isCrateNext) {
      why = 'Move Forward to push the 📦 Wooden Crate ahead 1 tile!';
    } else if (isKeyNext) {
      why = 'The shiny 🗝️ Golden Key is right ahead! Move Forward 1 step to unlock the Treasure Gate!';
    }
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
  const aheadOutOfBounds = !inBounds(level.gridSize, ahead.row, ahead.col);
  const aheadBlockedByRock = !aheadOutOfBounds && rockSet.has(aheadKey);
  const goalCoord = !curState.hasKey && level.keyPos ? level.keyPos : level.gem;
  const goalName = !curState.hasKey && level.keyPos ? '🗝️ Golden Key' : 'Gem';

  let why: string;
  if (aheadBlockedByRock) {
    why = `A stone rock is blocking ${directionName(curDir)}, so turn ${turnWord} to face ${directionName(targetDir)}!`;
  } else if (aheadOutOfBounds) {
    why = `The edge of the board is ahead, so turn ${turnWord} to face ${directionName(targetDir)}!`;
  } else {
    const goalIsTargetDir =
      (targetDir === 'N' && goalCoord.row < curRow) ||
      (targetDir === 'S' && goalCoord.row > curRow) ||
      (targetDir === 'E' && goalCoord.col > curCol) ||
      (targetDir === 'W' && goalCoord.col < curCol);
    why = goalIsTargetDir
      ? `Your turtle is facing ${directionName(curDir)}, and the ${goalName} is ${directionName(targetDir)} — turn ${turnWord} first!`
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
 * 35 BFS-verified curated Robot Turtles levels across 7 progressive & themed tiers (5 per tier).
 * Levels 1–20 preserve the classic progression; Levels 21–35 add River Swim, Crates, Super Jump, and Keys & Gates!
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

  // ==================== TIER 5: RIVER SWIM (5x5, Swim Glide + Pushable Crates) ====================
  {
    id: 21,
    title: 'Level 21: First River Glide!',
    difficulty: 'River',
    gridSize: 5,
    minCommands: 4,
    startRow: 4,
    startCol: 1,
    startDir: 'N',
    gem: { row: 0, col: 2 },
    rocks: [{ row: 4, col: 3 }],
    ice: [],
    water: [
      { row: 2, col: 0 },
      { row: 2, col: 1 },
      { row: 2, col: 2 },
      { row: 2, col: 3 },
      { row: 2, col: 4 },
      { row: 1, col: 0 },
      { row: 1, col: 1 },
      { row: 1, col: 2 },
      { row: 1, col: 3 },
      { row: 1, col: 4 },
    ],
    story: 'Walk to the riverbank and press 🌊 Swim to glide straight across the wide river!',
  },
  {
    id: 22,
    title: 'Level 22: River Bend Rapids',
    difficulty: 'River',
    gridSize: 5,
    minCommands: 5,
    startRow: 4,
    startCol: 1,
    startDir: 'N',
    gem: { row: 1, col: 4 },
    rocks: [
      { row: 2, col: 0 },
      { row: 1, col: 1 },
      { row: 1, col: 2 },
      { row: 1, col: 3 },
      { row: 3, col: 2 },
      { row: 4, col: 2 },
    ],
    ice: [],
    water: [
      { row: 3, col: 1 },
      { row: 2, col: 1 },
      { row: 2, col: 2 },
      { row: 2, col: 3 },
    ],
    story: 'Glide North until the river boulder stops you, turn East in the water, and swim ashore!',
  },
  {
    id: 23,
    title: 'Level 23: Crate Bridge Builder',
    difficulty: 'River',
    gridSize: 5,
    minCommands: 4,
    startRow: 4,
    startCol: 2,
    startDir: 'N',
    gem: { row: 0, col: 2 },
    rocks: [
      { row: 3, col: 0 },
      { row: 3, col: 1 },
      { row: 3, col: 3 },
      { row: 3, col: 4 },
      { row: 2, col: 0 },
      { row: 2, col: 4 },
    ],
    ice: [],
    water: [
      { row: 2, col: 1 },
      { row: 2, col: 2 },
      { row: 2, col: 3 },
    ],
    crates: [{ row: 3, col: 2 }],
    story: 'Walk Forward to push the 📦 Wooden Crate into the river and build a Floating Bridge!',
  },
  {
    id: 24,
    title: 'Level 24: Push & Swim Island',
    difficulty: 'River',
    gridSize: 5,
    minCommands: 6,
    startRow: 4,
    startCol: 0,
    startDir: 'N',
    gem: { row: 1, col: 4 },
    rocks: [
      { row: 4, col: 1 },
      { row: 3, col: 1 },
      { row: 2, col: 1 },
      { row: 0, col: 2 },
      { row: 2, col: 2 },
      { row: 0, col: 3 },
      { row: 2, col: 3 },
      { row: 3, col: 3 },
    ],
    ice: [],
    water: [
      { row: 3, col: 0 },
      { row: 2, col: 0 },
      { row: 1, col: 3 },
    ],
    crates: [{ row: 1, col: 2 }],
    story: 'Swim up the western river, then push the island 📦 Crate to bridge the eastern creek!',
  },
  {
    id: 25,
    title: 'Level 25: Double Crate Harbor',
    difficulty: 'River',
    gridSize: 5,
    minCommands: 9,
    startRow: 4,
    startCol: 1,
    startDir: 'N',
    gem: { row: 0, col: 4 },
    rocks: [
      { row: 3, col: 0 },
      { row: 2, col: 0 },
      { row: 1, col: 1 },
      { row: 4, col: 2 },
      { row: 3, col: 3 },
      { row: 2, col: 3 },
      { row: 1, col: 3 },
      { row: 1, col: 4 },
    ],
    ice: [],
    water: [
      { row: 1, col: 0 },
      { row: 1, col: 2 },
      { row: 0, col: 3 },
    ],
    crates: [
      { row: 3, col: 1 },
      { row: 2, col: 2 },
    ],
    story: 'Slide the first crate out of your way, bridge the harbor with the second, and swim to the Gem!',
  },

  // ==================== TIER 6: SUPER JUMP (5x5-6x6, Super Jump + Keys & Gates) ====================
  {
    id: 26,
    title: 'Level 26: Boulder Vault!',
    difficulty: 'Acrobat',
    gridSize: 5,
    minCommands: 3,
    startRow: 4,
    startCol: 2,
    startDir: 'N',
    gem: { row: 0, col: 2 },
    rocks: [
      { row: 2, col: 0 },
      { row: 2, col: 1 },
      { row: 2, col: 2 },
      { row: 2, col: 3 },
      { row: 2, col: 4 },
    ],
    ice: [],
    allowJump: true,
    story: 'A stone wall stretches all the way across! Use 🦘 Super Jump to leap right over it!',
  },
  {
    id: 27,
    title: 'Level 27: Double Hurdle Track',
    difficulty: 'Acrobat',
    gridSize: 5,
    minCommands: 5,
    startRow: 4,
    startCol: 1,
    startDir: 'N',
    gem: { row: 1, col: 4 },
    rocks: [
      { row: 3, col: 0 },
      { row: 3, col: 1 },
      { row: 3, col: 2 },
      { row: 3, col: 3 },
      { row: 3, col: 4 },
      { row: 0, col: 3 },
      { row: 1, col: 3 },
      { row: 2, col: 3 },
    ],
    ice: [],
    allowJump: true,
    story: 'Boing, boing! Vault over both stone hurdle walls to reach the Emerald Gem!',
  },
  {
    id: 28,
    title: 'Level 28: The Golden Key!',
    difficulty: 'Acrobat',
    gridSize: 5,
    minCommands: 6,
    startRow: 3,
    startCol: 1,
    startDir: 'W',
    gem: { row: 1, col: 4 },
    rocks: [
      { row: 2, col: 0 },
      { row: 0, col: 3 },
      { row: 2, col: 3 },
      { row: 0, col: 4 },
      { row: 2, col: 4 },
    ],
    ice: [],
    keyPos: { row: 1, col: 0 },
    gate: { row: 1, col: 3 },
    allowJump: true,
    story: 'Jump over the boulder to grab the 🗝️ Golden Key and unlock the Treasure Gate!',
  },
  {
    id: 29,
    title: 'Level 29: Sunken River Key',
    difficulty: 'Acrobat',
    gridSize: 5,
    minCommands: 5,
    startRow: 4,
    startCol: 1,
    startDir: 'N',
    gem: { row: 0, col: 4 },
    rocks: [
      { row: 1, col: 3 },
      { row: 1, col: 4 },
    ],
    ice: [],
    water: [
      { row: 2, col: 0 },
      { row: 2, col: 1 },
      { row: 2, col: 2 },
      { row: 2, col: 3 },
      { row: 2, col: 4 },
      { row: 1, col: 1 },
    ],
    keyPos: { row: 2, col: 1 },
    gate: { row: 0, col: 3 },
    allowJump: true,
    story: 'The 🗝️ Golden Key is floating in the river! Swim across to scoop it up and open the Gate!',
  },
  {
    id: 30,
    title: 'Level 30: Island Hopper Keep',
    difficulty: 'Acrobat',
    gridSize: 6,
    minCommands: 6,
    startRow: 5,
    startCol: 1,
    startDir: 'N',
    gem: { row: 0, col: 5 },
    rocks: [
      { row: 4, col: 0 },
      { row: 4, col: 1 },
      { row: 4, col: 2 },
      { row: 4, col: 3 },
      { row: 4, col: 4 },
      { row: 4, col: 5 },
      { row: 2, col: 0 },
      { row: 2, col: 1 },
      { row: 2, col: 2 },
      { row: 2, col: 3 },
      { row: 2, col: 4 },
      { row: 2, col: 5 },
      { row: 1, col: 5 },
    ],
    ice: [],
    water: [
      { row: 0, col: 2 },
      { row: 0, col: 3 },
      { row: 1, col: 2 },
      { row: 1, col: 3 },
    ],
    keyPos: { row: 0, col: 1 },
    gate: { row: 0, col: 4 },
    allowJump: true,
    story: 'Jump two rock walls to grab the 🗝️ Key, then swim the castle moat to the unlocked Keep!',
  },

  // ==================== TIER 7: GRAND QUEST (6x6, All Powers Combined!) ====================
  {
    id: 31,
    title: 'Level 31: Laser Across the Lake',
    difficulty: 'Adventure',
    gridSize: 6,
    minCommands: 8,
    startRow: 5,
    startCol: 2,
    startDir: 'N',
    gem: { row: 0, col: 4 },
    rocks: [
      { row: 1, col: 0 },
      { row: 1, col: 1 },
      { row: 1, col: 3 },
      { row: 1, col: 4 },
      { row: 1, col: 5 },
    ],
    ice: [
      { row: 1, col: 2 },
      { row: 0, col: 3 },
    ],
    water: [
      { row: 3, col: 0 },
      { row: 3, col: 1 },
      { row: 3, col: 2 },
      { row: 3, col: 3 },
      { row: 3, col: 4 },
      { row: 3, col: 5 },
      { row: 2, col: 0 },
      { row: 2, col: 1 },
      { row: 2, col: 2 },
      { row: 2, col: 3 },
      { row: 2, col: 4 },
      { row: 2, col: 5 },
    ],
    story: 'Fire your 🔥 Laser right across the shimmering lake to melt the glacier shore, then swim across!',
  },
  {
    id: 32,
    title: 'Level 32: Raft Launch Vault!',
    difficulty: 'Adventure',
    gridSize: 6,
    minCommands: 7,
    startRow: 5,
    startCol: 1,
    startDir: 'N',
    gem: { row: 1, col: 5 },
    rocks: [
      { row: 5, col: 3 },
      { row: 4, col: 0 },
      { row: 4, col: 2 },
      { row: 4, col: 3 },
      { row: 4, col: 4 },
      { row: 4, col: 5 },
      { row: 3, col: 3 },
      { row: 3, col: 4 },
      { row: 3, col: 5 },
      { row: 2, col: 0 },
      { row: 2, col: 1 },
      { row: 2, col: 2 },
      { row: 2, col: 3 },
      { row: 2, col: 4 },
      { row: 2, col: 5 },
      { row: 0, col: 3 },
      { row: 1, col: 3 },
    ],
    ice: [],
    water: [
      { row: 3, col: 0 },
      { row: 3, col: 1 },
      { row: 3, col: 2 },
    ],
    crates: [{ row: 4, col: 1 }],
    allowJump: true,
    story: 'Push the 📦 Crate to build a raft, step onto your raft, and 🦘 Super Jump over the cliff wall!',
  },
  {
    id: 33,
    title: 'Level 33: Frozen River Vault',
    difficulty: 'Adventure',
    gridSize: 6,
    minCommands: 10,
    startRow: 5,
    startCol: 0,
    startDir: 'N',
    gem: { row: 0, col: 5 },
    rocks: [
      { row: 5, col: 1 },
      { row: 4, col: 1 },
      { row: 3, col: 1 },
      { row: 2, col: 1 },
      { row: 1, col: 1 },
      { row: 1, col: 2 },
      { row: 1, col: 3 },
      { row: 1, col: 4 },
      { row: 1, col: 5 },
    ],
    ice: [
      { row: 3, col: 0 },
      { row: 0, col: 2 },
    ],
    water: [
      { row: 2, col: 0 },
      { row: 1, col: 0 },
      { row: 0, col: 3 },
    ],
    keyPos: { row: 2, col: 0 },
    gate: { row: 0, col: 4 },
    story: 'Melt into the frozen river, swim to scoop up the 🗝️ Key, and zap East to the Treasure Gate!',
  },
  {
    id: 34,
    title: 'Level 34: Four-Power Gauntlet',
    difficulty: 'Adventure',
    gridSize: 6,
    minCommands: 7,
    startRow: 5,
    startCol: 1,
    startDir: 'N',
    gem: { row: 1, col: 5 },
    rocks: [
      { row: 4, col: 0 },
      { row: 4, col: 2 },
      { row: 4, col: 3 },
      { row: 4, col: 4 },
      { row: 4, col: 5 },
      { row: 3, col: 0 },
      { row: 3, col: 2 },
      { row: 3, col: 3 },
      { row: 3, col: 4 },
      { row: 3, col: 5 },
      { row: 2, col: 0 },
      { row: 2, col: 1 },
      { row: 2, col: 2 },
      { row: 2, col: 3 },
      { row: 2, col: 4 },
      { row: 2, col: 5 },
      { row: 0, col: 2 },
      { row: 0, col: 3 },
      { row: 0, col: 4 },
      { row: 0, col: 5 },
    ],
    ice: [{ row: 1, col: 4 }],
    water: [
      { row: 3, col: 1 },
      { row: 1, col: 2 },
      { row: 1, col: 3 },
    ],
    crates: [{ row: 4, col: 1 }],
    allowJump: true,
    story: 'Bridge the creek with a 📦 Crate, 🦘 Jump the cliff, 🔥 Laser across the lagoon, and 🌊 Swim!',
  },
  {
    id: 35,
    title: 'Level 35: Royal Turtle Crown!',
    difficulty: 'Adventure',
    gridSize: 6,
    minCommands: 10,
    startRow: 5,
    startCol: 0,
    startDir: 'N',
    gem: { row: 4, col: 4 },
    rocks: [
      { row: 5, col: 1 },
      { row: 4, col: 1 },
      { row: 4, col: 2 },
      { row: 3, col: 1 },
      { row: 2, col: 1 },
      { row: 2, col: 0 },
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 2 },
      { row: 0, col: 3 },
      { row: 0, col: 4 },
      { row: 0, col: 5 },
      { row: 1, col: 5 },
      { row: 2, col: 2 },
      { row: 2, col: 3 },
      { row: 2, col: 5 },
      { row: 3, col: 3 },
      { row: 3, col: 4 },
      { row: 3, col: 5 },
      { row: 4, col: 3 },
      { row: 4, col: 5 },
      { row: 5, col: 4 },
    ],
    ice: [{ row: 1, col: 3 }],
    water: [
      { row: 3, col: 0 },
      { row: 1, col: 1 },
      { row: 1, col: 2 },
    ],
    crates: [{ row: 4, col: 0 }],
    keyPos: { row: 1, col: 0 },
    gate: { row: 2, col: 4 },
    allowJump: true,
    story: 'Grand Finale! Combine Crate Bridge, Super Jump, Key, Laser, Swim, and Gate to win the Crown Gem!',
  },
];
