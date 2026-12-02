import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { awardStars } from '../core/engine';
import { useBackHandler } from '../core/nav';
import { sfx, speak, stopSpeaking } from '../core/speech';
import type { MiniAppProps } from '../core/types';
import { Confetti, HelperAvatar } from '../ui/Art';
import {
  BOARD_SIZES,
  checkWin,
  chooseAIMove,
  CONNECT_FOUR_DIFFICULTIES,
  createEmptyBoard,
  dropPiece,
  evaluateAdaptiveDifficulty,
  getColumnLabel,
  getConnectFourHint,
  getDropRow,
  isBoardFull,
  type AdaptiveRecommendation,
  type Board,
  type BoardSizeKey,
  type ConnectFourDifficulty,
  type ConnectFourHint,
  type HintCategory,
  type Player,
} from './connectFourLogic';

interface HistorySnapshot {
  board: Board;
  turn: Player;
  moveCount: number;
  lastMove: [number, number] | null;
}

const CATEGORY_BADGES: Record<HintCategory, { label: string; bg: string; fg: string; border: string }> = {
  win: { label: '🏆 Winning Move!', bg: '#dcfce7', fg: '#166534', border: '#22c55e' },
  block: { label: '🛡️ Block Threat!', bg: '#fef3c7', fg: '#92400e', border: '#f59e0b' },
  fork: { label: '⚡ Double Trap!', bg: '#f3e8ff', fg: '#6b21a8', border: '#a855f7' },
  build: { label: '🧱 Build 3-in-a-Row!', bg: '#dbeafe', fg: '#1e40af', border: '#3b82f6' },
  center: { label: '🎯 Center Strategy!', bg: '#e0f2fe', fg: '#0369a1', border: '#0ea5e9' },
};

// SVG coordinate constants
const CELL = 68;
const PAD_X = 28;
const PAD_TOP = 16;
const PAD_BOTTOM = 28;

function starPoints(cx: number, cy: number, outerR: number, innerR: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

export default function ConnectFour({ profile, theme, onExit, onComplete }: MiniAppProps) {
  const playerName = profile.name || 'Rowan';
  const companionName = theme.helper.name || 'Buddy';

  const [mode, setMode] = useState<'1p' | '2p'>('1p');
  const [boardSize, setBoardSize] = useState<BoardSizeKey>('junior');
  const [difficulty, setDifficulty] = useState<ConnectFourDifficulty>(() =>
    (profile.age ?? 5) <= 5 ? 'Gentle' : 'Smart'
  );

  const sizeCfg = BOARD_SIZES[boardSize];
  const [board, setBoard] = useState<Board>(() => createEmptyBoard(sizeCfg.rows, sizeCfg.cols));
  const [turn, setTurn] = useState<Player>(1);
  const [history, setHistory] = useState<HistorySnapshot[]>([]);
  const [moveCount, setMoveCount] = useState(0);
  const [lastMove, setLastMove] = useState<[number, number] | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [activeHint, setActiveHint] = useState<ConnectFourHint | null>(null);
  const [showWhyCallout, setShowWhyCallout] = useState(false);
  const [aiThinking, setAiThinking] = useState(false);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [commentary, setCommentary] = useState<string>(
    `Drop discs to connect 4 in a row — across, up & down, or diagonally!`
  );
  const [adaptiveRec, setAdaptiveRec] = useState<AdaptiveRecommendation | null>(null);
  const [reviewingBoard, setReviewingBoard] = useState(false);

  const colBtnRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const aiTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const p2Name = mode === '1p' ? companionName : 'Grown-up / Friend';

  const winResult = useMemo(() => checkWin(board), [board]);
  const boardFull = useMemo(() => !winResult && isBoardFull(board), [board, winResult]);
  const gameOver = Boolean(winResult || boardFull);

  const winningCellSet = useMemo(() => {
    const s = new Set<string>();
    if (winResult) {
      for (let i = 0; i < winResult.line.length; i++) {
        s.add(`${winResult.line[i][0]},${winResult.line[i][1]}`);
      }
    }
    return s;
  }, [winResult]);

  const clearAiTimer = useCallback(() => {
    if (aiTimerRef.current) {
      clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
  }, []);

  const focusCenterColumn = useCallback((cols: number) => {
    const midCol = Math.floor(cols / 2);
    setTimeout(() => {
      colBtnRefs.current[midCol]?.focus();
    }, 50);
  }, []);

  // Greet on mount & clean up timers/speech on unmount
  useEffect(() => {
    stopSpeaking();
    const welcome = `Welcome to Connect Four, ${playerName}! Connect four discs in a row to win!`;
    setCommentary(welcome);
    void speak(welcome);
    focusCenterColumn(BOARD_SIZES.junior.cols);
    return () => {
      clearAiTimer();
      stopSpeaking();
    };
  }, [playerName, clearAiTimer, focusCenterColumn]);

  // Reset board helper for new game / mode / size / difficulty changes
  const startNewGame = useCallback(
    (
      nextMode: '1p' | '2p' = mode,
      nextSize: BoardSizeKey = boardSize,
      nextDiff: ConnectFourDifficulty = difficulty,
      announce?: string
    ) => {
      clearAiTimer();
      const cfg = BOARD_SIZES[nextSize];
      setMode(nextMode);
      setBoardSize(nextSize);
      setDifficulty(nextDiff);
      setBoard(createEmptyBoard(cfg.rows, cfg.cols));
      setTurn(1);
      setHistory([]);
      setMoveCount(0);
      setLastMove(null);
      setHintsUsed(0);
      setActiveHint(null);
      setShowWhyCallout(false);
      setAiThinking(false);
      setAdaptiveRec(null);
      setReviewingBoard(false);

      const msg =
        announce ||
        (nextMode === '2p'
          ? `2-Player Couch Mode (${cfg.label})! ${playerName} goes first with Ruby Star discs!`
          : `New ${cfg.label} match vs ${companionName} (${nextDiff})! Your turn, ${playerName}!`);
      setCommentary(msg);
      focusCenterColumn(cfg.cols);
    },
    [mode, boardSize, difficulty, clearAiTimer, playerName, companionName, focusCenterColumn]
  );

  // Back button closes game-over overlay into board review before exiting app
  useBackHandler(
    useCallback(() => {
      if (gameOver && !reviewingBoard) {
        setReviewingBoard(true);
        return true;
      }
      return false;
    }, [gameOver, reviewingBoard]),
    gameOver && !reviewingBoard
  );

  // Handle game completion rewards & adaptive coaching
  const finishMatch = useCallback(
    (finalBoard: Board, winnerPlayer: Player | 0, usedHintsCount: number) => {
      setAiThinking(false);
      setActiveHint(null);
      setShowWhyCallout(false);
      setReviewingBoard(false);

      if (mode === '1p') {
        if (winnerPlayer === 1) {
          sfx.chest();
          const starsEarned = usedHintsCount === 0 ? 4 : 3;
          awardStars(profile.id, starsEarned);
          setScores(([s1, s2]) => [s1 + 1, s2]);
          const rec = evaluateAdaptiveDifficulty('win', difficulty, usedHintsCount, playerName);
          setAdaptiveRec(rec);
          setCommentary(rec.message);
          void speak(`${playerName} connected four in a row! ${rec.message}`);
        } else if (winnerPlayer === 2) {
          sfx.soft();
          awardStars(profile.id, 1);
          setScores(([s1, s2]) => [s1, s2 + 1]);
          const rec = evaluateAdaptiveDifficulty('loss', difficulty, usedHintsCount, playerName);
          setAdaptiveRec(rec);
          setCommentary(rec.message);
          void speak(`${companionName} connected four! ${rec.message}`);
        } else {
          sfx.star();
          awardStars(profile.id, 2);
          const rec = evaluateAdaptiveDifficulty('draw', difficulty, usedHintsCount, playerName);
          setAdaptiveRec(rec);
          setCommentary(rec.message);
          void speak(rec.message);
        }
      } else {
        // 2-Player Couch Mode
        if (winnerPlayer === 1) {
          sfx.chest();
          awardStars(profile.id, 3);
          setScores(([s1, s2]) => [s1 + 1, s2]);
          const msg = `${playerName} connected 4 Ruby Star discs in a row! Amazing win!`;
          setAdaptiveRec(null);
          setCommentary(msg);
          void speak(msg);
        } else if (winnerPlayer === 2) {
          sfx.chest();
          awardStars(profile.id, 3);
          setScores(([s1, s2]) => [s1, s2 + 1]);
          const msg = `${p2Name} connected 4 Golden Crown discs! Awesome 2-player match!`;
          setAdaptiveRec(null);
          setCommentary(msg);
          void speak(msg);
        } else if (isBoardFull(finalBoard)) {
          sfx.star();
          awardStars(profile.id, 2);
          const msg = `It's a full-board tie! Great teamwork and blocking from both players!`;
          setAdaptiveRec(null);
          setCommentary(msg);
          void speak(msg);
        }
      }
    },
    [mode, difficulty, profile.id, playerName, companionName, p2Name]
  );

  // Drop a disc into `col`
  const handleDropColumn = useCallback(
    (col: number) => {
      if (gameOver || aiThinking) return;
      if (mode === '1p' && turn !== 1) return;

      const targetRow = getDropRow(board, col);
      if (targetRow === -1) {
        sfx.soft();
        const fullMsg = `Column ${getColumnLabel(col)} is full! Pick another column with space at the top.`;
        setCommentary(fullMsg);
        return;
      }

      sfx.tap();

      // Record snapshot for Undo:
      // - In 1P mode, saving right before Player 1's move means Undo reverts BOTH AI's reply & Player 1's move (the pair)!
      // - In 2P mode, saving before every turn means Undo reverts the last single move!
      const snapshot: HistorySnapshot = {
        board: board.map((r) => r.slice()),
        turn,
        moveCount,
        lastMove,
      };
      setHistory((prev) => [...prev, snapshot]);

      const nextBoard = dropPiece(board, col, turn);
      const nextMoveCount = moveCount + 1;
      setBoard(nextBoard);
      setMoveCount(nextMoveCount);
      setLastMove([targetRow, col]);
      setActiveHint(null);
      setShowWhyCallout(false);

      // Keep TV remote focus anchored on the active column (or nearest open column if that drop filled it)
      requestAnimationFrame(() => {
        if (nextBoard[0][col] === 0) {
          colBtnRefs.current[col]?.focus();
        } else {
          for (let d = 1; d < sizeCfg.cols; d++) {
            if (col - d >= 0 && nextBoard[0][col - d] === 0) {
              colBtnRefs.current[col - d]?.focus();
              break;
            }
            if (col + d < sizeCfg.cols && nextBoard[0][col + d] === 0) {
              colBtnRefs.current[col + d]?.focus();
              break;
            }
          }
        }
      });

      const win = checkWin(nextBoard);
      if (win) {
        finishMatch(nextBoard, win.winner, hintsUsed);
        return;
      }
      if (isBoardFull(nextBoard)) {
        finishMatch(nextBoard, 0, hintsUsed);
        return;
      }

      if (mode === '2p') {
        const nextTurn: Player = turn === 1 ? 2 : 1;
        setTurn(nextTurn);
        const nextActor = nextTurn === 1 ? `${playerName}'s turn (Ruby Star)` : `${p2Name}'s turn (Golden Crown)`;
        setCommentary(`Dropped in Column ${getColumnLabel(col)}! Now it's ${nextActor}!`);
        return;
      }

      // 1-Player vs Buddy AI turn
      setTurn(2);
      setAiThinking(true);
      setCommentary(`${companionName} is thinking of a move...`);

      clearAiTimer();
      const currentHintsUsed = hintsUsed;
      aiTimerRef.current = setTimeout(() => {
        aiTimerRef.current = null;
        const aiCol = chooseAIMove(nextBoard, 2, difficulty);
        if (aiCol === -1) {
          setAiThinking(false);
          return;
        }
        const aiRow = getDropRow(nextBoard, aiCol);
        const afterAiBoard = dropPiece(nextBoard, aiCol, 2);
        sfx.tap();
        setBoard(afterAiBoard);
        setMoveCount((c) => c + 1);
        setLastMove([aiRow, aiCol]);
        setAiThinking(false);

        const aiWin = checkWin(afterAiBoard);
        if (aiWin) {
          finishMatch(afterAiBoard, aiWin.winner, currentHintsUsed);
          return;
        }
        if (isBoardFull(afterAiBoard)) {
          finishMatch(afterAiBoard, 0, currentHintsUsed);
          return;
        }

        setTurn(1);
        setCommentary(
          `${companionName} dropped in Column ${getColumnLabel(aiCol)}! Your turn, ${playerName}!`
        );
      }, 360);
    },
    [
      gameOver,
      aiThinking,
      mode,
      turn,
      board,
      moveCount,
      lastMove,
      sizeCfg.cols,
      hintsUsed,
      difficulty,
      playerName,
      p2Name,
      companionName,
      clearAiTimer,
      finishMatch,
    ]
  );

  // Undo: reverts last pair of moves in 1P (or cancels pending AI move), or last single move in 2P
  const handleUndo = useCallback(() => {
    if (history.length === 0) return;
    clearAiTimer();
    sfx.soft();

    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setBoard(prev.board);
    setTurn(prev.turn);
    setMoveCount(prev.moveCount);
    setLastMove(prev.lastMove);
    setAiThinking(false);
    setActiveHint(null);
    setShowWhyCallout(false);
    setAdaptiveRec(null);
    setReviewingBoard(false);

    const msg =
      mode === '1p'
        ? `Undid the last pair of moves! Pick a column, ${playerName}!`
        : `Undid the last move! Back to ${prev.turn === 1 ? playerName : p2Name}'s turn.`;
    setCommentary(msg);
  }, [history, clearAiTimer, mode, playerName, p2Name]);

  // Ask for Hint
  const handleAskHint = useCallback(() => {
    if (gameOver || aiThinking) return;
    sfx.star();
    setHintsUsed((c) => c + 1);

    const hint = getConnectFourHint(board, turn);
    setActiveHint(hint);
    setShowWhyCallout(false);

    const colName = getColumnLabel(hint.col);
    const shortMsg =
      hint.category === 'block'
        ? `💡 Watch out in Column ${colName}! Tap "❓ Why?" to see the block!`
        : `💡 Coach Hint: Try Column ${colName}! Tap "❓ Why?" to learn why!`;
    setCommentary(shortMsg);
    void speak(hint.reason);

    requestAnimationFrame(() => {
      colBtnRefs.current[hint.col]?.focus();
    });
  }, [gameOver, aiThinking, board, turn]);

  // Explain Why?
  const handleAskWhy = useCallback(() => {
    if (gameOver || aiThinking) return;
    sfx.star();

    let hint = activeHint;
    if (!hint) {
      setHintsUsed((c) => c + 1);
      hint = getConnectFourHint(board, turn);
      setActiveHint(hint);
    }
    setShowWhyCallout(true);
    setCommentary(hint.reason);
    void speak(hint.reason);

    requestAnimationFrame(() => {
      if (hint) colBtnRefs.current[hint.col]?.focus();
    });
  }, [gameOver, aiThinking, activeHint, board, turn]);

  // SVG geometry calculations
  const rackW = sizeCfg.cols * CELL;
  const rackH = sizeCfg.rows * CELL;
  const svgW = rackW + PAD_X * 2;
  const svgH = rackH + PAD_TOP + PAD_BOTTOM;
  const sidePadPct = (PAD_X / svgW) * 100;
  const boardWrapperMaxWidth = boardSize === 'junior' ? '412px' : '402px';

  const cellCenter = (r: number, c: number): [number, number] => [
    PAD_X + c * CELL + CELL / 2,
    PAD_TOP + r * CELL + CELL / 2,
  ];

  const hintBadgeInfo = activeHint ? CATEGORY_BADGES[activeHint.category] : null;

  return (
    <div
      className={`screen connect-four-screen theme-${theme.id}`}
      style={{
        maxWidth: '980px',
        margin: '0 auto',
        width: '100%',
        padding: '10px 16px 14px',
        gap: '8px',
        minHeight: 'auto',
      }}
    >
      {/* Top Header Bar */}
      <header className="topbar" style={{ width: '100%', padding: '6px 14px', marginBottom: 0 }}>
        <button className="back" onClick={onExit} aria-label="Back to Island">
          ⬅
        </button>

        <div style={{ flex: 1, textAlign: 'left', minWidth: '160px' }}>
          <h2
            style={{
              margin: 0,
              fontSize: '21px',
              fontWeight: 800,
              color: '#fff',
              textShadow: '0 2px 4px rgba(0,0,0,0.4)',
            }}
          >
            🔴🟡 Connect Four
          </h2>
          <span style={{ fontSize: '12px', opacity: 0.92, color: '#fef08a', fontWeight: 700 }}>
            4-in-a-Row Strategy · {sizeCfg.label} · {mode === '1p' ? `vs ${companionName}` : '2P Couch'}
          </span>
        </div>

        <div className="row align-center gap-8" style={{ gap: '8px' }}>
          <span
            aria-label="Match Scoreboard"
            style={{
              background: 'rgba(15, 23, 42, 0.55)',
              color: '#fff',
              fontSize: '14px',
              padding: '4px 12px',
              borderRadius: '18px',
              fontWeight: 800,
              border: '2px solid rgba(255,255,255,0.3)',
            }}
          >
            🔴 {scores[0]} – {scores[1]} 🟡
          </span>
          <span
            style={{
              background: 'rgba(0,0,0,0.35)',
              color: '#fff',
              fontSize: '14px',
              padding: '4px 12px',
              borderRadius: '18px',
              fontWeight: 800,
            }}
          >
            ⭐ {profile.stars || 0}
          </span>
        </div>
      </header>

      {/* Mode, Board Size & Difficulty Controls Strip */}
      <div
        className="row justify-center align-center"
        style={{
          gap: '6px',
          flexWrap: 'wrap',
          width: '100%',
          maxWidth: '880px',
          margin: '0 auto 8px',
        }}
        role="toolbar"
        aria-label="Game Mode, Board Size, and Difficulty"
      >
        {/* 1P vs 2P Couch Mode Pills */}
        <button
          type="button"
          className="chip-btn"
          aria-pressed={mode === '1p'}
          onClick={() => {
            if (mode !== '1p') {
              sfx.tap();
              startNewGame('1p', boardSize, difficulty);
            }
          }}
          style={{
            padding: '4px 12px',
            minHeight: '34px',
            fontSize: '13px',
            fontWeight: 800,
            borderRadius: '18px',
            background: mode === '1p' ? '#facc15' : 'rgba(15, 23, 42, 0.55)',
            color: mode === '1p' ? '#0f172a' : '#f8fafc',
            border: mode === '1p' ? '2px solid #fff' : '2px solid rgba(255,255,255,0.3)',
          }}
        >
          🤖 1P vs {companionName}
        </button>

        <button
          type="button"
          className="chip-btn"
          aria-pressed={mode === '2p'}
          onClick={() => {
            if (mode !== '2p') {
              sfx.tap();
              startNewGame('2p', boardSize, difficulty);
            }
          }}
          style={{
            padding: '4px 12px',
            minHeight: '34px',
            fontSize: '13px',
            fontWeight: 800,
            borderRadius: '18px',
            background: mode === '2p' ? '#facc15' : 'rgba(15, 23, 42, 0.55)',
            color: mode === '2p' ? '#0f172a' : '#f8fafc',
            border: mode === '2p' ? '2px solid #fff' : '2px solid rgba(255,255,255,0.3)',
          }}
        >
          👦 {playerName} vs 👨‍👩‍👦 2P Couch
        </button>

        <span style={{ opacity: 0.45, fontWeight: 900, color: '#fff' }}>|</span>

        {/* Board Size Toggle: 6x5 Junior vs 7x6 Classic */}
        {(['junior', 'classic'] as BoardSizeKey[]).map((szKey) => {
          const cfg = BOARD_SIZES[szKey];
          const active = boardSize === szKey;
          return (
            <button
              key={szKey}
              type="button"
              className="chip-btn"
              aria-pressed={active}
              onClick={() => {
                if (!active) {
                  sfx.tap();
                  startNewGame(mode, szKey, difficulty);
                }
              }}
              style={{
                padding: '4px 12px',
                minHeight: '34px',
                fontSize: '13px',
                fontWeight: 800,
                borderRadius: '18px',
                background: active ? '#38bdf8' : 'rgba(15, 23, 42, 0.55)',
                color: active ? '#0f172a' : '#f8fafc',
                border: active ? '2px solid #fff' : '2px solid rgba(56, 189, 248, 0.4)',
              }}
            >
              📐 {cfg.label}
            </button>
          );
        })}

        {/* 1-Player Difficulty Pills on their own clean centered row */}
        {mode === '1p' && (
          <div
            className="row justify-center align-center"
            style={{ width: '100%', gap: '6px', marginTop: '2px' }}
          >
            {CONNECT_FOUR_DIFFICULTIES.map((tier) => {
              const active = difficulty === tier.key;
              return (
                <button
                  key={tier.key}
                  type="button"
                  className="chip-btn"
                  aria-pressed={active}
                  aria-label={`Difficulty ${tier.label}`}
                  onClick={() => {
                    if (!active) {
                      sfx.tap();
                      startNewGame('1p', boardSize, tier.key);
                    }
                  }}
                  style={{
                    padding: '4px 11px',
                    minHeight: '34px',
                    fontSize: '13px',
                    fontWeight: 800,
                    borderRadius: '18px',
                    background: active ? tier.color : 'rgba(15, 23, 42, 0.55)',
                    color: active ? '#0f172a' : '#f8fafc',
                    border: active ? '2px solid #fff' : `2px solid ${tier.color}`,
                  }}
                >
                  {tier.badge} {tier.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Companion / Coach Dialogue & Turn Status Card */}
      <div
        style={{
          width: '100%',
          maxWidth: '760px',
          margin: '0 auto 10px',
          padding: '8px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          background: 'rgba(255, 255, 255, 0.96)',
          borderRadius: '20px',
          border: turn === 1 ? '3px solid #ef4444' : '3px solid #eab308',
          boxShadow: '0 6px 16px rgba(0,0,0,0.22)',
          color: '#0f172a',
        }}
      >
        <HelperAvatar theme={theme} size={46} mood={winResult?.winner === 1 ? 'cheer' : 'talking'} />

        <div style={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
          <div className="row align-center" style={{ justifyContent: 'flex-start', gap: '8px', flexWrap: 'wrap' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '2px 10px',
                borderRadius: '14px',
                fontSize: '13px',
                fontWeight: 800,
                background: turn === 1 ? '#fee2e2' : '#fef9c3',
                color: turn === 1 ? '#991b1b' : '#854d0e',
                border: turn === 1 ? '1.5px solid #f87171' : '1.5px solid #facc15',
              }}
            >
              {turn === 1 ? `🔴 ${playerName}'s Turn` : `🟡 ${p2Name}'s Turn`}
            </span>

            <span
              style={{
                fontSize: '12px',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '12px',
                background: '#f1f5f9',
                color: '#475569',
              }}
            >
              Moves: {moveCount}
            </span>

            {activeHint && hintBadgeInfo && (
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 800,
                  padding: '2px 9px',
                  borderRadius: '12px',
                  background: hintBadgeInfo.bg,
                  color: hintBadgeInfo.fg,
                  border: `1.5px solid ${hintBadgeInfo.border}`,
                }}
              >
                💡 Try Column {getColumnLabel(activeHint.col)}
              </span>
            )}
          </div>

          <p
            style={{
              margin: '3px 0 0',
              fontSize: '14px',
              fontWeight: 600,
              color: '#1e293b',
              textAlign: 'left',
              lineHeight: 1.3,
            }}
          >
            {commentary}
          </p>

          {/* Kid-friendly Pedagogical "Why?" Callout */}
          {showWhyCallout && activeHint && hintBadgeInfo && (
            <div
              data-testid="why-callout"
              style={{
                marginTop: '6px',
                padding: '6px 10px',
                background: hintBadgeInfo.bg,
                borderLeft: `4px solid ${hintBadgeInfo.border}`,
                borderRadius: '10px',
                fontSize: '13px',
                color: hintBadgeInfo.fg,
                fontWeight: 700,
                lineHeight: 1.35,
              }}
            >
              <span>{hintBadgeInfo.label} </span>
              <span>
                <b>Why Column {getColumnLabel(activeHint.col)}?</b> {activeHint.reason}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Board + Effortless Column Drop Buttons Container */}
      <div
        style={{
          width: '94vw',
          maxWidth: boardWrapperMaxWidth,
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch',
        }}
      >
        {/* Focusable Column Drop Buttons (▼ A, ▼ B, ▼ C...) with .option-tile for Gold TV Focus Ring */}
        <div
          role="group"
          aria-label="Column Drop Buttons"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            paddingLeft: `${sidePadPct}%`,
            paddingRight: `${sidePadPct}%`,
            marginBottom: '4px',
          }}
        >
          {Array.from({ length: sizeCfg.cols }).map((_, c) => {
            const label = getColumnLabel(c);
            const colFull = board[0][c] !== 0;
            const isDisabled = colFull || gameOver || aiThinking || (mode === '1p' && turn !== 1);
            const isHintedCol = activeHint?.col === c && !gameOver;

            return (
              <button
                key={c}
                ref={(el) => {
                  colBtnRefs.current[c] = el;
                }}
                type="button"
                className="option-tile"
                data-autofocus={c === Math.floor(sizeCfg.cols / 2) ? '' : undefined}
                disabled={isDisabled}
                aria-label={`▼ ${label} — Drop Column ${label}`}
                onClick={() => handleDropColumn(c)}
                style={{
                  flex: '1 1 0%',
                  margin: '0 2px',
                  minWidth: 0,
                  minHeight: '42px',
                  padding: '5px 2px',
                  borderRadius: '14px',
                  justifyContent: 'center',
                  textAlign: 'center',
                  gap: '3px',
                  fontSize: '15px',
                  fontWeight: 900,
                  background: isHintedCol
                    ? 'linear-gradient(180deg, #dcfce7, #86efac)'
                    : turn === 1
                    ? 'linear-gradient(180deg, #fff1f2, #ffe4e6)'
                    : 'linear-gradient(180deg, #fefce8, #fef08a)',
                  color: isHintedCol ? '#14532d' : turn === 1 ? '#991b1b' : '#854d0e',
                  borderColor: isHintedCol
                    ? '#16a34a'
                    : turn === 1
                    ? '#fca5a5'
                    : '#facc15',
                  opacity: colFull ? 0.38 : 1,
                }}
              >
                <span>{isHintedCol ? `💡${label}` : `▼ ${label}`}</span>
              </button>
            );
          })}
        </div>

        {/* Custom Inline SVG Royal-Blue 3D Connect Four Rack & Glossy Discs */}
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          role="img"
          aria-label={`Connect Four ${sizeCfg.label} board`}
          style={{
            width: '100%',
            height: 'auto',
            display: 'block',
            filter: 'drop-shadow(0 10px 20px rgba(0, 0, 0, 0.35))',
            touchAction: 'manipulation',
          }}
        >
          <defs>
            {/* Royal-Blue 3D Rack Gradients */}
            <linearGradient id="c4-rack-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" />
              <stop offset="12%" stopColor="#2563eb" />
              <stop offset="85%" stopColor="#1d4ed8" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
            <linearGradient id="c4-leg-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#1e40af" />
              <stop offset="50%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#172554" />
            </linearGradient>
            <radialGradient id="c4-slot-recess" cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="75%" stopColor="#091122" />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>

            {/* Player 1: Ruby Red 3D Glossy Disc Gradient */}
            <radialGradient id="c4-disc-red" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fca5a5" />
              <stop offset="30%" stopColor="#ef4444" />
              <stop offset="78%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#991b1b" />
            </radialGradient>
            <linearGradient id="c4-disc-red-inner" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#b91c1c" />
              <stop offset="100%" stopColor="#f87171" />
            </linearGradient>

            {/* Player 2: Golden Sunshine 3D Glossy Disc Gradient */}
            <radialGradient id="c4-disc-gold" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="32%" stopColor="#facc15" />
              <stop offset="78%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#b45309" />
            </radialGradient>
            <linearGradient id="c4-disc-gold-inner" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ca8a04" />
              <stop offset="100%" stopColor="#fef08a" />
            </linearGradient>
          </defs>

          {/* Left & Right Royal-Blue Stand Pillars and Base Feet */}
          <g aria-hidden="true">
            {/* Left Vertical Leg & Flared Foot */}
            <rect
              x={10}
              y={PAD_TOP + 18}
              width={18}
              height={rackH - 4}
              rx={7}
              fill="url(#c4-leg-grad)"
              stroke="#172554"
              strokeWidth="2"
            />
            <path
              d={`M 2 ${svgH - 4} Q 4 ${svgH - 22} 16 ${svgH - 22} H 44 L 48 ${svgH - 4} Z`}
              fill="url(#c4-leg-grad)"
              stroke="#60a5fa"
              strokeWidth="1.5"
            />

            {/* Right Vertical Leg & Flared Foot */}
            <rect
              x={svgW - 28}
              y={PAD_TOP + 18}
              width={18}
              height={rackH - 4}
              rx={7}
              fill="url(#c4-leg-grad)"
              stroke="#172554"
              strokeWidth="2"
            />
            <path
              d={`M ${svgW - 48} ${svgH - 4} L ${svgW - 44} ${svgH - 22} H ${svgW - 16} Q ${svgW - 4} ${svgH - 22} ${svgW - 2} ${svgH - 4} Z`}
              fill="url(#c4-leg-grad)"
              stroke="#60a5fa"
              strokeWidth="1.5"
            />
          </g>

          {/* Main 3D-Beveled Royal-Blue Rack Frame */}
          <rect
            x={PAD_X - 4}
            y={PAD_TOP - 4}
            width={rackW + 8}
            height={rackH + 10}
            rx={18}
            fill="url(#c4-rack-grad)"
            stroke="#172554"
            strokeWidth="3"
          />
          {/* Top Glossy Bevel Highlight */}
          <line
            x1={PAD_X + 10}
            y1={PAD_TOP + 1}
            x2={PAD_X + rackW - 10}
            y2={PAD_TOP + 1}
            stroke="#93c5fd"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.75"
          />
          {/* Bottom Catch-Bar Ledge */}
          <rect
            x={PAD_X - 8}
            y={PAD_TOP + rackH + 2}
            width={rackW + 16}
            height={11}
            rx={5.5}
            fill="#1e3a8a"
            stroke="#60a5fa"
            strokeWidth="1.2"
          />

          {/* Subtle Vertical Column Grooves */}
          {Array.from({ length: sizeCfg.cols - 1 }).map((_, idx) => {
            const gx = PAD_X + (idx + 1) * CELL;
            return (
              <line
                key={idx}
                x1={gx}
                y1={PAD_TOP + 8}
                x2={gx}
                y2={PAD_TOP + rackH - 6}
                stroke="#1e3a8a"
                strokeWidth="2"
                opacity="0.55"
              />
            );
          })}

          {/* Board Cells & Discs (Tapping any cell in column drops into that column!) */}
          {board.map((rowArr, r) =>
            rowArr.map((cell, c) => {
              const [cx, cy] = cellCenter(r, c);
              const isWinCell = winningCellSet.has(`${r},${c}`);
              const isLastDropped = lastMove !== null && lastMove[0] === r && lastMove[1] === c;
              const isThreatSlot =
                !gameOver &&
                activeHint?.threatSlot !== undefined &&
                activeHint.threatSlot[0] === r &&
                activeHint.threatSlot[1] === c &&
                cell === 0;
              const isHintLanding =
                !gameOver &&
                activeHint !== null &&
                activeHint.row === r &&
                activeHint.col === c &&
                cell === 0 &&
                !isThreatSlot;

              return (
                <g
                  key={`${r}-${c}`}
                  data-testid={`c4-cell-${r}-${c}`}
                  onClick={() => handleDropColumn(c)}
                  style={{ cursor: gameOver || board[0][c] !== 0 ? 'default' : 'pointer' }}
                >
                  {/* Full-cell invisible hit area so tapping anywhere in column on iPad works */}
                  <rect
                    x={PAD_X + c * CELL}
                    y={PAD_TOP + r * CELL}
                    width={CELL}
                    height={CELL}
                    fill="transparent"
                  />

                  {/* Outer Recessed Bevel Rim */}
                  <circle cx={cx} cy={cy + 1.5} r={27} fill="#60a5fa" opacity="0.35" />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={26.5}
                    fill="url(#c4-slot-recess)"
                    stroke="#0f172a"
                    strokeWidth="2.2"
                  />

                  {/* Active 3-in-a-Row Opponent Threat Pulse (Green/Amber) */}
                  {isThreatSlot && (
                    <g data-testid="threat-pulse-slot">
                      <circle
                        cx={cx}
                        cy={cy}
                        r={23}
                        fill="rgba(245, 158, 11, 0.24)"
                        stroke="#f59e0b"
                        strokeWidth="3.5"
                      >
                        <animate
                          attributeName="opacity"
                          values="1;0.35;1"
                          dur="0.9s"
                          repeatCount="indefinite"
                        />
                      </circle>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={17}
                        fill="rgba(34, 197, 94, 0.25)"
                        stroke="#22c55e"
                        strokeWidth="3"
                        strokeDasharray="5 3"
                      >
                        <animate
                          attributeName="r"
                          values="15;19;15"
                          dur="0.9s"
                          repeatCount="indefinite"
                        />
                      </circle>
                    </g>
                  )}

                  {/* Friendly Hint Landing Target Ring */}
                  {isHintLanding && (
                    <g data-testid="hint-target-slot">
                      <circle
                        cx={cx}
                        cy={cy}
                        r={21}
                        fill="rgba(74, 222, 128, 0.22)"
                        stroke="#4ade80"
                        strokeWidth="3"
                        strokeDasharray="6 4"
                      >
                        <animate
                          attributeName="opacity"
                          values="1;0.4;1"
                          dur="1.1s"
                          repeatCount="indefinite"
                        />
                      </circle>
                    </g>
                  )}

                  {/* Player 1 Disc: Ruby Red + Embossed Gold Star */}
                  {cell === 1 && (
                    <g data-testid={`c4-disc-p1-${r}-${c}`}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={25}
                        fill="url(#c4-disc-red)"
                        stroke={isWinCell ? '#ffffff' : '#7f1d1d'}
                        strokeWidth={isWinCell ? '3.5' : '1.8'}
                      />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={18.5}
                        fill="url(#c4-disc-red-inner)"
                        stroke="#fca5a5"
                        strokeWidth="1"
                        opacity="0.88"
                      />
                      {/* Embossed Gold Star Emblem */}
                      <polygon
                        points={starPoints(cx, cy, 11.5, 5.2)}
                        fill="#fde047"
                        stroke="#b45309"
                        strokeWidth="1.2"
                        strokeLinejoin="round"
                      />
                      {/* Specular Gloss Highlight */}
                      <path
                        d={`M ${cx - 14} ${cy - 10} A 18 18 0 0 1 ${cx + 10} ${cy - 16}`}
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        opacity="0.65"
                      />
                    </g>
                  )}

                  {/* Player 2 / Buddy Disc: Golden Sunshine + Embossed Royal Crown */}
                  {cell === 2 && (
                    <g data-testid={`c4-disc-p2-${r}-${c}`}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={25}
                        fill="url(#c4-disc-gold)"
                        stroke={isWinCell ? '#ffffff' : '#78350f'}
                        strokeWidth={isWinCell ? '3.5' : '1.8'}
                      />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={18.5}
                        fill="url(#c4-disc-gold-inner)"
                        stroke="#fef9c3"
                        strokeWidth="1"
                        opacity="0.9"
                      />
                      {/* Embossed Crown Emblem */}
                      <path
                        d={`M ${cx - 10} ${cy + 7} L ${cx - 11} ${cy - 5} L ${cx - 4} ${cy + 1} L ${cx} ${cy - 8} L ${cx + 4} ${cy + 1} L ${cx + 11} ${cy - 5} L ${cx + 10} ${cy + 7} Z`}
                        fill="#fffbeb"
                        stroke="#92400e"
                        strokeWidth="1.3"
                        strokeLinejoin="round"
                      />
                      <circle cx={cx} cy={cy - 9.5} r={1.8} fill="#ef4444" />
                      {/* Specular Gloss Highlight */}
                      <path
                        d={`M ${cx - 14} ${cy - 10} A 18 18 0 0 1 ${cx + 10} ${cy - 16}`}
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        opacity="0.7"
                      />
                    </g>
                  )}

                  {/* Subtle Ring on Most Recently Dropped Disc */}
                  {isLastDropped && !isWinCell && cell !== 0 && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={25.5}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                      opacity="0.85"
                    />
                  )}

                  {/* Winning Disc Halo Highlight */}
                  {isWinCell && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={27.5}
                      fill="none"
                      stroke="#fde047"
                      strokeWidth="3.5"
                    >
                      <animate
                        attributeName="opacity"
                        values="1;0.45;1"
                        dur="0.8s"
                        repeatCount="indefinite"
                      />
                    </circle>
                  )}
                </g>
              );
            })
          )}

          {/* Glowing Animated White/Gold Victory Beam Connecting the 4 Winning Discs */}
          {winResult && winResult.line.length >= 4 && (() => {
            const [x1, y1] = cellCenter(winResult.line[0][0], winResult.line[0][1]);
            const lastIdx = winResult.line.length - 1;
            const [x2, y2] = cellCenter(winResult.line[lastIdx][0], winResult.line[lastIdx][1]);
            return (
              <g data-testid="victory-beam" pointerEvents="none">
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#facc15"
                  strokeWidth="16"
                  strokeLinecap="round"
                  opacity="0.5"
                >
                  <animate
                    attributeName="stroke-width"
                    values="14;20;14"
                    dur="0.9s"
                    repeatCount="indefinite"
                  />
                </line>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#fde047"
                  strokeWidth="9"
                  strokeLinecap="round"
                />
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#ffffff"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
              </g>
            );
          })()}
        </svg>
      </div>

      {/* Bottom Action Toolbar: 💡 Hint, ❓ Why?, ↩ Undo, ↺ New Game */}
      <div
        className="row justify-center align-center"
        style={{ gap: '10px', flexWrap: 'wrap', marginTop: '2px' }}
      >
        <button
          type="button"
          className="btn"
          style={{ padding: '7px 16px', minHeight: '42px', fontSize: '15px', borderRadius: '20px' }}
          onClick={handleAskHint}
          disabled={gameOver || aiThinking}
        >
          💡 Hint
        </button>

        <button
          type="button"
          className="btn"
          style={{
            padding: '7px 16px',
            minHeight: '42px',
            fontSize: '15px',
            borderRadius: '20px',
            background: showWhyCallout ? '#dbeafe' : undefined,
            borderColor: showWhyCallout ? '#60a5fa' : undefined,
          }}
          onClick={handleAskWhy}
          disabled={gameOver || aiThinking}
        >
          ❓ Why?
        </button>

        <button
          type="button"
          className="btn"
          style={{ padding: '7px 16px', minHeight: '42px', fontSize: '15px', borderRadius: '20px' }}
          onClick={handleUndo}
          disabled={history.length === 0}
        >
          ↩ Undo
        </button>

        <button
          type="button"
          className="btn"
          style={{ padding: '7px 16px', minHeight: '42px', fontSize: '15px', borderRadius: '20px' }}
          onClick={() => {
            sfx.tap();
            startNewGame(mode, boardSize, difficulty);
          }}
        >
          ↺ New Game
        </button>

        {gameOver && reviewingBoard && (
          <button
            type="button"
            className="btn primary"
            data-autofocus
            style={{ padding: '7px 18px', minHeight: '42px', fontSize: '15px', borderRadius: '20px' }}
            onClick={() => setReviewingBoard(false)}
          >
            🏆 Match Summary
          </button>
        )}
      </div>

      {/* Victory / Coach End-of-Game Celebration Overlay */}
      {gameOver && !reviewingBoard && (
        <div className="overlay" style={{ zIndex: 100 }}>
          {(winResult?.winner === 1 || mode === '2p') && winResult && <Confetti />}
          <div
            className="card"
            style={{
              maxWidth: '480px',
              padding: '24px 28px',
              textAlign: 'center',
              background: 'linear-gradient(145deg, #ffffff, #fef9c3)',
              borderRadius: '30px',
              border: '5px solid #facc15',
              color: '#0f172a',
              gap: '10px',
            }}
          >
            <div style={{ fontSize: '50px', lineHeight: 1.1 }}>
              {winResult?.winner === 1
                ? '🏆🔴⭐'
                : winResult?.winner === 2
                ? mode === '2p'
                  ? '🏆🟡👑'
                  : '🛡️🟡✨'
                : '🤝🔴🟡'}
            </div>

            <h1 style={{ fontSize: '26px', margin: 0, color: '#b45309' }}>
              {mode === '1p' && adaptiveRec
                ? adaptiveRec.headline
                : winResult?.winner === 1
                ? `${playerName} Wins! 🌟`
                : winResult?.winner === 2
                ? `${p2Name} Wins! 👑`
                : "It's a Full-Board Tie!"}
            </h1>

            <p style={{ fontSize: '15px', margin: 0, color: '#334155', fontWeight: 600 }}>
              {mode === '1p' && adaptiveRec ? adaptiveRec.message : commentary}
            </p>

            {/* Adaptive Difficulty Recommendation Pill */}
            {mode === '1p' && adaptiveRec && (adaptiveRec.shouldStepUp || adaptiveRec.shouldStepDown) && (
              <div
                style={{
                  background: adaptiveRec.shouldStepUp ? '#dcfce7' : '#e0f2fe',
                  border: adaptiveRec.shouldStepUp ? '2px solid #22c55e' : '2px solid #38bdf8',
                  borderRadius: '16px',
                  padding: '8px 14px',
                  fontSize: '13px',
                  fontWeight: 700,
                  color: adaptiveRec.shouldStepUp ? '#166534' : '#0369a1',
                }}
              >
                {adaptiveRec.shouldStepUp
                  ? `🚀 Zero-Hint Mastery! Ready to level up from ${difficulty} to ${adaptiveRec.nextDifficulty}!`
                  : `💡 Coach Suggestion: Try ${adaptiveRec.nextDifficulty} mode to practice spotting 4-in-a-row setups!`}
              </div>
            )}

            <div className="row justify-center" style={{ gap: '10px', marginTop: '8px', flexWrap: 'wrap' }}>
              {mode === '1p' && adaptiveRec?.actionLabel && (
                <button
                  type="button"
                  className="btn primary"
                  data-autofocus
                  style={{ padding: '10px 22px', fontSize: '16px', borderRadius: '24px' }}
                  onClick={() => {
                    sfx.tap();
                    startNewGame('1p', boardSize, adaptiveRec.nextDifficulty);
                  }}
                >
                  {adaptiveRec.actionLabel}
                </button>
              )}

              <button
                type="button"
                className={mode === '1p' && adaptiveRec?.actionLabel ? 'btn' : 'btn primary'}
                data-autofocus={!(mode === '1p' && adaptiveRec?.actionLabel) ? '' : undefined}
                style={{ padding: '10px 22px', fontSize: '16px', borderRadius: '24px' }}
                onClick={() => {
                  sfx.tap();
                  startNewGame(mode, boardSize, difficulty);
                }}
              >
                ↺ Play Again
              </button>

              <button
                type="button"
                className="btn"
                style={{ padding: '10px 18px', fontSize: '15px', borderRadius: '24px' }}
                onClick={() => setReviewingBoard(true)}
              >
                🔍 Show Board
              </button>

              <button
                type="button"
                className="btn"
                style={{ padding: '10px 18px', fontSize: '15px', borderRadius: '24px' }}
                onClick={() =>
                  onComplete
                    ? onComplete({ correct: winResult?.winner === 1 ? 1 : 0, total: 1 })
                    : onExit()
                }
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
