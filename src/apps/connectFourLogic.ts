export type Player = 1 | 2;
export type Cell = 0 | Player;
export type Board = Cell[][];

export type BoardSizeKey = 'junior' | 'classic';
export type ConnectFourDifficulty = 'Gentle' | 'Smart' | 'Master';
export type HintCategory = 'win' | 'block' | 'fork' | 'build' | 'center';

export interface BoardSizeConfig {
  key: BoardSizeKey;
  label: string;
  shortLabel: string;
  rows: number;
  cols: number;
  description: string;
}

export const BOARD_SIZES: Record<BoardSizeKey, BoardSizeConfig> = {
  junior: {
    key: 'junior',
    label: '6×5 Junior',
    shortLabel: '6×5 Junior',
    rows: 5,
    cols: 6,
    description: 'Faster & spacious!',
  },
  classic: {
    key: 'classic',
    label: '7×6 Classic',
    shortLabel: '7×6 Classic',
    rows: 6,
    cols: 7,
    description: 'Authentic Connect 4!',
  },
};

export interface DifficultyConfig {
  key: ConnectFourDifficulty;
  badge: string;
  label: string;
  color: string;
}

export const CONNECT_FOUR_DIFFICULTIES: DifficultyConfig[] = [
  { key: 'Gentle', badge: '🌱', label: 'Gentle', color: '#4ade80' },
  { key: 'Smart', badge: '🧠', label: 'Smart', color: '#38bdf8' },
  { key: 'Master', badge: '🏆', label: 'Master', color: '#facc15' },
];

export const COLUMN_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;

export function getColumnLabel(col: number): string {
  return COLUMN_LETTERS[col] || String(col + 1);
}

export interface WinResult {
  winner: Player;
  line: [number, number][];
}

export interface ConnectFourHint {
  col: number;
  row: number;
  reason: string;
  category: HintCategory;
  /** If opponent has an active 3-in-a-row threat, coordinates [row, col] of the threatened empty slot */
  threatSlot?: [number, number];
  /** Coordinates of opponent's 3 pieces forming the active threat */
  threatCells?: [number, number][];
}

export interface AdaptiveRecommendation {
  nextDifficulty: ConnectFourDifficulty;
  shouldStepUp: boolean;
  shouldStepDown: boolean;
  headline: string;
  message: string;
  actionLabel?: string;
}

/** Create an empty rows × cols Connect Four board (0 = empty, row 0 = top, row rows-1 = bottom). */
export function createEmptyBoard(rows: number = 6, cols: number = 7): Board {
  const out: Board = [];
  for (let r = 0; r < rows; r++) {
    const row: Cell[] = [];
    for (let c = 0; c < cols; c++) {
      row.push(0);
    }
    out.push(row);
  }
  return out;
}

/** Return the lowest available row index in `col`, or -1 if the column is full or out of bounds. */
export function getDropRow(board: Board, col: number): number {
  if (!board || board.length === 0) return -1;
  const cols = board[0].length;
  if (col < 0 || col >= cols) return -1;
  for (let r = board.length - 1; r >= 0; r--) {
    if (board[r][col] === 0) {
      return r;
    }
  }
  return -1;
}

/** Return all column indices that still have at least one empty space. */
export function getValidColumns(board: Board): number[] {
  if (!board || board.length === 0) return [];
  const cols = board[0].length;
  const valid: number[] = [];
  for (let c = 0; c < cols; c++) {
    if (board[0][c] === 0) valid.push(c);
  }
  return valid;
}

/** Pure function: drop `player` (1 | 2) into `col`, returning a new Board copy. */
export function dropPiece(board: Board, col: number, player: Player): Board {
  const next: Board = board.map((r) => r.slice());
  const targetRow = getDropRow(board, col);
  if (targetRow === -1) return next;
  next[targetRow][col] = player;
  return next;
}

/** Detect horizontal, vertical, and both diagonal 4-in-a-row wins. */
export function checkWin(board: Board): WinResult | null {
  const rows = board.length;
  if (rows === 0) return null;
  const cols = board[0].length;

  const directions: [number, number][] = [
    [0, 1],  // horizontal →
    [1, 0],  // vertical ↓
    [1, 1],  // diagonal ↘
    [1, -1], // diagonal ↙
  ];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p = board[r][c];
      if (p === 0) continue;

      for (let d = 0; d < directions.length; d++) {
        const dr = directions[d][0];
        const dc = directions[d][1];
        const endR = r + 3 * dr;
        const endC = c + 3 * dc;
        if (endR < 0 || endR >= rows || endC < 0 || endC >= cols) continue;

        if (
          board[r + dr][c + dc] === p &&
          board[r + 2 * dr][c + 2 * dc] === p &&
          board[endR][endC] === p
        ) {
          return {
            winner: p,
            line: [
              [r, c],
              [r + dr, c + dc],
              [r + 2 * dr, c + 2 * dc],
              [endR, endC],
            ],
          };
        }
      }
    }
  }

  return null;
}

/** True when no empty cells remain on the board. */
export function isBoardFull(board: Board): boolean {
  if (!board || board.length === 0 || board[0].length === 0) return true;
  for (let c = 0; c < board[0].length; c++) {
    if (board[0][c] === 0) return false;
  }
  return true;
}

/** Sort valid columns from center outward (strongest Connect 4 move ordering). */
function getCenterOrderedColumns(board: Board): number[] {
  const cols = board[0]?.length ?? 7;
  const mid = (cols - 1) / 2;
  return getValidColumns(board).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
}

/** Find all valid columns where `player` wins immediately by dropping one disc. */
export function findImmediateWinningColumns(board: Board, player: Player): number[] {
  const ordered = getCenterOrderedColumns(board);
  const wins: number[] = [];
  for (let i = 0; i < ordered.length; i++) {
    const col = ordered[i];
    const next = dropPiece(board, col, player);
    const w = checkWin(next);
    if (w && w.winner === player) {
      wins.push(col);
    }
  }
  return wins;
}

export interface ThreatInfo {
  slot: [number, number];
  cells: [number, number][];
  playableNow: boolean;
}

/**
 * Find 3-in-a-row windows belonging to `threatOwner` that have 1 empty cell.
 * Playable threats (where `getDropRow(board, emptyCol) === emptyRow`) come first.
 */
export function findThreeInARowThreats(board: Board, threatOwner: Player): ThreatInfo[] {
  const rows = board.length;
  if (rows === 0) return [];
  const cols = board[0].length;
  const mid = (cols - 1) / 2;

  const directions: [number, number][] = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];

  const seenSlots = new Set<string>();
  const threats: ThreatInfo[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      for (let d = 0; d < directions.length; d++) {
        const dr = directions[d][0];
        const dc = directions[d][1];
        const endR = r + 3 * dr;
        const endC = c + 3 * dc;
        if (endR < 0 || endR >= rows || endC < 0 || endC >= cols) continue;

        let ownerCount = 0;
        let emptySlot: [number, number] | null = null;
        const ownerCells: [number, number][] = [];

        for (let k = 0; k < 4; k++) {
          const rr = r + k * dr;
          const cc = c + k * dc;
          const cell = board[rr][cc];
          if (cell === threatOwner) {
            ownerCount++;
            ownerCells.push([rr, cc]);
          } else if (cell === 0) {
            emptySlot = [rr, cc];
          }
        }

        if (ownerCount === 3 && emptySlot !== null) {
          const key = `${emptySlot[0]},${emptySlot[1]}`;
          if (!seenSlots.has(key)) {
            seenSlots.add(key);
            const playableNow = getDropRow(board, emptySlot[1]) === emptySlot[0];
            threats.push({
              slot: emptySlot,
              cells: ownerCells,
              playableNow,
            });
          }
        }
      }
    }
  }

  threats.sort((a, b) => {
    if (a.playableNow !== b.playableNow) return a.playableNow ? -1 : 1;
    return Math.abs(a.slot[1] - mid) - Math.abs(b.slot[1] - mid);
  });

  return threats;
}

/** Check if dropping in `col` allows the opponent to win immediately on their next move. */
function givesOpponentImmediateWin(board: Board, col: number, player: Player): boolean {
  const opponent: Player = player === 1 ? 2 : 1;
  const next = dropPiece(board, col, player);
  return findImmediateWinningColumns(next, opponent).length > 0;
}

/**
 * Count how many 4-windows passing through `(placedRow, placedCol)` now contain
 * `targetCount` pieces of `player` and zero pieces of `opponent`.
 */
function countOpenWindowsThroughMove(
  board: Board,
  placedRow: number,
  placedCol: number,
  player: Player,
  targetCount: 2 | 3
): number {
  const rows = board.length;
  const cols = board[0].length;
  const opponent: Player = player === 1 ? 2 : 1;
  const directions: [number, number][] = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];

  let matches = 0;
  for (let d = 0; d < directions.length; d++) {
    const dr = directions[d][0];
    const dc = directions[d][1];
    // Slide window of length 4 so that (placedRow, placedCol) is one of the 4 positions
    for (let offset = -3; offset <= 0; offset++) {
      const startR = placedRow + offset * dr;
      const startC = placedCol + offset * dc;
      const endR = startR + 3 * dr;
      const endC = startC + 3 * dc;
      if (
        startR < 0 ||
        startR >= rows ||
        startC < 0 ||
        startC >= cols ||
        endR < 0 ||
        endR >= rows ||
        endC < 0 ||
        endC >= cols
      ) {
        continue;
      }

      let pCount = 0;
      let blocked = false;
      for (let k = 0; k < 4; k++) {
        const val = board[startR + k * dr][startC + k * dc];
        if (val === opponent) {
          blocked = true;
          break;
        }
        if (val === player) pCount++;
      }
      if (!blocked && pCount === targetCount) {
        matches++;
      }
    }
  }
  return matches;
}

/** Heuristic board evaluator from `aiPlayer`'s perspective for Minimax. */
function evaluateBoard(board: Board, aiPlayer: Player): number {
  const rows = board.length;
  const cols = board[0].length;
  const humanPlayer: Player = aiPlayer === 1 ? 2 : 1;
  let score = 0;

  // 1. Center & near-center column control bonus
  const mid = (cols - 1) / 2;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = board[r][c];
      if (cell === 0) continue;
      const dist = Math.abs(c - mid);
      const colBonus = Math.max(0, Math.round((3 - dist) * 3));
      if (cell === aiPlayer) score += colBonus;
      else score -= colBonus;
    }
  }

  // 2. Score all 4-cell windows
  const directions: [number, number][] = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      for (let d = 0; d < directions.length; d++) {
        const dr = directions[d][0];
        const dc = directions[d][1];
        const endR = r + 3 * dr;
        const endC = c + 3 * dc;
        if (endR < 0 || endR >= rows || endC < 0 || endC >= cols) continue;

        let aiCount = 0;
        let humanCount = 0;
        let emptyR = -1;
        let emptyC = -1;

        for (let k = 0; k < 4; k++) {
          const rr = r + k * dr;
          const cc = c + k * dc;
          const cell = board[rr][cc];
          if (cell === aiPlayer) aiCount++;
          else if (cell === humanPlayer) humanCount++;
          else {
            emptyR = rr;
            emptyC = cc;
          }
        }

        if (aiCount > 0 && humanCount > 0) continue;

        if (aiCount === 3) {
          const playable = getDropRow(board, emptyC) === emptyR;
          score += playable ? 95 : 45;
        } else if (aiCount === 2) {
          score += 12;
        } else if (humanCount === 3) {
          const playable = getDropRow(board, emptyC) === emptyR;
          score -= playable ? 115 : 55;
        } else if (humanCount === 2) {
          score -= 14;
        }
      }
    }
  }

  return score;
}

/** Depth-limited Minimax with Alpha-Beta Pruning. */
function minimax(
  board: Board,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  aiPlayer: Player
): number {
  const humanPlayer: Player = aiPlayer === 1 ? 2 : 1;
  const win = checkWin(board);
  if (win) {
    return win.winner === aiPlayer ? 100_000 + depth * 1000 : -100_000 - depth * 1000;
  }
  if (isBoardFull(board)) return 0;
  if (depth === 0) return evaluateBoard(board, aiPlayer);

  const orderedCols = getCenterOrderedColumns(board);

  if (maximizing) {
    let best = -Infinity;
    for (let i = 0; i < orderedCols.length; i++) {
      const col = orderedCols[i];
      const child = dropPiece(board, col, aiPlayer);
      const val = minimax(child, depth - 1, alpha, beta, false, aiPlayer);
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < orderedCols.length; i++) {
      const col = orderedCols[i];
      const child = dropPiece(board, col, humanPlayer);
      const val = minimax(child, depth - 1, alpha, beta, true, aiPlayer);
      if (val < best) best = val;
      if (best < beta) beta = best;
      if (alpha >= beta) break;
    }
    return best;
  }
}

/** Find columns where `player` creates a double-threat fork (2+ immediate winning columns next turn) safely. */
function findForkColumns(board: Board, player: Player): number[] {
  const orderedCols = getCenterOrderedColumns(board);
  const forks: number[] = [];
  for (let i = 0; i < orderedCols.length; i++) {
    const col = orderedCols[i];
    if (givesOpponentImmediateWin(board, col, player)) continue;
    const next = dropPiece(board, col, player);
    if (findImmediateWinningColumns(next, player).length >= 2) {
      forks.push(col);
    }
  }
  return forks;
}

/**
 * Choose an AI move for `aiPlayer` according to difficulty tier:
 * - 'Gentle': Friendly play — blocks obvious human 4-in-a-row threats 50% of the time and leaves winning openings!
 * - 'Smart': Takes immediate wins, blocks immediate threats, avoids blunders, prefers center & building lines.
 * - 'Master': Immediate win/block + 3-in-a-row fork creation/prevention + depth-4 alpha-beta minimax!
 */
export function chooseAIMove(
  board: Board,
  aiPlayer: Player,
  difficulty: ConnectFourDifficulty,
  rng: () => number = Math.random
): number {
  const validCols = getValidColumns(board);
  if (validCols.length === 0) return -1;
  if (validCols.length === 1) return validCols[0];

  const humanPlayer: Player = aiPlayer === 1 ? 2 : 1;
  const aiWins = findImmediateWinningColumns(board, aiPlayer);
  const humanWins = findImmediateWinningColumns(board, humanPlayer);

  if (difficulty === 'Gentle') {
    // Take own immediate win only 35% of the time if another move exists so Rowan gets lots of chances
    if (aiWins.length > 0 && rng() < 0.35) {
      return aiWins[0];
    }
    // Block obvious human 4-in-a-row threat 50% of the time
    if (humanWins.length > 0) {
      if (rng() < 0.5) {
        return humanWins[0];
      }
      // Deliberately pick a non-blocking column so Rowan can celebrate connecting 4!
      const nonBlocking = validCols.filter((c) => humanWins.indexOf(c) === -1);
      if (nonBlocking.length > 0) {
        return nonBlocking[Math.floor(rng() * nonBlocking.length)];
      }
    }
    // Playful semi-random column choice
    return validCols[Math.floor(rng() * validCols.length)];
  }

  // Both 'Smart' and 'Master' always take an immediate win first, then block an immediate loss
  if (aiWins.length > 0) return aiWins[0];
  if (humanWins.length > 0) return humanWins[0];

  const orderedCols = getCenterOrderedColumns(board);
  const safeCols = orderedCols.filter((c) => !givesOpponentImmediateWin(board, c, aiPlayer));
  const candidates = safeCols.length > 0 ? safeCols : orderedCols;

  if (difficulty === 'Smart') {
    const cols = board[0].length;
    const mid = (cols - 1) / 2;
    let bestCol = candidates[0];
    let bestScore = -Infinity;

    for (let i = 0; i < candidates.length; i++) {
      const col = candidates[i];
      const row = getDropRow(board, col);
      const next = dropPiece(board, col, aiPlayer);
      const threes = countOpenWindowsThroughMove(next, row, col, aiPlayer, 3);
      const twos = countOpenWindowsThroughMove(next, row, col, aiPlayer, 2);
      const centerScore = (cols - Math.abs(col - mid)) * 4;
      const jitter = rng() * 2;
      const total = threes * 36 + twos * 12 + centerScore + jitter;
      if (total > bestScore) {
        bestScore = total;
        bestCol = col;
      }
    }
    return bestCol;
  }

  // 'Master': Check 3-in-a-row fork opportunities & block opponent forks, then run depth-4 alpha-beta minimax!
  const aiForks = findForkColumns(board, aiPlayer);
  if (aiForks.length > 0) return aiForks[0];

  const humanForks = findForkColumns(board, humanPlayer).filter((c) => candidates.indexOf(c) !== -1);
  if (humanForks.length > 0) return humanForks[0];

  let bestCol = candidates[0];
  let bestVal = -Infinity;
  for (let i = 0; i < candidates.length; i++) {
    const col = candidates[i];
    const next = dropPiece(board, col, aiPlayer);
    const val = minimax(next, 3, -Infinity, Infinity, false, aiPlayer); // 1 ply played + 3 plies = depth-4!
    if (val > bestVal) {
      bestVal = val;
      bestCol = col;
    }
  }
  return bestCol;
}

/**
 * Pedagogical Hint & "Why?" Engine for Rowan (age 5+).
 * Categorizes the strongest move ('win' | 'block' | 'fork' | 'build' | 'center')
 * and explains WHY in clear, encouraging kid-friendly language!
 */
export function getConnectFourHint(board: Board, player: Player): ConnectFourHint {
  const validCols = getValidColumns(board);
  if (validCols.length === 0) {
    return {
      col: 0,
      row: -1,
      category: 'center',
      reason: 'Every column is full!',
    };
  }

  const opponent: Player = player === 1 ? 2 : 1;
  const cols = board[0].length;
  const mid = (cols - 1) / 2;

  // Check if opponent has any active 3-in-a-row threats (for visual pulsing even when examining board)
  const opponentThreats = findThreeInARowThreats(board, opponent);
  const playableThreat = opponentThreats.find((t) => t.playableNow);

  // 1. Immediate Winning Move ('win')
  const winningCols = findImmediateWinningColumns(board, player);
  if (winningCols.length > 0) {
    const col = winningCols[0];
    const row = getDropRow(board, col);
    const label = getColumnLabel(col);
    return {
      col,
      row,
      category: 'win',
      reason: `Drop in Column ${label} to connect 4 in a row and WIN right now!`,
      threatSlot: playableThreat?.slot,
      threatCells: playableThreat?.cells,
    };
  }

  // 2. Immediate Blocking Move ('block')
  const opponentWinCols = findImmediateWinningColumns(board, opponent);
  if (opponentWinCols.length > 0) {
    const col = opponentWinCols[0];
    const row = getDropRow(board, col);
    const label = getColumnLabel(col);
    const matchingThreat = opponentThreats.find(
      (t) => t.slot[0] === row && t.slot[1] === col
    );
    return {
      col,
      row,
      category: 'block',
      reason: `Watch out! Your opponent has 3 in a row — drop in Column ${label} to block them!`,
      threatSlot: [row, col],
      threatCells: matchingThreat?.cells,
    };
  }

  const orderedCols = getCenterOrderedColumns(board);
  const safeCols = orderedCols.filter((c) => !givesOpponentImmediateWin(board, c, player));
  const candidates = safeCols.length > 0 ? safeCols : orderedCols;

  // 3. Double-Threat Fork Creation or Fork Block ('fork')
  const myForks = findForkColumns(board, player);
  if (myForks.length > 0) {
    const col = myForks[0];
    const row = getDropRow(board, col);
    const label = getColumnLabel(col);
    return {
      col,
      row,
      category: 'fork',
      reason: `Super trap! Drop in Column ${label} to set up TWO ways to connect 4 at once!`,
      threatSlot: opponentThreats[0]?.slot,
      threatCells: opponentThreats[0]?.cells,
    };
  }

  const oppForks = findForkColumns(board, opponent).filter((c) => candidates.indexOf(c) !== -1);
  if (oppForks.length > 0) {
    const col = oppForks[0];
    const row = getDropRow(board, col);
    const label = getColumnLabel(col);
    return {
      col,
      row,
      category: 'fork',
      reason: `Sneaky defense! Drop in Column ${label} so your opponent cannot set up a double trap!`,
      threatSlot: opponentThreats[0]?.slot,
      threatCells: opponentThreats[0]?.cells,
    };
  }

  // 4. Build 3-in-a-row or 2-in-a-row ('build')
  let bestBuildCol = -1;
  let bestBuildScore = 0;
  let bestBuildsThree = false;

  for (let i = 0; i < candidates.length; i++) {
    const col = candidates[i];
    const row = getDropRow(board, col);
    const next = dropPiece(board, col, player);
    const threes = countOpenWindowsThroughMove(next, row, col, player, 3);
    const twos = countOpenWindowsThroughMove(next, row, col, player, 2);
    if (threes > 0 || twos > 0) {
      const centerBonus = Math.max(0, 3 - Math.abs(col - mid));
      const score = threes * 40 + twos * 12 + centerBonus;
      if (score > bestBuildScore) {
        bestBuildScore = score;
        bestBuildCol = col;
        bestBuildsThree = threes > 0;
      }
    }
  }

  if (bestBuildCol !== -1) {
    const row = getDropRow(board, bestBuildCol);
    const label = getColumnLabel(bestBuildCol);
    const nearMiddle = Math.abs(bestBuildCol - mid) <= 1;
    const reason = bestBuildsThree
      ? nearMiddle
        ? `Column ${label} builds 3 in a row and controls the middle of the board!`
        : `Drop in Column ${label} to build 3 in a row — just one disc away from 4!`
      : nearMiddle
      ? `Column ${label} connects your discs and controls the middle of the board!`
      : `Drop in Column ${label} to team up your discs and grow a line toward 4!`;

    return {
      col: bestBuildCol,
      row,
      category: 'build',
      reason,
      threatSlot: opponentThreats[0]?.slot,
      threatCells: opponentThreats[0]?.cells,
    };
  }

  // 5. Center Control Opening ('center')
  const centerCol = candidates[0];
  const centerRow = getDropRow(board, centerCol);
  const centerLabel = getColumnLabel(centerCol);
  return {
    col: centerCol,
    row: centerRow,
    category: 'center',
    reason: `Drop in Column ${centerLabel} near the middle! Center discs can connect left, right, up, and diagonally!`,
    threatSlot: opponentThreats[0]?.slot,
    threatCells: opponentThreats[0]?.cells,
  };
}

/** Adaptive difficulty recommendation after a 1-Player game finishes. */
export function evaluateAdaptiveDifficulty(
  outcome: 'win' | 'loss' | 'draw',
  currentDifficulty: ConnectFourDifficulty,
  hintsUsed: number,
  playerName: string
): AdaptiveRecommendation {
  if (outcome === 'win' && hintsUsed === 0) {
    if (currentDifficulty === 'Gentle') {
      return {
        nextDifficulty: 'Smart',
        shouldStepUp: true,
        shouldStepDown: false,
        headline: 'Clean Sweep Victory! 🌟',
        message: `Awesome strategy, ${playerName}! You won with zero hints! Ready to step up to Smart mode?`,
        actionLabel: 'Step Up to 🧠 Smart!',
      };
    }
    if (currentDifficulty === 'Smart') {
      return {
        nextDifficulty: 'Master',
        shouldStepUp: true,
        shouldStepDown: false,
        headline: 'Master Strategist! 🧠🏆',
        message: `Incredible, ${playerName}! You beat Smart mode with zero hints! Want to challenge Master mode?`,
        actionLabel: 'Step Up to 🏆 Master!',
      };
    }
    return {
      nextDifficulty: 'Master',
      shouldStepUp: false,
      shouldStepDown: false,
      headline: 'Connect Four Champion! 👑',
      message: `Whoa, ${playerName}! You conquered Master mode with zero hints! True 4-in-a-Row Grandmaster!`,
    };
  }

  if (outcome === 'win') {
    if (currentDifficulty === 'Master') {
      return {
        nextDifficulty: 'Smart',
        shouldStepUp: false,
        shouldStepDown: true,
        headline: 'Great Teamwork Win! 💡🌟',
        message: `Nice win using coach hints, ${playerName}! Want to build solo streaks in Smart mode or rematch Master?`,
        actionLabel: 'Practice in 🧠 Smart',
      };
    }
    return {
      nextDifficulty: currentDifficulty,
      shouldStepUp: false,
      shouldStepDown: false,
      headline: 'Super Teamwork Win! 💡🎉',
      message: `Great job spotting the winning line, ${playerName}! Let's play ${currentDifficulty} again and try for a zero-hint win!`,
    };
  }

  if (outcome === 'loss') {
    if (currentDifficulty === 'Master') {
      return {
        nextDifficulty: 'Smart',
        shouldStepUp: false,
        shouldStepDown: true,
        headline: 'Great Effort! 🛡️',
        message: `Master mode thinks many moves ahead! Want to sharpen your 4-in-a-row traps in Smart mode, ${playerName}?`,
        actionLabel: 'Try 🧠 Smart Mode',
      };
    }
    if (currentDifficulty === 'Smart') {
      return {
        nextDifficulty: 'Gentle',
        shouldStepUp: false,
        shouldStepDown: true,
        headline: 'Close Match! 🌱',
        message: `Good defense, ${playerName}! Watch for sneaky 3-in-a-row lines, or warm up in Gentle mode!`,
        actionLabel: 'Try 🌱 Gentle Mode',
      };
    }
    return {
      nextDifficulty: 'Gentle',
      shouldStepUp: false,
      shouldStepDown: false,
      headline: 'Good Try, Partner! 🌱',
      message: `Great turns, ${playerName}! Tip: tap 💡 Hint anytime to spot 3-in-a-row blocks and wins!`,
    };
  }

  return {
    nextDifficulty: currentDifficulty,
    shouldStepUp: false,
    shouldStepDown: false,
    headline: 'Full-Board Tie! 🤝',
    message: `Every single slot is filled! Awesome blocking from both sides, ${playerName}!`,
  };
}
