/**
 * Junior Sudoku (4x4 & 6x6 Picture, Shape & Number Deduction Engine)
 * Designed for Rowan (age 5) on Chromecast TV Remote + iPad (including iOS 9.3.5 Safari).
 */

export type SudokuDifficulty = 'Junior' | 'Beginner' | 'Intermediate' | 'Advanced';
export type SymbolMode = 'animals' | 'numbers' | 'shapes';

export interface SudokuPuzzle {
  id: number;
  title: string;
  difficulty: SudokuDifficulty;
  size: 4 | 6;
  boxRows: number; // 2 for both 4x4 (2x2) and 6x6 (2x3)
  boxCols: number; // 2 for 4x4, 3 for 6x6
  givens: number[][]; // 0 = empty, 1..size = locked clue
  solution: number[][]; // 1..size
}

export interface SymbolMeta {
  value: number;
  animalName: string;
  shapeName: string;
  color: string;
  bgTint: string;
}

export const SYMBOL_CATALOG: Record<number, SymbolMeta> = {
  1: { value: 1, animalName: 'Lion', shapeName: 'Star', color: '#f59e0b', bgTint: '#fef3c7' },
  2: { value: 2, animalName: 'Dolphin', shapeName: 'Circle', color: '#0ea5e9', bgTint: '#e0f2fe' },
  3: { value: 3, animalName: 'Frog', shapeName: 'Triangle', color: '#22c55e', bgTint: '#dcfce7' },
  4: { value: 4, animalName: 'Owl', shapeName: 'Diamond', color: '#a855f7', bgTint: '#f3e8ff' },
  5: { value: 5, animalName: 'Panda', shapeName: 'Hexagon', color: '#ec4899', bgTint: '#fce7f3' },
  6: { value: 6, animalName: 'Fox', shapeName: 'Heart', color: '#ef4444', bgTint: '#fee2e2' },
};

export const SUDOKU_DIFFICULTIES: {
  key: SudokuDifficulty;
  label: string;
  badge: string;
  color: string;
  range: string;
}[] = [
  { key: 'Junior', label: 'Junior 4×4', badge: '🌱', color: '#4ade80', range: '4×4 · 4–5 spots' },
  { key: 'Beginner', label: 'Beginner 4×4', badge: '🧩', color: '#38bdf8', range: '4×4 · 7–8 spots' },
  { key: 'Intermediate', label: 'Intermediate 6×6', badge: '🌟', color: '#fbbf24', range: '6×6 · 10–12 spots' },
  { key: 'Advanced', label: 'Advanced 6×6', badge: '🏆', color: '#f87171', range: '6×6 · 15–18 spots' },
];

export function symbolDisplayName(val: number, mode: SymbolMode): string {
  const meta = SYMBOL_CATALOG[val];
  if (!meta) return String(val);
  if (mode === 'animals') return meta.animalName;
  if (mode === 'shapes') return meta.shapeName;
  return `Number ${val}`;
}

/**
 * Returns a Set of "r,c" keys for all cells currently participating in a row, column, or box duplicate.
 */
export function findConflicts(
  board: number[][],
  boxRows: number,
  boxCols: number
): Set<string> {
  const n = board.length;
  const conflicts = new Set<string>();

  // Check rows
  for (let r = 0; r < n; r++) {
    const seen = new Map<number, number[]>();
    for (let c = 0; c < n; c++) {
      const v = board[r][c];
      if (!v) continue;
      const list = seen.get(v) || [];
      list.push(c);
      seen.set(v, list);
    }
    seen.forEach((cols) => {
      if (cols.length > 1) cols.forEach((c) => conflicts.add(`${r},${c}`));
    });
  }

  // Check columns
  for (let c = 0; c < n; c++) {
    const seen = new Map<number, number[]>();
    for (let r = 0; r < n; r++) {
      const v = board[r][c];
      if (!v) continue;
      const list = seen.get(v) || [];
      list.push(r);
      seen.set(v, list);
    }
    seen.forEach((rows) => {
      if (rows.length > 1) rows.forEach((r) => conflicts.add(`${r},${c}`));
    });
  }

  // Check sub-boxes
  for (let br = 0; br < n; br += boxRows) {
    for (let bc = 0; bc < n; bc += boxCols) {
      const seen = new Map<number, [number, number][]>();
      for (let dr = 0; dr < boxRows; dr++) {
        for (let dc = 0; dc < boxCols; dc++) {
          const r = br + dr;
          const c = bc + dc;
          const v = board[r][c];
          if (!v) continue;
          const list = seen.get(v) || [];
          list.push([r, c]);
          seen.set(v, list);
        }
      }
      seen.forEach((coords) => {
        if (coords.length > 1) coords.forEach(([r, c]) => conflicts.add(`${r},${c}`));
      });
    }
  }

  return conflicts;
}

export function isSudokuSolved(
  board: number[][],
  boxRows: number,
  boxCols: number
): boolean {
  const n = board.length;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (board[r][c] < 1 || board[r][c] > n) return false;
    }
  }
  return findConflicts(board, boxRows, boxCols).size === 0;
}

export interface SudokuHint {
  row: number;
  col: number;
  targetValue: number;
  kind: 'fix_mistake' | 'row_single' | 'col_single' | 'box_single' | 'deduction';
  focusScope: 'row' | 'col' | 'box' | 'all';
  headline: string;
  why: string;
}

/**
 * Pedagogical deductive hint generator with kid-friendly "Why?" explanations.
 */
export function getSudokuHint(
  puzzle: SudokuPuzzle,
  currentBoard: number[][],
  mode: SymbolMode = 'animals'
): SudokuHint | null {
  const n = puzzle.size;
  const { boxRows, boxCols, solution, givens } = puzzle;

  // 1. Check if player placed an incorrect value on any editable cell
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const val = currentBoard[r][c];
      if (givens[r][c] === 0 && val !== 0 && val !== solution[r][c]) {
        const rightName = symbolDisplayName(solution[r][c], mode);
        const wrongName = symbolDisplayName(val, mode);
        return {
          row: r,
          col: c,
          targetValue: solution[r][c],
          kind: 'fix_mistake',
          focusScope: 'all',
          headline: `Check Row ${r + 1}, Column ${c + 1}! 🔍`,
          why: `${wrongName} doesn't fit in Row ${r + 1}, Column ${c + 1} because every row, column, and colored box needs one of each without repeats. ${rightName} belongs here!`,
        };
      }
    }
  }

  // 2. Scan all empty cells and score which one is easiest to deduce!
  let bestHint: (SudokuHint & { score: number }) | null = null;

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (currentBoard[r][c] !== 0) continue;
      const ans = solution[r][c];
      const ansName = symbolDisplayName(ans, mode);

      const rowVals = new Set<number>();
      for (let cc = 0; cc < n; cc++) if (currentBoard[r][cc] > 0) rowVals.add(currentBoard[r][cc]);

      const colVals = new Set<number>();
      for (let rr = 0; rr < n; rr++) if (currentBoard[rr][c] > 0) colVals.add(currentBoard[rr][c]);

      const br = Math.floor(r / boxRows) * boxRows;
      const bc = Math.floor(c / boxCols) * boxCols;
      const boxVals = new Set<number>();
      for (let dr = 0; dr < boxRows; dr++) {
        for (let dc = 0; dc < boxCols; dc++) {
          const v = currentBoard[br + dr][bc + dc];
          if (v > 0) boxVals.add(v);
        }
      }

      const combined = new Set<number>([...rowVals, ...colVals, ...boxVals]);

      // Prefer a single missing spot in a Box (easiest visual check for a 5yo!)
      if (boxVals.size === n - 1) {
        const presentNames = Array.from(boxVals)
          .sort((a, b) => a - b)
          .map((v) => symbolDisplayName(v, mode))
          .join(', ');
        const candidate = {
          row: r,
          col: c,
          targetValue: ans,
          kind: 'box_single' as const,
          focusScope: 'box' as const,
          headline: `Hint: ${ansName} goes in Row ${r + 1}, Col ${c + 1}!`,
          why: `Look at that colored box! Only one spot is empty, and it already has ${presentNames} — so ${ansName} must go right here!`,
          score: 100,
        };
        if (!bestHint || candidate.score > bestHint.score) bestHint = candidate;
        continue;
      }

      // Next easiest: only 1 missing in Row
      if (rowVals.size === n - 1) {
        const presentNames = Array.from(rowVals)
          .sort((a, b) => a - b)
          .map((v) => symbolDisplayName(v, mode))
          .join(', ');
        const candidate = {
          row: r,
          col: c,
          targetValue: ans,
          kind: 'row_single' as const,
          focusScope: 'row' as const,
          headline: `Hint: ${ansName} finishes Row ${r + 1}!`,
          why: `Look across Row ${r + 1}! It already has ${presentNames} — the only missing one is ${ansName}!`,
          score: 95,
        };
        if (!bestHint || candidate.score > bestHint.score) bestHint = candidate;
        continue;
      }

      // Next easiest: only 1 missing in Column
      if (colVals.size === n - 1) {
        const presentNames = Array.from(colVals)
          .sort((a, b) => a - b)
          .map((v) => symbolDisplayName(v, mode))
          .join(', ');
        const candidate = {
          row: r,
          col: c,
          targetValue: ans,
          kind: 'col_single' as const,
          focusScope: 'col' as const,
          headline: `Hint: ${ansName} finishes Column ${c + 1}!`,
          why: `Look up and down Column ${c + 1}! It already has ${presentNames} — the only missing one is ${ansName}!`,
          score: 90,
        };
        if (!bestHint || candidate.score > bestHint.score) bestHint = candidate;
        continue;
      }

      // Combined row + col + box elimination
      const seenNames = Array.from(combined)
        .sort((a, b) => a - b)
        .map((v) => symbolDisplayName(v, mode))
        .join(', ');
      const score = combined.size * 10;
      const candidate = {
        row: r,
        col: c,
        targetValue: ans,
        kind: 'deduction' as const,
        focusScope: 'all' as const,
        headline: `Hint: Place ${ansName} at Row ${r + 1}, Col ${c + 1}!`,
        why:
          combined.size === n - 1
            ? `In Row ${r + 1}, Column ${c + 1}, its row, column, and colored box already use ${seenNames} — so ${ansName} is the only choice left!`
            : `Row ${r + 1}, Column ${c + 1} can't use ${seenNames || 'neighbors'}, and ${ansName} fits cleanly with zero repeats!`,
        score,
      };
      if (!bestHint || candidate.score > bestHint.score) bestHint = candidate;
    }
  }

  if (!bestHint) return null;
  const { score: _unused, ...clean } = bestHint;
  void _unused;
  return clean;
}

// ============================================================================
// Deterministic, 100% Valid 24-Puzzle Generator (4x4 & 6x6)
// ============================================================================

const BASE_4X4: number[][] = [
  [1, 2, 3, 4],
  [3, 4, 1, 2],
  [2, 1, 4, 3],
  [4, 3, 2, 1],
];

const BASE_6X6: number[][] = [
  [1, 2, 3, 4, 5, 6],
  [4, 5, 6, 1, 2, 3],
  [2, 3, 1, 5, 6, 4],
  [5, 6, 4, 2, 3, 1],
  [3, 1, 2, 6, 4, 5],
  [6, 4, 5, 3, 1, 2],
];

function makeSeededRng(seedStart: number) {
  let s = seedStart >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shuffleWithRng<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildValidSolution(size: 4 | 6, seed: number): number[][] {
  const rng = makeSeededRng(seed);
  const base = size === 4 ? BASE_4X4 : BASE_6X6;
  const boxRows = 2;
  const boxCols = size === 4 ? 2 : 3;

  // Permute symbol labels 1..size
  const symPerm = shuffleWithRng(
    Array.from({ length: size }, (_, i) => i + 1),
    rng
  );

  // Permute row bands and rows within each band
  const numRowBands = size / boxRows;
  const bandOrder = shuffleWithRng(
    Array.from({ length: numRowBands }, (_, i) => i),
    rng
  );
  const rowOrder: number[] = [];
  for (const b of bandOrder) {
    const within = shuffleWithRng(
      Array.from({ length: boxRows }, (_, i) => b * boxRows + i),
      rng
    );
    rowOrder.push(...within);
  }

  // Permute col stacks and cols within each stack
  const numColStacks = size / boxCols;
  const stackOrder = shuffleWithRng(
    Array.from({ length: numColStacks }, (_, i) => i),
    rng
  );
  const colOrder: number[] = [];
  for (const st of stackOrder) {
    const within = shuffleWithRng(
      Array.from({ length: boxCols }, (_, i) => st * boxCols + i),
      rng
    );
    colOrder.push(...within);
  }

  return rowOrder.map((r) => colOrder.map((c) => symPerm[base[r][c] - 1]));
}

function buildPuzzle(
  id: number,
  title: string,
  difficulty: SudokuDifficulty,
  size: 4 | 6,
  emptyCount: number,
  seed: number
): SudokuPuzzle {
  const boxRows = 2;
  const boxCols = size === 4 ? 2 : 3;
  const solution = buildValidSolution(size, seed);
  const givens = solution.map((row) => [...row]);

  const rng = makeSeededRng(seed + 99991);
  const allCoords: [number, number][] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      allCoords.push([r, c]);
    }
  }
  const shuffledCoords = shuffleWithRng(allCoords, rng);
  for (let i = 0; i < emptyCount && i < shuffledCoords.length; i++) {
    const [r, c] = shuffledCoords[i];
    givens[r][c] = 0;
  }

  return { id, title, difficulty, size, boxRows, boxCols, givens, solution };
}

export const JUNIOR_SUDOKU_PUZZLES: SudokuPuzzle[] = [
  // Junior (4x4, 4-5 empty cells)
  buildPuzzle(1, 'Puzzle 1: Sunny Meadow', 'Junior', 4, 4, 101),
  buildPuzzle(2, 'Puzzle 2: Four Friends', 'Junior', 4, 4, 202),
  buildPuzzle(3, 'Puzzle 3: Cozy Corners', 'Junior', 4, 4, 303),
  buildPuzzle(4, 'Puzzle 4: Pond Splash', 'Junior', 4, 5, 404),
  buildPuzzle(5, 'Puzzle 5: Treehouse Club', 'Junior', 4, 5, 505),
  buildPuzzle(6, 'Puzzle 6: Junior Star', 'Junior', 4, 5, 606),

  // Beginner (4x4, 7-8 empty cells)
  buildPuzzle(7, 'Puzzle 7: Clever Cubs', 'Beginner', 4, 7, 707),
  buildPuzzle(8, 'Puzzle 8: Secret Garden', 'Beginner', 4, 7, 808),
  buildPuzzle(9, 'Puzzle 9: Twin Bridges', 'Beginner', 4, 7, 909),
  buildPuzzle(10, 'Puzzle 10: Owl Lookout', 'Beginner', 4, 8, 1010),
  buildPuzzle(11, 'Puzzle 11: Harbor Boxes', 'Beginner', 4, 8, 1111),
  buildPuzzle(12, 'Puzzle 12: 4×4 Champion', 'Beginner', 4, 8, 1212),

  // Intermediate (6x6, 10-12 empty cells)
  buildPuzzle(13, 'Puzzle 13: Welcome to 6×6!', 'Intermediate', 6, 10, 1313),
  buildPuzzle(14, 'Puzzle 14: Six Animal Squad', 'Intermediate', 6, 10, 1414),
  buildPuzzle(15, 'Puzzle 15: Rainbow Blocks', 'Intermediate', 6, 11, 1515),
  buildPuzzle(16, 'Puzzle 16: Bamboo Forest', 'Intermediate', 6, 11, 1616),
  buildPuzzle(17, 'Puzzle 17: Coral Reef', 'Intermediate', 6, 12, 1717),
  buildPuzzle(18, 'Puzzle 18: 6×6 Explorer', 'Intermediate', 6, 12, 1818),

  // Advanced (6x6, 15-18 empty cells)
  buildPuzzle(19, 'Puzzle 19: Logic Detective', 'Advanced', 6, 15, 1919),
  buildPuzzle(20, 'Puzzle 20: Starlight Grid', 'Advanced', 6, 16, 2020),
  buildPuzzle(21, 'Puzzle 21: Mountain Trail', 'Advanced', 6, 16, 2121),
  buildPuzzle(22, 'Puzzle 22: Crystal Cavern', 'Advanced', 6, 17, 2222),
  buildPuzzle(23, 'Puzzle 23: Grand Deduction', 'Advanced', 6, 18, 2323),
  buildPuzzle(24, 'Puzzle 24: Sudoku Mastermind', 'Advanced', 6, 18, 2424),
];
