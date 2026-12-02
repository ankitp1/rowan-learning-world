import { useCallback, useEffect, useMemo, useState } from 'react';
import { awardStars } from '../core/engine';
import { useBackHandler } from '../core/nav';
import { sfx, speak, stopSpeaking } from '../core/speech';
import type { MiniAppProps } from '../core/types';
import { Confetti, HelperAvatar } from '../ui/Art';
import {
  findConflicts,
  getSudokuHint,
  isSudokuSolved,
  JUNIOR_SUDOKU_PUZZLES,
  SUDOKU_DIFFICULTIES,
  SYMBOL_CATALOG,
  symbolDisplayName,
  type SudokuDifficulty,
  type SudokuHint,
  type SymbolMode,
} from './juniorSudokuLogic';

const BOX_TINTS_4X4 = [
  ['#fef9c3', '#e0f2fe'],
  ['#dcfce7', '#f3e8ff'],
];

const BOX_TINTS_6X6 = [
  ['#fef9c3', '#e0f2fe'],
  ['#dcfce7', '#f3e8ff'],
  ['#fce7f3', '#ffedd5'],
];

function getBoxTint(r: number, c: number, size: 4 | 6, boxRows: number, boxCols: number): string {
  const br = Math.floor(r / boxRows);
  const bc = Math.floor(c / boxCols);
  if (size === 4) return BOX_TINTS_4X4[br % 2][bc % 2];
  return BOX_TINTS_6X6[br % 3][bc % 2];
}

function SudokuTokenSvg({
  value,
  mode,
  sizePx = 44,
}: {
  value: number;
  mode: SymbolMode;
  sizePx?: number;
}) {
  const meta = SYMBOL_CATALOG[value];
  if (!meta) return null;

  if (mode === 'numbers') {
    return (
      <svg viewBox="0 0 64 64" width={sizePx} height={sizePx} aria-hidden="true">
        <circle cx="32" cy="32" r="27" fill={meta.bgTint} stroke={meta.color} strokeWidth="4" />
        <text
          x="32"
          y="42"
          textAnchor="middle"
          fill={meta.color}
          fontSize="32"
          fontWeight="900"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          {value}
        </text>
      </svg>
    );
  }

  if (mode === 'shapes') {
    return (
      <svg viewBox="0 0 64 64" width={sizePx} height={sizePx} aria-hidden="true">
        {value === 1 && (
          <polygon
            points="32,6 39,22 57,24 43,36 47,54 32,45 17,54 21,36 7,24 25,22"
            fill="#fbbf24"
            stroke="#b45309"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
        {value === 2 && (
          <circle cx="32" cy="32" r="22" fill="#38bdf8" stroke="#0369a1" strokeWidth="3.5" />
        )}
        {value === 3 && (
          <polygon
            points="32,8 56,52 8,52"
            fill="#4ade80"
            stroke="#15803d"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        )}
        {value === 4 && (
          <polygon
            points="32,6 56,32 32,58 8,32"
            fill="#c084fc"
            stroke="#7e22ce"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        )}
        {value === 5 && (
          <polygon
            points="32,6 54,19 54,45 32,58 10,45 10,19"
            fill="#f472b6"
            stroke="#be185d"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        )}
        {value === 6 && (
          <path
            d="M32 54 C14 40 8 28 14 18 C19 10 28 12 32 20 C36 12 45 10 50 18 C56 28 50 40 32 54 Z"
            fill="#f87171"
            stroke="#b91c1c"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        )}
      </svg>
    );
  }

  // Animals mode: 6 distinct, cheerful custom SVG animal badges
  return (
    <svg viewBox="0 0 64 64" width={sizePx} height={sizePx} aria-hidden="true">
      {value === 1 && (
        /* Lion */
        <g>
          <circle cx="32" cy="33" r="24" fill="#d97706" stroke="#92400e" strokeWidth="2.5" />
          <circle cx="17" cy="18" r="6" fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
          <circle cx="47" cy="18" r="6" fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
          <circle cx="32" cy="34" r="17" fill="#fcd34d" />
          <circle cx="25" cy="31" r="2.6" fill="#1e293b" />
          <circle cx="39" cy="31" r="2.6" fill="#1e293b" />
          <polygon points="29,37 35,37 32,41" fill="#92400e" />
          <path d="M27 43 Q32 47 37 43" fill="none" stroke="#92400e" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {value === 2 && (
        /* Dolphin */
        <g>
          <circle cx="32" cy="32" r="26" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2.5" />
          <path
            d="M14 42 C16 22 34 14 46 24 C50 27 54 30 56 32 C50 34 46 33 43 35 C38 40 28 42 22 47 L16 49 L19 42 Z"
            fill="#0ea5e9"
            stroke="#0369a1"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M28 21 L32 13 L36 20" fill="#0284c7" />
          <circle cx="44" cy="27" r="2.2" fill="#0f172a" />
          <path d="M24 38 C30 35 36 35 42 33" fill="none" stroke="#bae6fd" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {value === 3 && (
        /* Frog */
        <g>
          <circle cx="20" cy="19" r="9" fill="#4ade80" stroke="#15803d" strokeWidth="2.5" />
          <circle cx="44" cy="19" r="9" fill="#4ade80" stroke="#15803d" strokeWidth="2.5" />
          <circle cx="20" cy="19" r="4.5" fill="#ffffff" />
          <circle cx="44" cy="19" r="4.5" fill="#ffffff" />
          <circle cx="20" cy="19" r="2.3" fill="#0f172a" />
          <circle cx="44" cy="19" r="2.3" fill="#0f172a" />
          <ellipse cx="32" cy="38" rx="23" ry="18" fill="#4ade80" stroke="#15803d" strokeWidth="2.5" />
          <circle cx="19" cy="38" r="3.5" fill="#fda4af" />
          <circle cx="45" cy="38" r="3.5" fill="#fda4af" />
          <path d="M21 41 Q32 50 43 41" fill="none" stroke="#14532d" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      )}
      {value === 4 && (
        /* Owl */
        <g>
          <polygon points="15,12 24,20 14,25" fill="#9333ea" />
          <polygon points="49,12 40,20 50,25" fill="#9333ea" />
          <ellipse cx="32" cy="36" rx="22" ry="21" fill="#a855f7" stroke="#6b21a8" strokeWidth="2.5" />
          <circle cx="23" cy="31" r="8.5" fill="#faf5ff" stroke="#6b21a8" strokeWidth="2" />
          <circle cx="41" cy="31" r="8.5" fill="#faf5ff" stroke="#6b21a8" strokeWidth="2" />
          <circle cx="23" cy="31" r="3.8" fill="#1e293b" />
          <circle cx="41" cy="31" r="3.8" fill="#1e293b" />
          <polygon points="28,38 36,38 32,45" fill="#f59e0b" stroke="#b45309" strokeWidth="1.5" />
        </g>
      )}
      {value === 5 && (
        /* Panda */
        <g>
          <circle cx="16" cy="17" r="8" fill="#1e293b" />
          <circle cx="48" cy="17" r="8" fill="#1e293b" />
          <circle cx="32" cy="35" r="22" fill="#ffffff" stroke="#ec4899" strokeWidth="2.8" />
          <ellipse cx="22" cy="33" rx="6.5" ry="8" transform="rotate(-14 22 33)" fill="#1e293b" />
          <ellipse cx="42" cy="33" rx="6.5" ry="8" transform="rotate(14 42 33)" fill="#1e293b" />
          <circle cx="23" cy="32" r="2.2" fill="#ffffff" />
          <circle cx="41" cy="32" r="2.2" fill="#ffffff" />
          <ellipse cx="32" cy="41" rx="4" ry="2.8" fill="#1e293b" />
          <path d="M27 46 Q32 50 37 46" fill="none" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {value === 6 && (
        /* Fox */
        <g>
          <polygon points="12,10 26,22 14,32" fill="#ea580c" stroke="#9a3412" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="52,10 38,22 50,32" fill="#ea580c" stroke="#9a3412" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="12,26 52,26 32,56" fill="#f97316" stroke="#9a3412" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="16,33 32,55 26,35" fill="#fff7ed" />
          <polygon points="48,33 32,55 38,35" fill="#fff7ed" />
          <circle cx="24" cy="33" r="2.6" fill="#1e293b" />
          <circle cx="40" cy="33" r="2.6" fill="#1e293b" />
          <circle cx="32" cy="49" r="3.5" fill="#1e293b" />
        </g>
      )}
    </svg>
  );
}

interface WinEval {
  headline: string;
  detail: string;
  nextIndex: number;
  btnText: string;
}

function findFirstEmptyCell(board: number[][]): [number, number] | null {
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      if (board[r][c] === 0) return [r, c];
    }
  }
  return null;
}

export default function JuniorSudoku({ profile, theme, onExit, onComplete }: MiniAppProps) {
  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const puzzle = JUNIOR_SUDOKU_PUZZLES[puzzleIndex] || JUNIOR_SUDOKU_PUZZLES[0];

  const [symbolMode, setSymbolMode] = useState<SymbolMode>('animals');
  const [board, setBoard] = useState<number[][]>(() => puzzle.givens.map((row) => [...row]));
  const [history, setHistory] = useState<number[][][]>([]);
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(() =>
    findFirstEmptyCell(puzzle.givens)
  );
  const [activeHint, setActiveHint] = useState<SudokuHint | null>(null);
  const [showWhy, setShowWhy] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [mistakesMade, setMistakesMade] = useState(0);
  const [won, setWon] = useState(false);
  const [winEval, setWinEval] = useState<WinEval | null>(null);
  const [completedIds, setCompletedIds] = useState<Set<number>>(() => new Set());
  const [showPuzzlesModal, setShowPuzzlesModal] = useState(false);
  const [modalTierFilter, setModalTierFilter] = useState<'All' | SudokuDifficulty>('All');
  const [commentary, setCommentary] = useState(
    'Fill every empty square so each row, column, and colored box has one of each friend!'
  );

  const playerName = profile.name || 'Rowan';
  const companionName = theme.helper.name || 'Barnaby';

  useEffect(() => {
    stopSpeaking();
    void speak(
      `Welcome to Junior Sudoku, ${playerName}! Tap an empty spot and choose a friend so every row, column, and colored box has no repeats!`
    );
    return () => {
      stopSpeaking();
    };
  }, [playerName]);

  useBackHandler(
    useCallback(() => {
      if (showPuzzlesModal) {
        setShowPuzzlesModal(false);
        return true;
      }
      return false;
    }, [showPuzzlesModal]),
    showPuzzlesModal
  );

  const conflicts = useMemo(
    () => findConflicts(board, puzzle.boxRows, puzzle.boxCols),
    [board, puzzle.boxRows, puzzle.boxCols]
  );

  const emptyCount = useMemo(() => {
    let count = 0;
    for (let r = 0; r < board.length; r++) {
      for (let c = 0; c < board[r].length; c++) {
        if (board[r][c] === 0) count++;
      }
    }
    return count;
  }, [board]);

  const loadPuzzle = useCallback((idx: number) => {
    const next = JUNIOR_SUDOKU_PUZZLES[idx] || JUNIOR_SUDOKU_PUZZLES[0];
    const fresh = next.givens.map((row) => [...row]);
    setPuzzleIndex(idx);
    setBoard(fresh);
    setHistory([]);
    setSelectedCell(findFirstEmptyCell(fresh));
    setActiveHint(null);
    setShowWhy(false);
    setHintsUsed(0);
    setMistakesMade(0);
    setWon(false);
    setWinEval(null);
    setCommentary(
      `Let's solve ${next.title}! Every row, column, and colored box needs one of each.`
    );
    void speak(`${next.title}. Tap an empty square to begin!`);
  }, []);

  const handleSelectDifficulty = (tier: SudokuDifficulty) => {
    const matches = JUNIOR_SUDOKU_PUZZLES.map((p, idx) => ({ p, idx })).filter(
      ({ p }) => p.difficulty === tier
    );
    if (!matches.length) return;
    const unfinished = matches.find(({ p }) => !completedIds.has(p.id));
    sfx.tap();
    loadPuzzle(unfinished ? unfinished.idx : matches[0].idx);
  };

  const triggerVictory = useCallback(
    (usedHints: number, totalMistakes: number) => {
      sfx.chest();
      setWon(true);
      setActiveHint(null);
      setShowWhy(false);
      setCompletedIds((prev) => new Set([...prev, puzzle.id]));
      awardStars(profile.id, 5);
      onComplete?.({ correct: 1, total: 1 });

      const struggled = usedHints >= 2 || totalMistakes >= 3;
      const mastered = usedHints === 0 && totalMistakes <= 1;

      let nextIdx = (puzzleIndex + 1) % JUNIOR_SUDOKU_PUZZLES.length;
      let headline = 'Sudoku Solved! 🧩🎉';
      let detail = `Every row, column, and colored box in ${puzzle.title} is complete!`;
      let btnText = 'Next Puzzle ▶';

      if (struggled) {
        const peers = JUNIOR_SUDOKU_PUZZLES.map((p, idx) => ({ p, idx })).filter(
          ({ p, idx }) => p.difficulty === puzzle.difficulty && idx !== puzzleIndex
        );
        const uncompletedPeer = peers.find(({ p }) => !completedIds.has(p.id));
        nextIdx = uncompletedPeer ? uncompletedPeer.idx : peers[0]?.idx ?? puzzleIndex;
        headline = 'Great Persistence! 🌟🧩';
        detail = `You stuck with it and solved every single square! Let's try another ${puzzle.difficulty} puzzle to build confidence.`;
        btnText = `More ${puzzle.difficulty} ▶`;
      } else if (mastered) {
        const tierOrder: SudokuDifficulty[] = ['Junior', 'Beginner', 'Intermediate', 'Advanced'];
        const curTierIdx = tierOrder.indexOf(puzzle.difficulty);
        const nextTier = tierOrder[Math.min(curTierIdx + 1, tierOrder.length - 1)];
        const inSameTier = JUNIOR_SUDOKU_PUZZLES.map((p, idx) => ({ p, idx })).filter(
          ({ p, idx }) => p.difficulty === puzzle.difficulty && idx > puzzleIndex
        );
        if (inSameTier.length > 0) {
          nextIdx = inSameTier[0].idx;
        } else if (nextTier !== puzzle.difficulty) {
          const firstNext = JUNIOR_SUDOKU_PUZZLES.findIndex((p) => p.difficulty === nextTier);
          if (firstNext >= 0) nextIdx = firstNext;
        }
        headline = 'Master Detective! 🏆✨';
        detail = `Zero hints needed! Your deduction skills are super sharp, ${playerName}!`;
        btnText = 'Level Up ▶';
      }

      setWinEval({ headline, detail, nextIndex: nextIdx, btnText });
      void speak(`${headline} ${detail}`);
    },
    [completedIds, onComplete, playerName, profile.id, puzzle, puzzleIndex]
  );

  const placeValueAt = (r: number, c: number, val: number) => {
    if (won) return;
    if (puzzle.givens[r][c] !== 0) return;

    const prevBoard = board.map((row) => [...row]);
    const nextBoard = board.map((row) => [...row]);
    nextBoard[r][c] = val;

    setHistory((h) => [...h, prevBoard]);
    setBoard(nextBoard);
    setActiveHint(null);
    setShowWhy(false);

    if (val === 0) {
      sfx.soft();
      setCommentary(`Cleared Row ${r + 1}, Column ${c + 1}.`);
      return;
    }

    const nextConflicts = findConflicts(nextBoard, puzzle.boxRows, puzzle.boxCols);
    const label = symbolDisplayName(val, symbolMode);
    if (nextConflicts.has(`${r},${c}`)) {
      sfx.soft();
      setMistakesMade((m) => m + 1);
      const msg = `Oops! There is already a ${label} in that row, column, or colored box. Try another one!`;
      setCommentary(msg);
      void speak(msg);
      return;
    }

    sfx.good();
    if (isSudokuSolved(nextBoard, puzzle.boxRows, puzzle.boxCols)) {
      triggerVictory(hintsUsed, mistakesMade);
      return;
    }

    const nextEmpty = findFirstEmptyCell(nextBoard);
    if (nextEmpty) setSelectedCell(nextEmpty);
    setCommentary(`Nice! ${label} fits cleanly at Row ${r + 1}, Column ${c + 1}!`);
  };

  const handlePickToken = (val: number) => {
    if (won) return;
    let target = selectedCell;
    if (!target || puzzle.givens[target[0]][target[1]] !== 0) {
      target = findFirstEmptyCell(board);
      if (target) setSelectedCell(target);
    }
    if (!target) return;
    placeValueAt(target[0], target[1], val);
  };

  const handleUndo = () => {
    if (won || history.length === 0) return;
    sfx.soft();
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setBoard(prev);
    setActiveHint(null);
    setShowWhy(false);
    setCommentary('Undid your last move!');
  };

  const handleReset = () => {
    if (won) return;
    sfx.soft();
    const fresh = puzzle.givens.map((row) => [...row]);
    setBoard(fresh);
    setHistory([]);
    setSelectedCell(findFirstEmptyCell(fresh));
    setActiveHint(null);
    setShowWhy(false);
    setCommentary('Board reset! Ready for a fresh try.');
  };

  const handleHint = () => {
    if (won) return;
    const hint = getSudokuHint(puzzle, board, symbolMode);
    if (!hint) return;
    sfx.tap();
    setActiveHint(hint);
    setShowWhy(true);
    setSelectedCell([hint.row, hint.col]);
    setHintsUsed((n) => n + 1);
    setCommentary(hint.headline);
    void speak(`${hint.headline} ${hint.why}`);
  };

  const handleFillOneSpot = () => {
    if (won) return;
    const hint = activeHint || getSudokuHint(puzzle, board, symbolMode);
    if (!hint) return;
    setHintsUsed((n) => n + 1);
    setSelectedCell([hint.row, hint.col]);
    placeValueAt(hint.row, hint.col, hint.targetValue);
  };

  const cellPx = puzzle.size === 4 ? 78 : 54;
  const tokenSvgPx = puzzle.size === 4 ? 54 : 38;

  const isCellInHintScope = (r: number, c: number): boolean => {
    if (!activeHint) return false;
    if (activeHint.focusScope === 'row') return r === activeHint.row;
    if (activeHint.focusScope === 'col') return c === activeHint.col;
    if (activeHint.focusScope === 'box') {
      return (
        Math.floor(r / puzzle.boxRows) === Math.floor(activeHint.row / puzzle.boxRows) &&
        Math.floor(c / puzzle.boxCols) === Math.floor(activeHint.col / puzzle.boxCols)
      );
    }
    return r === activeHint.row || c === activeHint.col;
  };

  return (
    <div
      className={`screen junior-sudoku-screen theme-${theme.id}`}
      style={{ maxWidth: '1080px', margin: '0 auto', width: '100%' }}
    >
      {/* Top Header */}
      <header className="topbar" style={{ width: '100%', marginBottom: '6px' }}>
        <button className="back" onClick={onExit} aria-label="Back to Island">
          ⬅
        </button>
        <div style={{ flex: 1, textAlign: 'left' }}>
          <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 800, color: '#fff' }}>
            🧩 Junior Sudoku
          </h2>
          <span style={{ fontSize: '13px', color: '#fef08a' }}>
            {puzzle.title} · {puzzle.size}×{puzzle.size} · {emptyCount} spots left
          </span>
        </div>
        <div className="row align-center gap-8">
          <button
            className="chip-btn"
            style={{ padding: '6px 14px', fontSize: '13px' }}
            onClick={() => setShowPuzzlesModal(true)}
          >
            📋 Puzzles ({puzzleIndex + 1}/{JUNIOR_SUDOKU_PUZZLES.length})
          </button>
          <span
            className="badge-pill"
            style={{
              background: 'rgba(0,0,0,0.35)',
              color: '#fff',
              fontSize: '15px',
              padding: '4px 14px',
              borderRadius: '20px',
              fontWeight: 800,
            }}
          >
            ⭐ {profile.stars || 0}
          </span>
        </div>
      </header>

      {/* Difficulty Tier Selector Pills */}
      <div
        className="row justify-center align-center gap-8"
        style={{ flexWrap: 'wrap', marginBottom: '10px' }}
        role="group"
        aria-label="Difficulty levels"
      >
        {SUDOKU_DIFFICULTIES.map((tier) => {
          const isActive = puzzle.difficulty === tier.key;
          const tierPuzzles = JUNIOR_SUDOKU_PUZZLES.filter((p) => p.difficulty === tier.key);
          const doneCount = tierPuzzles.filter((p) => completedIds.has(p.id)).length;
          return (
            <button
              key={tier.key}
              type="button"
              className="chip-btn"
              aria-label={`Difficulty ${tier.label}`}
              aria-pressed={isActive}
              onClick={() => handleSelectDifficulty(tier.key)}
              style={{
                padding: '4px 13px',
                fontSize: '13px',
                fontWeight: 800,
                borderRadius: '20px',
                minHeight: '34px',
                background: isActive ? tier.color : 'rgba(15, 23, 42, 0.58)',
                color: isActive ? '#0f172a' : '#f8fafc',
                border: isActive ? '2px solid #ffffff' : `2px solid ${tier.color}`,
              }}
            >
              {tier.badge} {tier.label} ({doneCount}/{tierPuzzles.length})
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Widescreen Stage */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'flex-start',
          gap: '20px',
          width: '100%',
        }}
      >
        {/* Left Column: Sudoku Board (pure Flexbox rows for 100% iOS 9.3.5 compatibility) */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <div
            role="grid"
            aria-label={`${puzzle.size} by ${puzzle.size} Sudoku Board`}
            style={{
              display: 'inline-block',
              background: '#1e293b',
              padding: '10px',
              borderRadius: '22px',
              border: '4px solid #38bdf8',
              boxShadow: '0 12px 28px rgba(0,0,0,0.35)',
            }}
          >
            {board.map((row, r) => {
              const isBoxBottom = (r + 1) % puzzle.boxRows === 0 && r < puzzle.size - 1;
              return (
                <div
                  key={r}
                  role="row"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    marginBottom: isBoxBottom ? '8px' : r < puzzle.size - 1 ? '4px' : 0,
                  }}
                >
                  {row.map((val, c) => {
                    const isGiven = puzzle.givens[r][c] !== 0;
                    const isSelected = selectedCell?.[0] === r && selectedCell?.[1] === c;
                    const isConflict = conflicts.has(`${r},${c}`);
                    const isHintCell = activeHint?.row === r && activeHint?.col === c;
                    const inScope = isCellInHintScope(r, c);
                    const isBoxRight = (c + 1) % puzzle.boxCols === 0 && c < puzzle.size - 1;
                    const boxTint = getBoxTint(r, c, puzzle.size, puzzle.boxRows, puzzle.boxCols);
                    const cellLabel = val
                      ? symbolDisplayName(val, symbolMode)
                      : 'Empty';

                    return (
                      <button
                        key={c}
                        type="button"
                        role="gridcell"
                        className={isGiven ? undefined : 'option-tile'}
                        data-autofocus={
                          selectedCell?.[0] === r && selectedCell?.[1] === c ? '' : undefined
                        }
                        aria-label={`Row ${r + 1} Col ${c + 1}, ${cellLabel}${isGiven ? ', locked clue' : ''}`}
                        aria-selected={isSelected}
                        onClick={() => {
                          if (isGiven) {
                            sfx.tap();
                            setCommentary(
                              `${symbolDisplayName(val, symbolMode)} is a starting clue! Tap an empty square to fill it.`
                            );
                            return;
                          }
                          sfx.tap();
                          setSelectedCell([r, c]);
                        }}
                        style={{
                          width: `${cellPx}px`,
                          height: `${cellPx}px`,
                          minWidth: `${cellPx}px`,
                          minHeight: `${cellPx}px`,
                          marginRight: isBoxRight ? '8px' : c < puzzle.size - 1 ? '4px' : 0,
                          marginTop: 0,
                          marginBottom: 0,
                          marginLeft: 0,
                          padding: 0,
                          borderRadius: '14px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          position: 'relative',
                          cursor: isGiven ? 'default' : 'pointer',
                          background: isConflict
                            ? '#fef3c7'
                            : isHintCell
                            ? '#bbf7d0'
                            : isSelected
                            ? '#ffffff'
                            : inScope
                            ? '#f0f9ff'
                            : boxTint,
                          border: isConflict
                            ? '3px solid #f59e0b'
                            : isHintCell
                            ? '3px solid #16a34a'
                            : isSelected
                            ? '4px solid #f59e0b'
                            : isGiven
                            ? '2px solid rgba(15, 23, 42, 0.22)'
                            : '2px dashed rgba(15, 23, 42, 0.3)',
                          boxShadow: isSelected
                            ? '0 0 0 3px rgba(251, 191, 36, 0.55)'
                            : isGiven
                            ? 'inset 0 2px 4px rgba(255,255,255,0.65)'
                            : 'none',
                        }}
                      >
                        {val > 0 ? (
                          <SudokuTokenSvg value={val} mode={symbolMode} sizePx={tokenSvgPx} />
                        ) : (
                          <span
                            style={{
                              fontSize: puzzle.size === 4 ? '22px' : '16px',
                              fontWeight: 800,
                              color: isSelected ? '#f59e0b' : 'rgba(15, 23, 42, 0.25)',
                            }}
                          >
                            {isSelected ? '?' : '·'}
                          </span>
                        )}
                        {isGiven && (
                          <span
                            aria-hidden="true"
                            style={{
                              position: 'absolute',
                              bottom: '2px',
                              right: '4px',
                              fontSize: '9px',
                              opacity: 0.45,
                            }}
                          >
                            🔒
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Companion + Symbol Mode + Token Picker + Helpers */}
        <div
          style={{
            flex: '1 1 360px',
            maxWidth: '460px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          {/* Companion Dialogue Card */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.72)',
              borderRadius: '20px',
              padding: '12px 14px',
              border: '2px solid rgba(255,255,255,0.22)',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              textAlign: 'left',
            }}
          >
            <HelperAvatar theme={theme} size={46} mood={won ? 'cheer' : 'talking'} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '12px', fontWeight: 800, color: '#fde047', marginBottom: '2px' }}>
                {companionName} says:
              </div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#f8fafc', lineHeight: 1.3 }}>
                {commentary}
              </div>
            </div>
          </div>

          {/* Hint "Why?" Pedagogical Box */}
          {activeHint && showWhy && (
            <div
              style={{
                background: 'linear-gradient(135deg, #ecfdf5, #d1fae5)',
                color: '#064e3b',
                borderRadius: '18px',
                padding: '10px 14px',
                border: '2px solid #34d399',
                textAlign: 'left',
                fontSize: '13px',
                fontWeight: 700,
              }}
            >
              <div style={{ fontWeight: 900, marginBottom: '3px', color: '#047857' }}>
                💡 Why this works:
              </div>
              <div>{activeHint.why}</div>
            </div>
          )}

          {/* Symbol Mode Toggle: Animals / Numbers / Shapes */}
          <div
            className="row justify-center align-center gap-8"
            style={{ flexWrap: 'wrap' }}
            role="group"
            aria-label="Symbol Mode"
          >
            {(
              [
                { key: 'animals', label: '🦁 Animals' },
                { key: 'numbers', label: '🔢 Numbers' },
                { key: 'shapes', label: '⭐ Shapes' },
              ] as { key: SymbolMode; label: string }[]
            ).map((m) => {
              const active = symbolMode === m.key;
              return (
                <button
                  key={m.key}
                  type="button"
                  className="chip-btn"
                  aria-pressed={active}
                  onClick={() => {
                    sfx.tap();
                    setSymbolMode(m.key);
                  }}
                  style={{
                    padding: '5px 14px',
                    fontSize: '13px',
                    fontWeight: 800,
                    borderRadius: '18px',
                    minHeight: '34px',
                    background: active ? '#facc15' : 'rgba(15, 23, 42, 0.6)',
                    color: active ? '#0f172a' : '#f8fafc',
                    border: active ? '2px solid #ffffff' : '2px solid rgba(255,255,255,0.28)',
                  }}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          {/* Token Picker Tray */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.58)',
              borderRadius: '22px',
              padding: '14px',
              border: '2px solid rgba(255,255,255,0.2)',
            }}
          >
            <div
              style={{
                fontSize: '13px',
                fontWeight: 800,
                color: '#fef08a',
                marginBottom: '10px',
                textAlign: 'center',
              }}
            >
              {selectedCell
                ? `Tap to place at Row ${selectedCell[0] + 1}, Col ${selectedCell[1] + 1}:`
                : 'Select an empty square on the board'}
            </div>
            <div
              role="group"
              aria-label="Token Picker"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '8px',
              }}
            >
              {Array.from({ length: puzzle.size }, (_, idx) => idx + 1).map((val) => {
                const meta = SYMBOL_CATALOG[val];
                const name = symbolDisplayName(val, symbolMode);
                const isHintTarget = activeHint?.targetValue === val;
                return (
                  <button
                    key={val}
                    type="button"
                    className="option-tile"
                    aria-label={`Place ${name}`}
                    onClick={() => handlePickToken(val)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: puzzle.size === 4 ? '92px' : '82px',
                      minHeight: '78px',
                      padding: '6px 4px',
                      margin: '3px',
                      borderRadius: '18px',
                      background: isHintTarget ? '#bbf7d0' : meta.bgTint,
                      color: '#0f172a',
                      border: isHintTarget
                        ? '3px solid #16a34a'
                        : `3px solid ${meta.color}`,
                      fontWeight: 800,
                      fontSize: '12px',
                    }}
                  >
                    <SudokuTokenSvg value={val} mode={symbolMode} sizePx={42} />
                    <span style={{ marginTop: '2px' }}>{name}</span>
                  </button>
                );
              })}

              {/* Clear Spot Button */}
              <button
                type="button"
                className="option-tile"
                aria-label="Clear Spot"
                onClick={() => handlePickToken(0)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '82px',
                  minHeight: '78px',
                  padding: '6px 4px',
                  margin: '3px',
                  borderRadius: '18px',
                  background: '#f1f5f9',
                  color: '#334155',
                  border: '3px solid #94a3b8',
                  fontWeight: 800,
                  fontSize: '12px',
                }}
              >
                <span style={{ fontSize: '28px', lineHeight: 1.2 }}>🧹</span>
                <span>Clear</span>
              </button>
            </div>
          </div>

          {/* Scaffolding & Utility Action Row */}
          <div
            className="row justify-center align-center gap-8"
            style={{ flexWrap: 'wrap' }}
          >
            <button
              type="button"
              className="btn"
              onClick={handleHint}
              style={{
                padding: '8px 14px',
                fontSize: '14px',
                fontWeight: 800,
                background: '#fef08a',
                color: '#713f12',
              }}
            >
              💡 Hint
            </button>
            {activeHint && (
              <button
                type="button"
                className="btn"
                onClick={() => setShowWhy((v) => !v)}
                style={{
                  padding: '8px 14px',
                  fontSize: '14px',
                  fontWeight: 800,
                  background: '#d1fae5',
                  color: '#065f46',
                }}
              >
                ❓ Why?
              </button>
            )}
            <button
              type="button"
              className="btn"
              onClick={handleFillOneSpot}
              style={{
                padding: '8px 14px',
                fontSize: '14px',
                fontWeight: 800,
                background: '#bae6fd',
                color: '#0c4a6e',
              }}
            >
              ▶ Fill 1 Spot
            </button>
            <button
              type="button"
              className="btn"
              disabled={history.length === 0}
              onClick={handleUndo}
              style={{ padding: '8px 14px', fontSize: '14px', fontWeight: 800 }}
            >
              ↩ Undo
            </button>
            <button
              type="button"
              className="btn"
              onClick={handleReset}
              style={{ padding: '8px 14px', fontSize: '14px', fontWeight: 800 }}
            >
              ↺ Reset
            </button>
          </div>
        </div>
      </div>

      {/* Win Modal */}
      {won && (
        <div className="overlay" style={{ zIndex: 100 }}>
          <Confetti />
          <div
            className="card"
            style={{
              maxWidth: '460px',
              padding: '26px',
              textAlign: 'center',
              background: 'linear-gradient(145deg, #ffffff, #ecfdf5)',
              borderRadius: '30px',
              border: '5px solid #10b981',
              color: '#0f172a',
            }}
          >
            <div style={{ fontSize: '50px', marginBottom: '6px' }}>🧩🌟🎉</div>
            <h1 style={{ fontSize: '25px', margin: '0 0 8px', color: '#047857' }}>
              {winEval?.headline || 'Sudoku Solved!'}
            </h1>
            <p style={{ fontSize: '15px', margin: '0 0 14px', color: '#334155' }}>
              {winEval?.detail}
            </p>
            <div
              style={{
                display: 'inline-block',
                background: '#fef08a',
                color: '#854d0e',
                fontWeight: 800,
                padding: '6px 16px',
                borderRadius: '20px',
                marginBottom: '18px',
              }}
            >
              ⭐ +5 Stars Earned! ⭐
            </div>
            <div className="row justify-center gap-10" style={{ flexWrap: 'wrap' }}>
              <button
                className="btn primary big"
                data-autofocus
                onClick={() =>
                  loadPuzzle(
                    winEval ? winEval.nextIndex : (puzzleIndex + 1) % JUNIOR_SUDOKU_PUZZLES.length
                  )
                }
              >
                {winEval?.btnText || 'Next Puzzle ▶'}
              </button>
              <button className="btn" onClick={() => loadPuzzle(puzzleIndex)}>
                ↺ Replay
              </button>
              <button className="btn" onClick={onExit}>
                🗺️ Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Puzzles Selector Modal */}
      {showPuzzlesModal && (
        <div
          className="overlay"
          style={{ zIndex: 90 }}
          onClick={() => setShowPuzzlesModal(false)}
        >
          <div
            className="card"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '580px',
              maxHeight: '84vh',
              overflowY: 'auto',
              padding: '22px',
              borderRadius: '26px',
              background: '#1e293b',
              color: '#f8fafc',
            }}
          >
            <div className="row justify-between align-center" style={{ marginBottom: '12px' }}>
              <h2 style={{ margin: 0, fontSize: '20px', color: '#fde047' }}>
                📋 Choose a Sudoku Puzzle ({JUNIOR_SUDOKU_PUZZLES.length} Total)
              </h2>
              <button className="btn mini" onClick={() => setShowPuzzlesModal(false)}>
                ✕
              </button>
            </div>

            <div
              className="row justify-center gap-8"
              style={{ flexWrap: 'wrap', marginBottom: '14px' }}
            >
              <button
                type="button"
                className="chip-btn"
                onClick={() => setModalTierFilter('All')}
                style={{
                  padding: '5px 12px',
                  fontSize: '12px',
                  fontWeight: 800,
                  borderRadius: '16px',
                  minHeight: '32px',
                  background: modalTierFilter === 'All' ? '#fde047' : '#334155',
                  color: modalTierFilter === 'All' ? '#0f172a' : '#e2e8f0',
                }}
              >
                All ({JUNIOR_SUDOKU_PUZZLES.length})
              </button>
              {SUDOKU_DIFFICULTIES.map((tier) => {
                const active = modalTierFilter === tier.key;
                const count = JUNIOR_SUDOKU_PUZZLES.filter((p) => p.difficulty === tier.key).length;
                return (
                  <button
                    key={tier.key}
                    type="button"
                    className="chip-btn"
                    onClick={() => setModalTierFilter(tier.key)}
                    style={{
                      padding: '5px 12px',
                      fontSize: '12px',
                      fontWeight: 800,
                      borderRadius: '16px',
                      minHeight: '32px',
                      background: active ? tier.color : '#334155',
                      color: active ? '#0f172a' : '#e2e8f0',
                      border: active ? '2px solid #fff' : `1px solid ${tier.color}`,
                    }}
                  >
                    {tier.badge} {tier.label} ({count})
                  </button>
                );
              })}
            </div>

            {SUDOKU_DIFFICULTIES.filter(
              (t) => modalTierFilter === 'All' || modalTierFilter === t.key
            ).map((tier) => {
              const lvls = JUNIOR_SUDOKU_PUZZLES.filter((p) => p.difficulty === tier.key);
              return (
                <div key={tier.key} style={{ marginBottom: '14px', textAlign: 'left' }}>
                  <div
                    style={{
                      fontSize: '13px',
                      fontWeight: 800,
                      color: tier.color,
                      marginBottom: '6px',
                    }}
                  >
                    {tier.badge} {tier.label} ({tier.range})
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {lvls.map((lvl) => {
                      const isCur = lvl.id === puzzle.id;
                      const isDone = completedIds.has(lvl.id);
                      return (
                        <button
                          key={lvl.id}
                          type="button"
                          className="btn"
                          aria-label={`Puzzle #${lvl.id}, ${lvl.size}x${lvl.size}`}
                          onClick={() => {
                            const idx = JUNIOR_SUDOKU_PUZZLES.findIndex((x) => x.id === lvl.id);
                            loadPuzzle(idx);
                            setShowPuzzlesModal(false);
                          }}
                          style={{
                            padding: '6px 12px',
                            margin: '3px',
                            borderRadius: '14px',
                            fontSize: '13px',
                            background: isCur ? '#fde047' : isDone ? '#065f46' : '#334155',
                            color: isCur ? '#0f172a' : '#fff',
                          }}
                        >
                          <b>#{lvl.id}</b> · {lvl.size}×{lvl.size} {isDone ? '⭐' : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
