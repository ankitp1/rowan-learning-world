import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getGameLevel, setGameLevel } from '../core/db';
import { awardStars } from '../core/engine';
import { useBackHandler } from '../core/nav';
import { isTVMode } from '../core/tv';
import { sfx, speak, stopSpeaking } from '../core/speech';
import type { MiniAppProps } from '../core/types';
import { Confetti, HelperAvatar } from '../ui/Art';
import {
  COMMAND_META,
  coordKey,
  getNextHintDetails,
  ROBOT_TURTLES_DIFFICULTIES,
  ROBOT_TURTLES_LEVELS,
  simulateProgram,
  type Direction,
  type NextHintDetails,
  type RobotTurtlesDifficulty,
  type SimulationFrame,
  type TurtleCommand,
} from './robotTurtlesLogic';

function dirToDeg(dir: Direction): number {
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

function TurtleSvg({ dir, bumped }: { dir: Direction; bumped: boolean }) {
  const deg = dirToDeg(dir);
  return (
    <svg viewBox="0 0 100 100" width="90%" height="90%" aria-hidden="true" style={{ overflow: 'visible' }}>
      <g
        transform={`rotate(${deg} 50 50)`}
        style={{ transition: 'transform 0.22s ease' }}
      >
        {/* Flippers */}
        <ellipse cx="22" cy="30" rx="11" ry="7" transform="rotate(-30 22 30)" fill="#14b8a6" stroke="#0f766e" strokeWidth="2.5" />
        <ellipse cx="78" cy="30" rx="11" ry="7" transform="rotate(30 78 30)" fill="#14b8a6" stroke="#0f766e" strokeWidth="2.5" />
        <ellipse cx="24" cy="72" rx="10" ry="6.5" transform="rotate(28 24 72)" fill="#14b8a6" stroke="#0f766e" strokeWidth="2.5" />
        <ellipse cx="76" cy="72" rx="10" ry="6.5" transform="rotate(-28 76 72)" fill="#14b8a6" stroke="#0f766e" strokeWidth="2.5" />
        {/* Little Tail */}
        <polygon points="46,84 54,84 50,94" fill="#14b8a6" stroke="#0f766e" strokeWidth="2" />
        {/* Head pointing North (up) */}
        <circle cx="50" cy="18" r="13" fill="#2dd4bf" stroke="#0f766e" strokeWidth="2.5" />
        {/* Glowing Robot Visor / Eyes */}
        <circle cx="44" cy="14" r="3.5" fill="#fef08a" stroke="#0f172a" strokeWidth="1.2" />
        <circle cx="56" cy="14" r="3.5" fill="#fef08a" stroke="#0f172a" strokeWidth="1.2" />
        {/* Laser Emitter Gem on Forehead */}
        <circle cx="50" cy="7" r="3.2" fill="#f97316" stroke="#fff" strokeWidth="1.2" />
        {/* Armored Hexagonal Robot Shell */}
        <ellipse
          cx="50"
          cy="54"
          rx="28"
          ry="31"
          fill={bumped ? '#ef4444' : '#059669'}
          stroke={bumped ? '#fca5a5' : '#a7f3d0'}
          strokeWidth="3.5"
        />
        <polygon
          points="50,33 66,43 66,63 50,73 34,63 34,43"
          fill={bumped ? '#dc2626' : '#10b981'}
          stroke="#d1fae5"
          strokeWidth="2"
        />
        <circle cx="50" cy="53" r="7" fill="#34d399" stroke="#ecfdf5" strokeWidth="1.8" />
      </g>
    </svg>
  );
}

function GemSvg() {
  return (
    <svg viewBox="0 0 100 100" width="84%" height="84%" aria-hidden="true">
      <polygon
        points="50,10 84,34 72,84 28,84 16,34"
        fill="#10b981"
        stroke="#a7f3d0"
        strokeWidth="3.5"
      />
      <polygon points="50,10 84,34 50,44 16,34" fill="#6ee7b7" opacity="0.85" />
      <polygon points="16,34 50,44 28,84" fill="#059669" opacity="0.9" />
      <polygon points="84,34 72,84 50,44" fill="#047857" opacity="0.85" />
      <polygon points="50,24 64,36 56,66 44,66 36,36" fill="#d1fae5" opacity="0.55" />
      <circle cx="38" cy="28" r="4" fill="#ffffff" />
    </svg>
  );
}

function RockSvg() {
  return (
    <svg viewBox="0 0 100 100" width="86%" height="86%" aria-hidden="true">
      <path
        d="M 18 76 L 14 48 L 32 22 L 68 18 L 86 44 L 82 78 Q 50 86 18 76 Z"
        fill="#64748b"
        stroke="#cbd5e1"
        strokeWidth="3"
      />
      <path d="M 32 22 L 68 18 L 60 46 L 26 48 Z" fill="#94a3b8" />
      <path d="M 68 18 L 86 44 L 82 78 L 60 46 Z" fill="#475569" />
    </svg>
  );
}

function IceSvg() {
  return (
    <svg viewBox="0 0 100 100" width="86%" height="86%" aria-hidden="true">
      <rect
        x="14"
        y="14"
        width="72"
        height="72"
        rx="16"
        fill="#38bdf8"
        fillOpacity="0.82"
        stroke="#e0f2fe"
        strokeWidth="3.5"
      />
      <polygon points="24,26 54,22 34,54" fill="#bae6fd" opacity="0.85" />
      <line x1="28" y1="72" x2="72" y2="28" stroke="#f0f9ff" strokeWidth="4" strokeLinecap="round" />
      <line x1="48" y1="76" x2="76" y2="48" stroke="#e0f2fe" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

interface SolveEval {
  isMastered: boolean;
  isStruggling: boolean;
  nextIndex: number;
  headline: string;
  detail: string;
  btnText: string;
}

export default function RobotTurtles({ profile, theme, onExit, onComplete }: MiniAppProps) {
  const levelStoreKey = `rlw.robotTurtles.${profile.id}`;
  const doneStoreKey = `rlw.robotTurtles.done.${profile.id}`;
  const [levelIndex, setLevelIndex] = useState(() => {
    const saved = getGameLevel(levelStoreKey);
    return Math.max(0, Math.min(ROBOT_TURTLES_LEVELS.length - 1, saved));
  });
  const currentLevel = ROBOT_TURTLES_LEVELS[levelIndex] || ROBOT_TURTLES_LEVELS[0];

  useEffect(() => {
    setGameLevel(levelStoreKey, levelIndex);
  }, [levelIndex, levelStoreKey]);

  const [commands, setCommands] = useState<TurtleCommand[]>([]);
  const [running, setRunning] = useState(false);
  const [activeFrame, setActiveFrame] = useState<SimulationFrame | null>(null);
  const [bumpStepIdx, setBumpStepIdx] = useState<number | null>(null);
  const [won, setWon] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [runsTried, setRunsTried] = useState(0);
  const [hintInfo, setHintInfo] = useState<NextHintDetails | null>(null);
  const [showWhy, setShowWhy] = useState(false);
  const [commentary, setCommentary] = useState(currentLevel.story);
  const [completedIds, setCompletedIds] = useState<Set<number>>(() => {
    try {
      const raw = localStorage.getItem(doneStoreKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return new Set(parsed.map(Number));
      }
    } catch {
      // ignore
    }
    return new Set();
  });
  const [showLevelsModal, setShowLevelsModal] = useState(false);
  const [evalResult, setEvalResult] = useState<SolveEval | null>(null);

  const runTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const companionName = theme.helper.name || 'Barnaby';
  const playerName = profile.name || 'Rowan';

  const clearRunTimer = () => {
    if (runTimerRef.current) {
      clearTimeout(runTimerRef.current);
      runTimerRef.current = null;
    }
  };

  useEffect(() => {
    stopSpeaking();
    void speak(`Welcome to Robot Turtles, ${playerName}! Stack commands and press Run to steer your turtle to the gem!`);
    return () => {
      clearRunTimer();
      stopSpeaking();
    };
  }, [playerName]);

  useBackHandler(
    useCallback(() => {
      if (showLevelsModal) {
        setShowLevelsModal(false);
        return true;
      }
      return false;
    }, [showLevelsModal]),
    showLevelsModal
  );

  const loadLevel = useCallback((idx: number) => {
    clearRunTimer();
    const lvl = ROBOT_TURTLES_LEVELS[idx] || ROBOT_TURTLES_LEVELS[0];
    setLevelIndex(idx);
    setCommands([]);
    setRunning(false);
    setActiveFrame(null);
    setBumpStepIdx(null);
    setWon(false);
    setHintsUsed(0);
    setRunsTried(0);
    setHintInfo(null);
    setShowWhy(false);
    setEvalResult(null);
    setCommentary(lvl.story);
    void speak(`${lvl.title}. ${lvl.story}`);
  }, []);

  const handleSelectDifficulty = (tier: RobotTurtlesDifficulty) => {
    const matches = ROBOT_TURTLES_LEVELS.map((l, idx) => ({ l, idx })).filter(
      ({ l }) => l.difficulty === tier
    );
    if (!matches.length) return;
    const nextUnfinished = matches.find(({ l }) => !completedIds.has(l.id));
    sfx.tap();
    loadLevel(nextUnfinished ? nextUnfinished.idx : matches[0].idx);
  };

  const rockSet = useMemo(
    () => new Set(currentLevel.rocks.map((r) => coordKey(r.row, r.col))),
    [currentLevel]
  );

  const displayRow = activeFrame ? activeFrame.row : currentLevel.startRow;
  const displayCol = activeFrame ? activeFrame.col : currentLevel.startCol;
  const displayDir = activeFrame ? activeFrame.dir : currentLevel.startDir;
  const displayIce = useMemo(
    () =>
      activeFrame
        ? activeFrame.remainingIce
        : new Set(currentLevel.ice.map((i) => coordKey(i.row, i.col))),
    [activeFrame, currentLevel]
  );

  const appendCommand = (cmd: TurtleCommand) => {
    if (running || won) return;
    sfx.tap();
    setActiveFrame(null);
    setBumpStepIdx(null);
    setHintInfo(null);
    setShowWhy(false);
    setCommands((prev) => [...prev, cmd]);
  };

  const removeCommandAt = (idx: number) => {
    if (running || won) return;
    sfx.soft();
    setActiveFrame(null);
    setBumpStepIdx(null);
    setHintInfo(null);
    setCommands((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUndo = () => {
    if (running || won || commands.length === 0) return;
    sfx.soft();
    setActiveFrame(null);
    setBumpStepIdx(null);
    setHintInfo(null);
    setCommands((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (running || won) return;
    sfx.soft();
    setCommands([]);
    setActiveFrame(null);
    setBumpStepIdx(null);
    setHintInfo(null);
    setShowWhy(false);
    setCommentary(currentLevel.story);
  };

  const finishVictory = useCallback(
    (usedCmdCount: number, totalRuns: number) => {
      sfx.chest();
      setWon(true);
      setRunning(false);
      setCompletedIds((prev) => {
        const next = new Set([...prev, currentLevel.id]);
        try {
          localStorage.setItem(doneStoreKey, JSON.stringify([...next]));
        } catch {
          // ignore
        }
        return next;
      });
      setGameLevel(levelStoreKey, Math.min(ROBOT_TURTLES_LEVELS.length - 1, levelIndex + 1));
      awardStars(profile.id, 5);
      onComplete?.({ correct: 1, total: 1 });

      const struggled =
        hintsUsed > 0 || totalRuns >= 3 || usedCmdCount > currentLevel.minCommands + 3;
      const mastered =
        !struggled && usedCmdCount <= currentLevel.minCommands + 1 && hintsUsed === 0;

      let nextIdx = (levelIndex + 1) % ROBOT_TURTLES_LEVELS.length;
      let headline = 'Gem Collected! 🐢💎';
      let detail = `Your program guided the turtle to the Gem in ${usedCmdCount} commands!`;
      let btnText = 'Next Challenge ▶';

      if (struggled) {
        const peers = ROBOT_TURTLES_LEVELS.map((l, idx) => ({ l, idx })).filter(
          ({ l, idx }) => l.difficulty === currentLevel.difficulty && idx !== levelIndex
        );
        const uncompletedPeer = peers.find(({ l }) => !completedIds.has(l.id));
        nextIdx = uncompletedPeer ? uncompletedPeer.idx : peers[0]?.idx ?? levelIndex;
        headline = 'Awesome Debugging & Grit! 🛠️🌟';
        detail = `You tested and fixed your code like a real programmer! Let's practice another ${currentLevel.difficulty} mission!`;
        btnText = 'Practice Similar Card ▶';
      } else if (mastered) {
        nextIdx = Math.min(ROBOT_TURTLES_LEVELS.length - 1, levelIndex + 1);
        headline = 'Master Coder Unlocked! 🏆🐢';
        detail = `Super clean program! Solved in ${usedCmdCount} steps (optimal is ${currentLevel.minCommands})!`;
      }

      setEvalResult({
        isMastered: mastered,
        isStruggling: struggled,
        nextIndex: nextIdx,
        headline,
        detail,
        btnText,
      });
      setCommentary(headline);
      void speak(`${headline} Fantastic coding, ${playerName}! Plus 5 stars!`);
    },
    [currentLevel, hintsUsed, levelIndex, completedIds, profile.id, onComplete, playerName]
  );

  const handleRunProgram = () => {
    if (running || won || commands.length === 0) return;
    clearRunTimer();
    const frames = simulateProgram(currentLevel, commands);
    if (frames.length === 0) return;

    const nextRuns = runsTried + 1;
    setRunsTried(nextRuns);
    setRunning(true);
    setBumpStepIdx(null);
    setHintInfo(null);

    let idx = 0;
    const stepNext = () => {
      const frame = frames[idx];
      setActiveFrame(frame);
      setCommentary(frame.explanation);

      if (frame.command === 'LASER' && frame.meltedCell) {
        sfx.star();
      } else if (frame.status === 'bump') {
        sfx.soft();
      } else {
        sfx.tap();
      }

      if (frame.status === 'won') {
        finishVictory(idx + 1, nextRuns);
        return;
      }

      if (frame.status === 'bump') {
        setRunning(false);
        setBumpStepIdx(frame.bumpStepIndex ?? idx);
        void speak(frame.explanation);
        return;
      }

      idx++;
      if (idx < frames.length) {
        runTimerRef.current = setTimeout(stepNext, 450);
      } else {
        setRunning(false);
        const almostMsg =
          'Nice steps! Your turtle stopped before the Gem — add more commands or tap Hint!';
        setCommentary(almostMsg);
        void speak(almostMsg);
      }
    };

    stepNext();
  };

  const handleAskHint = () => {
    if (running || won) return;
    sfx.star();
    setHintsUsed((c) => c + 1);
    const details = getNextHintDetails(currentLevel, commands);
    setHintInfo(details);
    setShowWhy(true);
    setCommentary(`${details.headline} ${details.why}`);
    void speak(`${details.headline} ${details.why}`);
  };

  const handleAskWhy = () => {
    if (running || won) return;
    sfx.star();
    const details = hintInfo || getNextHintDetails(currentLevel, commands);
    setHintInfo(details);
    setShowWhy(true);
    setCommentary(`Why: ${details.why}`);
    void speak(details.why);
  };

  const handleApplyHintStep = () => {
    if (running || won) return;
    const details = hintInfo || getNextHintDetails(currentLevel, commands);
    sfx.tap();
    setActiveFrame(null);
    setBumpStepIdx(null);
    setHintInfo(null);
    setShowWhy(false);

    if (details.action === 'remove_bump' && details.bumpStepIndex !== undefined) {
      setCommands((prev) => prev.filter((_, i) => i !== details.bumpStepIndex));
      setCommentary(`Removed buggy Step ${details.bumpStepIndex + 1}! Ready to add the next move.`);
    } else if (details.action === 'append' && details.command) {
      setCommands((prev) => [...prev, details.command!]);
      setCommentary(`Added ${COMMAND_META[details.command].label} to your program!`);
    } else if (details.action === 'ready_to_run') {
      handleRunProgram();
    }
  };

  const n = currentLevel.gridSize;
  const boardPx = 372;

  return (
    <div
      className={`screen robot-turtles-screen theme-${theme.id}`}
      style={{ maxWidth: '1080px', margin: '0 auto', width: '100%' }}
    >
      {/* Top Header */}
      <header className="topbar" style={{ width: '100%', marginBottom: '6px' }}>
        <button className="back" onClick={onExit} aria-label="Back to Island">
          ⬅
        </button>
        <div style={{ flex: 1, textAlign: 'left' }}>
          <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 800, color: '#fff' }}>
            🐢 Robot Turtles: Code &amp; Go
          </h2>
          <span style={{ fontSize: '13px', color: '#fef08a' }}>
            {currentLevel.title} · {currentLevel.difficulty} ({currentLevel.minCommands} optimal steps)
          </span>
        </div>
        <div className="row align-center gap-8">
          <button
            className="chip-btn"
            style={{ padding: '6px 14px', fontSize: '13px' }}
            onClick={() => setShowLevelsModal(true)}
          >
            📋 Levels ({levelIndex + 1}/{ROBOT_TURTLES_LEVELS.length})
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

      {/* Difficulty Tier Strip */}
      <div
        className="row justify-center align-center gap-8"
        style={{ flexWrap: 'wrap', marginBottom: '10px' }}
        role="group"
        aria-label="Difficulty levels"
      >
        {ROBOT_TURTLES_DIFFICULTIES.map((tier) => {
          const isActive = currentLevel.difficulty === tier.key;
          const tierLvls = ROBOT_TURTLES_LEVELS.filter((l) => l.difficulty === tier.key);
          const doneCount = tierLvls.filter((l) => completedIds.has(l.id)).length;
          return (
            <button
              key={tier.key}
              className="chip-btn"
              aria-label={`Difficulty ${tier.label}`}
              aria-pressed={isActive}
              onClick={() => handleSelectDifficulty(tier.key)}
              style={{
                padding: '4px 14px',
                fontSize: '13px',
                fontWeight: 800,
                borderRadius: '20px',
                minHeight: '34px',
                background: isActive ? tier.color : 'rgba(15, 23, 42, 0.55)',
                color: isActive ? '#0f172a' : '#f8fafc',
                border: isActive ? '2px solid #fff' : `2px solid ${tier.color}`,
              }}
            >
              {tier.badge} {tier.label} ({doneCount}/{tierLvls.length})
            </button>
          );
        })}
      </div>

      {/* TOP PROGRAM TRACK RIBBON — Right at eye level above the board so Rowan clearly sees Done ✓ vs Now ▶ vs Next! */}
      <div
        style={{
          width: '100%',
          maxWidth: '1060px',
          margin: '0 auto 10px',
          background: 'rgba(15, 23, 42, 0.86)',
          borderRadius: '20px',
          padding: '10px 14px',
          border: running
            ? '3px solid #fde047'
            : bumpStepIdx !== null
            ? '3px solid #f87171'
            : '2px solid rgba(148, 163, 184, 0.45)',
          boxShadow: '0 6px 18px rgba(0,0,0,0.28)',
          textAlign: 'left',
        }}
      >
        <div className="row justify-between align-center" style={{ marginBottom: '6px', flexWrap: 'wrap', gap: '6px' }}>
          <span style={{ fontSize: '14px', fontWeight: 800, color: '#f8fafc' }}>
            📜 Your Program ({commands.length} steps)
            {commands.length > 0 && !running && !won ? ' — tap a step to remove' : ''}
          </span>
          <div className="row align-center gap-6" style={{ flexWrap: 'wrap' }}>
            {running && activeFrame && (
              <span
                style={{
                  background: '#fde047',
                  color: '#0f172a',
                  fontSize: '12px',
                  fontWeight: 900,
                  padding: '3px 10px',
                  borderRadius: '999px',
                }}
              >
                ▶ Step {activeFrame.stepIndex + 1} of {commands.length}
              </span>
            )}
            {!running && activeFrame && bumpStepIdx === null && !won && (
              <span
                style={{
                  background: '#16a34a',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: 800,
                  padding: '3px 10px',
                  borderRadius: '999px',
                }}
              >
                ✓ {activeFrame.stepIndex + 1} Done — add more steps!
              </span>
            )}
            {bumpStepIdx !== null && (
              <span
                style={{
                  background: '#dc2626',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: 800,
                  padding: '3px 10px',
                  borderRadius: '999px',
                }}
              >
                🛠️ Bug at Step {bumpStepIdx + 1}! (Steps 1–{bumpStepIdx} ✓ done)
              </span>
            )}
            <span
              className="badge-pill"
              style={{ background: '#dcfce7', color: '#166534', fontSize: '11px', fontWeight: 800 }}
            >
              Goal: ~{currentLevel.minCommands} steps
            </span>
          </div>
        </div>

        {commands.length === 0 ? (
          <div style={{ fontSize: '14px', color: '#cbd5e1', padding: '4px 0' }}>
            Tap <b>⬆️ Forward</b>, <b>↩️ Turn Left</b>, or <b>↪️ Turn Right</b> to build your steps, then press <b>▶ Run Code!</b>
          </div>
        ) : (
          <div className="row gap-6" style={{ flexWrap: 'wrap', justifyContent: 'flex-start' }}>
            {commands.map((cmd, i) => {
              const meta = COMMAND_META[cmd];
              const isBug = bumpStepIdx === i;
              const isExecuting = running && activeFrame?.stepIndex === i;
              const isDone =
                won ||
                (!isBug &&
                  activeFrame !== null &&
                  (running
                    ? i < activeFrame.stepIndex
                    : bumpStepIdx !== null
                    ? i < bumpStepIdx
                    : i <= activeFrame.stepIndex));
              return (
                <button
                  key={`${i}-${cmd}`}
                  className="chip-btn"
                  onClick={() => removeCommandAt(i)}
                  disabled={running || won}
                  aria-label={`Step ${i + 1}: ${meta.label}${isDone ? ' (done)' : isExecuting ? ' (running now)' : ''}, tap to delete`}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '14px',
                    fontSize: '14px',
                    fontWeight: 800,
                    background: isBug
                      ? '#dc2626'
                      : isExecuting
                      ? '#fde047'
                      : isDone
                      ? '#16a34a'
                      : meta.color,
                    color: isExecuting ? '#0f172a' : '#ffffff',
                    opacity: isDone && !won ? 0.85 : 1,
                    transform: isExecuting ? 'scale(1.08)' : 'none',
                    boxShadow: isExecuting ? '0 0 14px rgba(253, 224, 71, 0.85)' : 'none',
                    border: isBug
                      ? '3px solid #fef08a'
                      : isExecuting
                      ? '3px solid #ffffff'
                      : isDone
                      ? '2px solid #86efac'
                      : '2px solid rgba(255,255,255,0.75)',
                    minHeight: '40px',
                  }}
                >
                  {isDone ? '✓ ' : isExecuting ? '▶ ' : `${i + 1}. `}
                  {meta.icon} {meta.shortLabel}
                  {isBug ? ' ⚠️' : ''}
                </button>
              );
            })}
          </div>
        )}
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
        {/* LEFT COLUMN: SVG Meadow & Obstacle Grid */}
        <div
          style={{
            position: 'relative',
            width: `${boardPx}px`,
            height: `${boardPx}px`,
            background: '#1e293b',
            borderRadius: '24px',
            border: '5px solid #475569',
            boxShadow: '0 12px 28px rgba(0,0,0,0.38)',
            overflow: 'hidden',
            flexShrink: 0,
          }}
        >
          {/* Checkered Meadow Tiles */}
          {Array.from({ length: n * n }).map((_, idx) => {
            const r = Math.floor(idx / n);
            const c = idx % n;
            const key = coordKey(r, c);
            const isEven = (r + c) % 2 === 0;
            const isRock = rockSet.has(key);
            const isIce = displayIce.has(key);
            const isGem = currentLevel.gem.row === r && currentLevel.gem.col === c;
            return (
              <div
                key={key}
                style={{
                  position: 'absolute',
                  left: `${(c / n) * 100}%`,
                  top: `${(r / n) * 100}%`,
                  width: `${(1 / n) * 100}%`,
                  height: `${(1 / n) * 100}%`,
                  background: isEven ? '#14532d' : '#166534',
                  border: '1px solid rgba(255,255,255,0.08)',
                  boxSizing: 'border-box',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {isRock && <RockSvg />}
                {isIce && <IceSvg />}
                {isGem && !won && <GemSvg />}
              </div>
            );
          })}

          {/* Laser Beam Overlay */}
          {activeFrame?.laserBeam && (
            <svg
              viewBox={`0 0 ${n * 100} ${n * 100}`}
              width="100%"
              height="100%"
              style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: 12 }}
            >
              <line
                x1={activeFrame.laserBeam.fromCol * 100 + 50}
                y1={activeFrame.laserBeam.fromRow * 100 + 50}
                x2={activeFrame.laserBeam.toCol * 100 + 50}
                y2={activeFrame.laserBeam.toRow * 100 + 50}
                stroke="#f97316"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <line
                x1={activeFrame.laserBeam.fromCol * 100 + 50}
                y1={activeFrame.laserBeam.fromRow * 100 + 50}
                x2={activeFrame.laserBeam.toCol * 100 + 50}
                y2={activeFrame.laserBeam.toRow * 100 + 50}
                stroke="#fef08a"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </svg>
          )}

          {/* Animated Robot Turtle */}
          <div
            style={{
              position: 'absolute',
              left: `${(displayCol / n) * 100}%`,
              top: `${(displayRow / n) * 100}%`,
              width: `${(1 / n) * 100}%`,
              height: `${(1 / n) * 100}%`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'left 0.24s ease, top 0.24s ease',
              zIndex: 10,
            }}
          >
            <TurtleSvg dir={displayDir} bumped={activeFrame?.status === 'bump'} />
          </div>
        </div>

        {/* RIGHT COLUMN: Command Palette + Action Bar + Companion/Hint Card */}
        <div
          style={{
            flex: '1 1 380px',
            maxWidth: '540px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          {/* Command Palette (Big TV & Touch Tiles — right beside the board!) */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.68)',
              borderRadius: '20px',
              padding: '12px',
              border: '2px solid rgba(255,255,255,0.22)',
            }}
          >
            <div style={{ fontSize: '13px', fontWeight: 800, color: '#bae6fd', marginBottom: '8px', textAlign: 'left' }}>
              {isTVMode() ? '🎮 Tap or Press OK to Add Commands:' : '🎮 Tap to Add Commands:'}
            </div>
            <div className="row justify-center gap-10" style={{ flexWrap: 'wrap' }}>
              {(currentLevel.ice.length > 0
                ? (['F', 'L', 'R', 'LASER'] as TurtleCommand[])
                : (['F', 'L', 'R'] as TurtleCommand[])
              ).map((cmd) => {
                const meta = COMMAND_META[cmd];
                const isSuggested = hintInfo?.command === cmd;
                return (
                  <button
                    key={cmd}
                    className="option-tile btn"
                    onClick={() => appendCommand(cmd)}
                    disabled={running || won}
                    aria-label={`Add ${meta.label}`}
                    style={{
                      flex: '1 1 112px',
                      minHeight: '64px',
                      padding: '8px 10px',
                      borderRadius: '18px',
                      background: meta.color,
                      color: '#fff',
                      border: isSuggested ? '4px solid #fde047' : '2px solid rgba(255,255,255,0.8)',
                      boxShadow: isSuggested
                        ? '0 0 16px #fde047'
                        : '0 4px 10px rgba(0,0,0,0.28)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '2px',
                      fontWeight: 800,
                    }}
                  >
                    <span style={{ fontSize: '22px' }}>{meta.icon}</span>
                    <span style={{ fontSize: '13px', textShadow: '0 1px 2px rgba(0,0,0,0.4)' }}>
                      {meta.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Bar: Run, Undo, Clear — right below the command buttons! */}
          <div className="row justify-center gap-10" style={{ flexWrap: 'wrap' }}>
            <button
              className="btn primary big"
              onClick={handleRunProgram}
              disabled={running || won || commands.length === 0}
              style={{ flex: '1 1 170px', padding: '10px 24px', fontSize: '18px', borderRadius: '24px' }}
            >
              {running ? '🐢 Running...' : '▶ Run Code!'}
            </button>
            <button
              className="btn"
              onClick={handleUndo}
              disabled={running || won || commands.length === 0}
              style={{ padding: '10px 18px', fontSize: '15px', borderRadius: '22px' }}
            >
              ↩ Undo
            </button>
            <button
              className="btn"
              onClick={handleClear}
              disabled={running || won || commands.length === 0}
              style={{ padding: '10px 18px', fontSize: '15px', borderRadius: '22px' }}
            >
              🗑️ Clear
            </button>
          </div>

          {/* Companion & Hint Card */}
          <div
            style={{
              background: 'rgba(255,255,255,0.96)',
              borderRadius: '20px',
              border: '3px solid #10b981',
              padding: '12px 16px',
              color: '#0f172a',
              textAlign: 'left',
              boxShadow: '0 6px 18px rgba(0,0,0,0.22)',
            }}
          >
            <div className="row align-center gap-10">
              <HelperAvatar theme={theme} size={46} mood={won ? 'cheer' : 'talking'} />
              <div style={{ flex: 1 }}>
                <div className="row align-center gap-8" style={{ flexWrap: 'wrap' }}>
                  <b style={{ color: '#047857', fontSize: '15px' }}>{companionName}</b>
                </div>
                <p style={{ margin: '3px 0 0', fontSize: '14px', fontWeight: 600, color: '#1e293b' }}>
                  {commentary}
                </p>
              </div>
              <div className="row gap-6" style={{ flexWrap: 'wrap' }}>
                <button
                  className="btn"
                  style={{ padding: '6px 12px', fontSize: '13px', borderRadius: '14px' }}
                  onClick={handleAskHint}
                  disabled={running || won}
                >
                  💡 Hint
                </button>
                <button
                  className="btn"
                  style={{ padding: '6px 12px', fontSize: '13px', borderRadius: '14px' }}
                  onClick={handleAskWhy}
                  disabled={running || won}
                >
                  ❓ Why?
                </button>
                {hintInfo && (
                  <button
                    className="btn primary"
                    style={{ padding: '6px 12px', fontSize: '13px', borderRadius: '14px' }}
                    onClick={handleApplyHintStep}
                    disabled={running || won}
                  >
                    ➕ Add Hint Step
                  </button>
                )}
              </div>
            </div>

            {showWhy && hintInfo && (
              <div
                style={{
                  marginTop: '8px',
                  padding: '6px 12px',
                  background: '#eff6ff',
                  borderLeft: '4px solid #3b82f6',
                  borderRadius: '10px',
                  fontSize: '13px',
                  color: '#1e40af',
                  fontWeight: 700,
                }}
              >
                ❓ <b>Why this helps:</b> {hintInfo.why}
              </div>
            )}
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
            <div style={{ fontSize: '50px', marginBottom: '6px' }}>🐢💎🎉</div>
            <h1 style={{ fontSize: '25px', margin: '0 0 8px', color: '#047857' }}>
              {evalResult?.headline || 'Gem Collected!'}
            </h1>
            <p style={{ fontSize: '15px', margin: '0 0 14px', color: '#334155' }}>
              {evalResult?.detail}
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
                onClick={() => loadLevel(evalResult ? evalResult.nextIndex : (levelIndex + 1) % ROBOT_TURTLES_LEVELS.length)}
              >
                {evalResult?.btnText || 'Next Challenge ▶'}
              </button>
              <button className="btn" onClick={() => loadLevel(levelIndex)}>
                ↺ Replay
              </button>
              <button className="btn" onClick={onExit}>
                🗺️ Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Levels Modal */}
      {showLevelsModal && (
        <div className="overlay" style={{ zIndex: 90 }} onClick={() => setShowLevelsModal(false)}>
          <div
            className="card"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '560px',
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
                📋 Choose a Coding Mission (20 Levels)
              </h2>
              <button className="btn mini" onClick={() => setShowLevelsModal(false)}>
                ✕
              </button>
            </div>
            {ROBOT_TURTLES_DIFFICULTIES.map((tier) => {
              const lvls = ROBOT_TURTLES_LEVELS.filter((l) => l.difficulty === tier.key);
              return (
                <div key={tier.key} style={{ marginBottom: '14px', textAlign: 'left' }}>
                  <div style={{ fontSize: '13px', fontWeight: 800, color: tier.color, marginBottom: '6px' }}>
                    {tier.badge} {tier.label} ({tier.range})
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {lvls.map((lvl) => {
                      const isCur = lvl.id === currentLevel.id;
                      const isDone = completedIds.has(lvl.id);
                      return (
                        <button
                          key={lvl.id}
                          className="btn"
                          onClick={() => {
                            const idx = ROBOT_TURTLES_LEVELS.findIndex((x) => x.id === lvl.id);
                            loadLevel(idx);
                            setShowLevelsModal(false);
                          }}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '14px',
                            fontSize: '13px',
                            background: isCur ? '#fde047' : isDone ? '#065f46' : '#334155',
                            color: isCur ? '#0f172a' : '#fff',
                          }}
                        >
                          <b>#{lvl.id}</b> · {lvl.minCommands} steps {isDone ? '⭐' : ''}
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
