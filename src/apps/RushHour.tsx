import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { awardStars } from '../core/engine';
import { useBackHandler } from '../core/nav';
import { sfx, speak, stopSpeaking } from '../core/speech';
import type { MiniAppProps } from '../core/types';
import { Confetti, HelperAvatar } from '../ui/Art';
import {
  BOARD_SIZE,
  EXIT_ROW,
  explainMoveStep,
  findBlockingVehicle,
  getSlideRange,
  isLevelSolved,
  isValidMove,
  RUSH_HOUR_DIFFICULTIES,
  RUSH_HOUR_LEVELS,
  solveRushHour,
  type MoveStep,
  type RushHourDifficulty,
  type Vehicle,
} from './rushHourLogic';
import { RushHourVehicleArt } from './RushHourVehicleArt';

export interface SolveEvaluation {
  isMastered: boolean;
  isStruggling: boolean;
  recommendedLevelIndex: number;
  headline: string;
  explanation: string;
  buttonLabel: string;
}

export default function RushHour({ profile, theme, onExit, onComplete }: MiniAppProps) {
  const [levelIndex, setLevelIndex] = useState(0);
  const currentLevel = RUSH_HOUR_LEVELS[levelIndex] || RUSH_HOUR_LEVELS[0];

  // Vehicles state for the current board
  const [vehicles, setVehicles] = useState<Vehicle[]>(() =>
    currentLevel.vehicles.map((v) => ({ ...v }))
  );
  const [history, setHistory] = useState<Vehicle[][]>([]);
  const [selectedId, setSelectedId] = useState<string | null>('red');
  const [grabbedId, setGrabbedId] = useState<string | null>(null);
  const [blockingId, setBlockingId] = useState<string | null>(null);
  const [moveCount, setMoveCount] = useState(0);
  const [resetsThisLevel, setResetsThisLevel] = useState(0);
  const [hintsUsedThisLevel, setHintsUsedThisLevel] = useState(0);
  const [won, setWon] = useState(false);
  const [hintStep, setHintStep] = useState<MoveStep | null>(null);
  const [whyExplanation, setWhyExplanation] = useState<string | null>(null);
  const [commentary, setCommentary] = useState<string>('');
  const [showLevelModal, setShowLevelModal] = useState(false);
  const [modalTierFilter, setModalTierFilter] = useState<'All' | RushHourDifficulty>('All');
  const [completedLevels, setCompletedLevels] = useState<Set<number>>(() => new Set());
  const [exitingCar, setExitingCar] = useState(false);
  const [evaluation, setEvaluation] = useState<SolveEvaluation | null>(null);

  const carRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const blockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const companionName = theme.helper.name || 'Sheriff Woody';
  const playerName = profile.name || 'Rowan';

  // Load level
  const loadLevel = useCallback(
    (index: number) => {
      const lvl = RUSH_HOUR_LEVELS[index] || RUSH_HOUR_LEVELS[0];
      setLevelIndex(index);
      setVehicles(lvl.vehicles.map((v) => ({ ...v })));
      setHistory([]);
      setSelectedId('red');
      setGrabbedId(null);
      setBlockingId(null);
      setMoveCount(0);
      setResetsThisLevel(0);
      setHintsUsedThisLevel(0);
      setWon(false);
      setHintStep(null);
      setWhyExplanation(null);
      setExitingCar(false);
      setEvaluation(null);

      const msg = `${lvl.title} (${lvl.difficulty}). Clear the traffic jam so the red car can escape!`;
      setCommentary(msg);
      void speak(msg);
    },
    []
  );

  // Jump directly to the first uncompleted card (or first card) in a chosen difficulty tier
  const handleSelectDifficulty = useCallback(
    (tier: RushHourDifficulty) => {
      const tierIndices = RUSH_HOUR_LEVELS.map((lvl, idx) => ({ lvl, idx })).filter(
        ({ lvl }) => lvl.difficulty === tier
      );
      if (tierIndices.length === 0) return;
      const nextUnfinished = tierIndices.find(({ lvl }) => !completedLevels.has(lvl.id));
      const target = nextUnfinished ? nextUnfinished.idx : tierIndices[0].idx;
      sfx.tap();
      loadLevel(target);
    },
    [completedLevels, loadLevel]
  );

  // Initialize on mount
  useEffect(() => {
    stopSpeaking();
    const msg = `Welcome to Rush Hour, ${playerName}! Slide the cars to let the red car zoom out the exit!`;
    setCommentary(msg);
    void speak(msg);
    return () => {
      stopSpeaking();
      document.body.removeAttribute('data-nav-lock');
      if (blockTimerRef.current) clearTimeout(blockTimerRef.current);
    };
  }, [playerName]);

  // Selected & Grabbed vehicle objects
  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedId) || null,
    [vehicles, selectedId]
  );

  const grabbedVehicle = useMemo(
    () => (grabbedId ? vehicles.find((v) => v.id === grabbedId) || null : null),
    [vehicles, grabbedId]
  );

  // Lock global TV spatial navigation while actively driving a grabbed car
  useEffect(() => {
    if (grabbedId && !won && !showLevelModal) {
      document.body.setAttribute('data-nav-lock', '1');
    } else {
      document.body.removeAttribute('data-nav-lock');
    }
    return () => {
      document.body.removeAttribute('data-nav-lock');
    };
  }, [grabbedId, won, showLevelModal]);

  const releaseCar = useCallback(() => {
    if (!grabbedId) return;
    const prevId = grabbedId;
    setGrabbedId(null);
    setBlockingId(null);
    sfx.soft();
    requestAnimationFrame(() => {
      carRefs.current[prevId]?.focus();
    });
  }, [grabbedId]);

  const grabCar = useCallback((v: Vehicle) => {
    setSelectedId(v.id);
    setGrabbedId(v.id);
    setBlockingId(null);
    sfx.tap();
  }, []);

  // Hardware Back button: drop grabbed car first, or close cards modal, before exiting game
  useBackHandler(
    useCallback(() => {
      if (grabbedId) {
        releaseCar();
        return true;
      }
      return false;
    }, [grabbedId, releaseCar]),
    grabbedId !== null
  );

  useBackHandler(
    useCallback(() => {
      if (showLevelModal) {
        setShowLevelModal(false);
        return true;
      }
      return false;
    }, [showLevelModal]),
    showLevelModal
  );

  // Current slide range for the active (grabbed or selected) vehicle
  const activeVehicle = grabbedVehicle || selectedVehicle;
  const slideRange = useMemo(() => {
    if (!activeVehicle) return null;
    return getSlideRange(activeVehicle, vehicles);
  }, [activeVehicle, vehicles]);

  // Trigger brief visual wiggle on the blocking vehicle
  const triggerBlockerWiggle = useCallback((blocker: Vehicle | null) => {
    sfx.soft();
    if (!blocker) return;
    setBlockingId(blocker.id);
    setCommentary(`🚧 ${blocker.name} is blocking the lane! Press OK to park and move ${blocker.name} first!`);
    if (blockTimerRef.current) clearTimeout(blockTimerRef.current);
    blockTimerRef.current = setTimeout(() => {
      setBlockingId(null);
    }, 650);
  }, []);

  // Handle vehicle movement
  const handleMove = useCallback(
    (vehicleId: string, newPos: number) => {
      if (won || exitingCar) return;
      const v = vehicles.find((item) => item.id === vehicleId);
      if (!v) return;

      const currentPos = v.orientation === 'H' ? v.col : v.row;
      if (newPos === currentPos) return;

      if (!isValidMove(v, newPos, vehicles)) {
        const dir: -1 | 1 = newPos > currentPos ? 1 : -1;
        const blocker = findBlockingVehicle(v, dir, vehicles);
        triggerBlockerWiggle(blocker);
        return;
      }

      sfx.tap();
      setBlockingId(null);
      setHistory((prev) => [...prev, vehicles.map((item) => ({ ...item }))]);

      const updated = vehicles.map((item) => {
        if (item.id !== vehicleId) return item;
        return {
          ...item,
          col: item.orientation === 'H' ? newPos : item.col,
          row: item.orientation === 'V' ? newPos : item.row,
        };
      });

      const newMoveCount = moveCount + 1;
      setVehicles(updated);
      setMoveCount(newMoveCount);
      setHintStep(null);
      setWhyExplanation(null);

      // Check win condition
      if (isLevelSolved(updated)) {
        setGrabbedId(null);
        setBlockingId(null);
        setExitingCar(true);
        sfx.chest();
        setWon(true);
        setCompletedLevels((prev) => new Set([...prev, currentLevel.id]));
        awardStars(profile.id, 5);

        // Intelligent Adaptive Difficulty Evaluation
        const minMoves = currentLevel.minMoves;
        const tookManyMoves = newMoveCount >= Math.max(minMoves * 1.8, minMoves + 4);
        const struggling = tookManyMoves || hintsUsedThisLevel > 0 || resetsThisLevel > 0;
        const mastered =
          !struggling &&
          newMoveCount <= minMoves + 2 &&
          hintsUsedThisLevel === 0 &&
          resetsThisLevel === 0;

        let targetIndex = (levelIndex + 1) % RUSH_HOUR_LEVELS.length;
        let headline = 'Traffic Jam Solved! 🚗💨';
        let explanation = `You freed the red car in ${newMoveCount} moves! (Optimal is ${minMoves})`;
        let buttonLabel = 'Next Challenge ▶';

        if (struggling) {
          // If struggling, keep Rowan in the same difficulty tier to reinforce mechanics
          const sameTierIndices = RUSH_HOUR_LEVELS.map((lvl, idx) => ({ lvl, idx })).filter(
            ({ lvl, idx }) => lvl.difficulty === currentLevel.difficulty && idx !== levelIndex
          );

          // Prefer an uncompleted level in the same tier
          const uncompletedInTier = sameTierIndices.find(
            ({ lvl }) => !completedLevels.has(lvl.id)
          );

          if (uncompletedInTier) {
            targetIndex = uncompletedInTier.idx;
          } else if (sameTierIndices.length > 0) {
            targetIndex = sameTierIndices[0].idx;
          } else {
            targetIndex = levelIndex;
          }

          headline = 'Great Effort & Perseverance! 🌟';
          explanation = `You worked hard and solved that tricky jam! Let's practice another ${currentLevel.difficulty} puzzle so you master this sliding pattern!`;
          buttonLabel = 'Practice Similar Card ▶';

          const encourageMsg = `Super effort, ${playerName}! You stuck with it and cleared the jam! Let's practice another ${currentLevel.difficulty} puzzle together! +5 Stars!`;
          setCommentary(encourageMsg);
          void speak(encourageMsg);
        } else if (mastered) {
          // Mastered cleanly: advance to next level/tier
          targetIndex = Math.min(RUSH_HOUR_LEVELS.length - 1, levelIndex + 1);
          headline = 'Mastery Unlocked! 🏆';
          explanation = `Lightning fast driving! You solved this in only ${newMoveCount} moves (optimal is ${minMoves}) with zero hints or resets! Ready for bigger traffic jams!`;
          buttonLabel = 'Next Challenge ▶';

          const masterMsg = `Zoom! Incredible driving, ${playerName}! You mastered that jam like a pro! Ready for the next challenge! +5 Stars!`;
          setCommentary(masterMsg);
          void speak(masterMsg);
        } else {
          // Steady progress
          targetIndex = Math.min(RUSH_HOUR_LEVELS.length - 1, levelIndex + 1);
          const winMsg = `Yee-haw! The red car zoomed out to freedom! Fantastic job, ${playerName}! +5 Bonus Stars!`;
          setCommentary(winMsg);
          void speak(winMsg);
        }

        setEvaluation({
          isMastered: mastered,
          isStruggling: struggling,
          recommendedLevelIndex: targetIndex,
          headline,
          explanation,
          buttonLabel,
        });
      }
    },
    [
      vehicles,
      won,
      exitingCar,
      currentLevel,
      levelIndex,
      moveCount,
      hintsUsedThisLevel,
      resetsThisLevel,
      completedLevels,
      profile.id,
      playerName,
      triggerBlockerWiggle,
    ]
  );

  // Undo move
  const handleUndo = () => {
    if (history.length === 0 || won) return;
    sfx.soft();
    const previous = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setVehicles(previous);
    setMoveCount((c) => Math.max(0, c - 1));
    setHintStep(null);
    setBlockingId(null);
  };

  // Reset current level
  const handleReset = () => {
    sfx.soft();
    setResetsThisLevel((c) => c + 1);
    setVehicles(currentLevel.vehicles.map((v) => ({ ...v })));
    setHistory([]);
    setSelectedId('red');
    setGrabbedId(null);
    setBlockingId(null);
    setMoveCount(0);
    setWon(false);
    setHintStep(null);
    setWhyExplanation(null);
    setExitingCar(false);
    void speak('Board reset. Ready to try again!');
  };

  // Ask for Hint (+ TV Polish #3: auto-focus the hinted car so Rowan can immediately press OK & slide)
  const handleAskHint = () => {
    if (won) return;
    sfx.star();
    setHintsUsedThisLevel((c) => c + 1);

    const solution = solveRushHour(vehicles);
    if (!solution || solution.length === 0) {
      const msg = 'Keep sliding open spaces or reset to try a fresh path!';
      setCommentary(msg);
      setWhyExplanation(null);
      void speak(msg);
      return;
    }

    const nextStep = solution[0];
    const why = explainMoveStep(nextStep, solution, vehicles);
    setHintStep(nextStep);
    setWhyExplanation(why);
    setGrabbedId(null);
    setSelectedId(nextStep.vehicleId);

    // Move TV/keyboard focus directly onto the hinted car
    requestAnimationFrame(() => {
      carRefs.current[nextStep.vehicleId]?.focus();
    });

    const stepVehicle = vehicles.find((v) => v.id === nextStep.vehicleId);
    const vName = stepVehicle ? stepVehicle.name : 'car';
    const hintMsg = `Hint: Slide the ${vName} ${nextStep.direction} ${nextStep.delta} space${nextStep.delta > 1 ? 's' : ''}!`;
    setCommentary(hintMsg);
    void speak(`${hintMsg} ${why}`);
  };

  // Explain Why (Dedicated Help button)
  const handleAskWhy = () => {
    if (won) return;
    sfx.star();

    if (!hintStep || !whyExplanation) {
      handleAskHint();
      return;
    }

    setCommentary(`Why this move helps: ${whyExplanation}`);
    void speak(`Why this move helps: ${whyExplanation}`);
  };

  // Auto-apply hint (step forward)
  const handleApplyHint = () => {
    if (!hintStep || won) return;
    const v = vehicles.find((item) => item.id === hintStep.vehicleId);
    if (!v) return;

    const currentPos = v.orientation === 'H' ? v.col : v.row;
    const delta =
      hintStep.direction === 'right' || hintStep.direction === 'down'
        ? hintStep.delta
        : -hintStep.delta;
    handleMove(v.id, currentPos + delta);
  };

  // Chromecast / TV Remote "Grab & Drive" controller (ONLY active while a car is grabbed!)
  // In Browse Mode, global spatial nav (src/core/nav.ts) handles smooth D-pad navigation
  // across all cars and toolbar buttons without any conflict.
  useEffect(() => {
    if (!grabbedVehicle || won || showLevelModal) return;

    const handleDriveKeyDown = (e: KeyboardEvent) => {
      // Press OK / Enter / Space / Select to park & release the car
      if (
        e.key === 'Enter' ||
        e.key === ' ' ||
        e.key === 'Select' ||
        e.key === 'Accept' ||
        e.keyCode === 23
      ) {
        e.preventDefault();
        e.stopPropagation();
        releaseCar();
        return;
      }

      if (grabbedVehicle.orientation === 'H') {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          e.stopPropagation();
          handleMove(grabbedVehicle.id, grabbedVehicle.col - 1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          e.stopPropagation();
          handleMove(grabbedVehicle.id, grabbedVehicle.col + 1);
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          // Absorb perpendicular nudges while driving so focus never jumps accidentally
          e.preventDefault();
          e.stopPropagation();
          sfx.soft();
        }
      } else {
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          e.stopPropagation();
          handleMove(grabbedVehicle.id, grabbedVehicle.row - 1);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          e.stopPropagation();
          handleMove(grabbedVehicle.id, grabbedVehicle.row + 1);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          e.stopPropagation();
          sfx.soft();
        }
      }
    };

    window.addEventListener('keydown', handleDriveKeyDown, true);
    return () => window.removeEventListener('keydown', handleDriveKeyDown, true);
  }, [grabbedVehicle, won, showLevelModal, handleMove, releaseCar]);

  // Touch and Drag implementation (Supports iPad iOS 9 TouchEvents & Modern PointerEvents)
  const touchStartRef = useRef<{ id: string; clientX: number; clientY: number; startPos: number } | null>(
    null
  );

  const startDrag = (vehicleId: string, clientX: number, clientY: number) => {
    const v = vehicles.find((item) => item.id === vehicleId);
    if (!v || won) return;
    setSelectedId(v.id);
    const startPos = v.orientation === 'H' ? v.col : v.row;
    touchStartRef.current = { id: v.id, clientX, clientY, startPos };
  };

  const endDrag = (clientX: number, clientY: number, tileSizePx: number) => {
    if (!touchStartRef.current) return;
    const { id, clientX: startX, clientY: startY, startPos } = touchStartRef.current;
    touchStartRef.current = null;

    const v = vehicles.find((item) => item.id === id);
    if (!v) return;

    const deltaPx = v.orientation === 'H' ? clientX - startX : clientY - startY;
    const steps = Math.round(deltaPx / (tileSizePx || 60));

    if (steps !== 0) {
      handleMove(v.id, startPos + steps);
    }
  };

  return (
    <div className={`screen rush-hour-screen theme-${theme.id}`} style={{ maxWidth: '1000px', margin: '0 auto', width: '100%' }}>
      {/* Top Banner Navigation */}
      <header className="topbar" style={{ width: '100%', marginBottom: '8px' }}>
        <button
          className="back"
          onClick={onExit}
          aria-label="Back to Island"
        >
          ⬅
        </button>

        <div style={{ flex: 1, textAlign: 'left' }}>
          <h2
            style={{
              margin: 0,
              fontSize: '22px',
              fontWeight: 800,
              color: '#fff',
              textShadow: '0 2px 4px rgba(0,0,0,0.4)',
            }}
          >
            🚗 Rush Hour: Traffic Jam
          </h2>
          <span style={{ fontSize: '13px', opacity: 0.9, color: '#fef08a' }}>
            {currentLevel.title} · {currentLevel.difficulty} ({currentLevel.minMoves} min moves)
          </span>
        </div>

        <div className="row align-center gap-8">
          <button
            className="chip-btn"
            style={{ padding: '6px 14px', fontSize: '13px' }}
            onClick={() => {
              setModalTierFilter('All');
              setShowLevelModal(true);
            }}
          >
            📋 Cards ({levelIndex + 1}/{RUSH_HOUR_LEVELS.length})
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

      {/* Quick Difficulty Selector Strip */}
      <div
        className="row justify-center align-center gap-8"
        style={{ flexWrap: 'wrap', margin: '0 auto 10px', width: '100%', maxWidth: '760px' }}
        role="group"
        aria-label="Difficulty levels"
      >
        {RUSH_HOUR_DIFFICULTIES.map((tier) => {
          const tierLevels = RUSH_HOUR_LEVELS.filter((lvl) => lvl.difficulty === tier.key);
          const doneCount = tierLevels.filter((lvl) => completedLevels.has(lvl.id)).length;
          const isActive = currentLevel.difficulty === tier.key;
          return (
            <button
              key={tier.key}
              className="chip-btn"
              onClick={() => handleSelectDifficulty(tier.key)}
              aria-pressed={isActive}
              aria-label={`Difficulty ${tier.label}`}
              style={{
                padding: '5px 14px',
                fontSize: '13px',
                fontWeight: 800,
                borderRadius: '20px',
                background: isActive ? tier.color : 'rgba(15, 23, 42, 0.55)',
                color: isActive ? '#0f172a' : '#f8fafc',
                border: isActive ? '2px solid #ffffff' : `2px solid ${tier.color}`,
                boxShadow: isActive ? '0 4px 12px rgba(0, 0, 0, 0.3)' : 'none',
                minHeight: '34px',
              }}
            >
              {tier.badge} {tier.label}{' '}
              <span style={{ opacity: isActive ? 0.85 : 0.75, fontSize: '11px' }}>
                ({doneCount}/{tierLevels.length})
              </span>
            </button>
          );
        })}
      </div>

      {/* Companion Dialogue & Instructions */}
      <div
        style={{
          width: '100%',
          maxWidth: '700px',
          padding: '12px 18px',
          margin: '0 auto 12px',
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          background: 'rgba(255, 255, 255, 0.96)',
          borderRadius: '22px',
          border: '3px solid #f59e0b',
          boxShadow: '0 6px 18px rgba(0,0,0,0.25)',
          color: '#0f172a',
        }}
      >
        <HelperAvatar theme={theme} size={54} mood={won ? 'cheer' : 'talking'} />
        <div style={{ flex: 1, textAlign: 'left' }}>
          <div className="row align-center gap-8">
            <b style={{ fontSize: '16px', color: '#b45309' }}>{companionName}</b>
            <span
              className="badge-pill"
              style={{
                fontSize: '11px',
                fontWeight: 700,
                background: '#fef3c7',
                color: '#92400e',
                border: '1px solid #fde68a',
              }}
            >
              Moves: {moveCount}
            </span>
            {hintStep && (
              <span
                className="badge-pill"
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  background: '#dcfce7',
                  color: '#166534',
                  border: '1px solid #86efac',
                }}
              >
                💡 Hint Ready
              </span>
            )}
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '15px', fontWeight: 600, color: '#1e293b' }}>
            {commentary}
          </p>
          {whyExplanation && (
            <div
              style={{
                marginTop: '6px',
                padding: '6px 12px',
                background: '#eff6ff',
                borderLeft: '4px solid #3b82f6',
                borderRadius: '10px',
                fontSize: '13px',
                color: '#1e40af',
                fontWeight: 600,
                lineHeight: 1.35,
              }}
            >
              ❓ <b>Why this helps:</b> {whyExplanation}
            </div>
          )}
        </div>

        {/* Action buttons inside bar */}
        <div className="row gap-6">
          <button
            className="btn"
            style={{ padding: '6px 12px', fontSize: '13px', borderRadius: '16px' }}
            onClick={handleAskHint}
            disabled={won}
            title="Ask for a Hint"
          >
            💡 Hint
          </button>
          <button
            className="btn"
            style={{
              padding: '6px 12px',
              fontSize: '13px',
              borderRadius: '16px',
              background: whyExplanation ? '#dbeafe' : undefined,
              borderColor: whyExplanation ? '#93c5fd' : undefined,
            }}
            onClick={handleAskWhy}
            disabled={won}
            title="Explain why this move helps"
          >
            ❓ Why?
          </button>
          {hintStep && (
            <button
              className="btn primary"
              style={{ padding: '6px 12px', fontSize: '13px', borderRadius: '16px' }}
              onClick={handleApplyHint}
              disabled={won}
              title="Apply 1 Step"
            >
              ▶ Step
            </button>
          )}
        </div>
      </div>

      {/* Main Rush Hour Parking Lot Grid Container */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '16px',
        }}
      >
        {/* 6x6 Parking Lot Board */}
        <div
          id="rush-hour-board"
          style={{
            position: 'relative',
            width: '410px',
            height: '410px',
            maxWidth: '86vw',
            maxHeight: '86vw',
            background: '#334155',
            borderRadius: '24px',
            border: '6px solid #475569',
            boxShadow: 'inset 0 4px 10px rgba(0,0,0,0.5), 0 12px 28px rgba(0,0,0,0.4)',
            overflow: 'visible',
            touchAction: 'none',
          }}
        >
          {/* Subtle Grid Slot Markings + Glowing Open-Lane Track (iOS 9 friendly absolute cells) */}
          {Array.from({ length: BOARD_SIZE * BOARD_SIZE }).map((_, idx) => {
            const r = Math.floor(idx / BOARD_SIZE);
            const c = idx % BOARD_SIZE;

            // TV Polish #1: Highlight valid open lane squares for the grabbed (or selected) vehicle
            let laneChevron: string | null = null;
            if (activeVehicle && slideRange && !won) {
              if (activeVehicle.orientation === 'H' && r === activeVehicle.row) {
                if (c >= slideRange.min && c < activeVehicle.col) laneChevron = '◂';
                else if (c >= activeVehicle.col + activeVehicle.length && c < slideRange.max + activeVehicle.length) laneChevron = '▸';
              } else if (activeVehicle.orientation === 'V' && c === activeVehicle.col) {
                if (r >= slideRange.min && r < activeVehicle.row) laneChevron = '▴';
                else if (r >= activeVehicle.row + activeVehicle.length && r < slideRange.max + activeVehicle.length) laneChevron = '▾';
              }
            }
            const isGrabbedTrack = Boolean(laneChevron && grabbedVehicle);

            return (
              <div
                key={idx}
                className={isGrabbedTrack ? 'rush-lane-open' : undefined}
                onClick={() => {
                  if (!activeVehicle || won) return;
                  if (activeVehicle.orientation === 'H' && r === activeVehicle.row) {
                    handleMove(activeVehicle.id, c > activeVehicle.col ? c - activeVehicle.length + 1 : c);
                  } else if (activeVehicle.orientation === 'V' && c === activeVehicle.col) {
                    handleMove(activeVehicle.id, r > activeVehicle.row ? r - activeVehicle.length + 1 : r);
                  }
                }}
                style={{
                  position: 'absolute',
                  top: `${(r / BOARD_SIZE) * 100}%`,
                  left: `${(c / BOARD_SIZE) * 100}%`,
                  width: `${(1 / BOARD_SIZE) * 100}%`,
                  height: `${(1 / BOARD_SIZE) * 100}%`,
                  border: isGrabbedTrack
                    ? '2px solid rgba(250, 204, 21, 0.85)'
                    : laneChevron
                    ? '1px dashed rgba(125, 211, 252, 0.5)'
                    : '1px dashed rgba(255, 255, 255, 0.1)',
                  background: isGrabbedTrack
                    ? 'rgba(250, 204, 21, 0.22)'
                    : laneChevron
                    ? 'rgba(56, 189, 248, 0.12)'
                    : r === EXIT_ROW
                    ? 'rgba(250, 204, 21, 0.06)'
                    : 'transparent',
                  borderRadius: isGrabbedTrack ? '12px' : '0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: isGrabbedTrack ? '#fde047' : 'rgba(186, 230, 253, 0.55)',
                  fontSize: isGrabbedTrack ? '26px' : '18px',
                  fontWeight: 900,
                  cursor: laneChevron ? 'pointer' : 'default',
                  boxSizing: 'border-box',
                  transition: 'background 0.15s ease, border-color 0.15s ease',
                }}
              >
                {laneChevron || ''}
              </div>
            );
          })}

          {/* EXIT GATE MARKER (Row 2, Right Side) */}
          <div
            style={{
              position: 'absolute',
              top: `${(EXIT_ROW / BOARD_SIZE) * 100}%`,
              right: '-46px',
              width: '44px',
              height: `${(1 / BOARD_SIZE) * 100}%`,
              background: 'repeating-linear-gradient(45deg, #eab308, #eab308 8px, #1e293b 8px, #1e293b 16px)',
              borderTopRightRadius: '14px',
              borderBottomRightRadius: '14px',
              border: '2px solid #facc15',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 10px rgba(0,0,0,0.3)',
              color: '#fff',
              fontWeight: 900,
              fontSize: '10px',
              textShadow: '0 1px 2px #000',
              lineHeight: 1.2,
              zIndex: 3,
            }}
          >
            <span style={{ display: 'block', letterSpacing: '0.4px' }}>EXIT</span>
            <span style={{ display: 'block', fontSize: '13px', color: '#fef08a', marginTop: '2px' }}>▶</span>
          </div>

          {/* VEHICLES LAYER */}
          {vehicles.map((v) => {
            const isH = v.orientation === 'H';
            const isSel = selectedId === v.id;
            const isGrabbed = grabbedId === v.id;
            const isBlocker = blockingId === v.id;
            const isHint = hintStep?.vehicleId === v.id;
            const wPercent = isH ? (v.length / BOARD_SIZE) * 100 : (1 / BOARD_SIZE) * 100;
            const hPercent = isH ? (1 / BOARD_SIZE) * 100 : (v.length / BOARD_SIZE) * 100;
            const leftPercent = isH && v.isTarget && exitingCar ? 105 : (v.col / BOARD_SIZE) * 100;
            const topPercent = (v.row / BOARD_SIZE) * 100;
            const canSlideMinus = isGrabbed && slideRange ? (isH ? v.col > slideRange.min : v.row > slideRange.min) : false;
            const canSlidePlus = isGrabbed && slideRange ? (isH ? v.col < slideRange.max : v.row < slideRange.max) : false;

            return (
              <div
                key={v.id}
                ref={(el) => {
                  carRefs.current[v.id] = el;
                }}
                role="button"
                tabIndex={0}
                aria-pressed={isGrabbed}
                aria-label={`${v.name}, ${v.orientation === 'H' ? 'horizontal' : 'vertical'}${isGrabbed ? ', driving' : ''}`}
                className={`rush-car ${isSel ? 'selected' : ''} ${isGrabbed ? 'grabbed' : ''} ${isHint ? 'hinted' : ''} ${isBlocker ? 'rush-blocking-wiggle' : ''}`}
                onFocus={() => {
                  if (!grabbedId) setSelectedId(v.id);
                }}
                onClick={(e) => {
                  // On Chromecast remote (Select/keyCode 23 triggers click with detail===0) or in TV mode,
                  // pressing OK toggles Grab & Drive Mode!
                  const isRemoteOrTV =
                    e.detail === 0 ||
                    (typeof document !== 'undefined' && document.documentElement.classList.contains('tv-mode'));
                  if (isRemoteOrTV && !won) {
                    if (grabbedId === v.id) {
                      releaseCar();
                    } else {
                      grabCar(v);
                    }
                    return;
                  }
                  setSelectedId(v.id);
                  sfx.soft();
                  if (v.isTarget) sfx.tap();
                }}
                onKeyDown={(e) => {
                  if (won) return;
                  if (e.key === 'Enter' || e.key === ' ' || e.key === 'Select' || e.key === 'Accept' || e.keyCode === 23) {
                    e.preventDefault();
                    e.stopPropagation();
                    if (grabbedId === v.id) {
                      releaseCar();
                    } else {
                      grabCar(v);
                    }
                  }
                }}
                // Pointer / Mouse drag
                onPointerDown={(e) => startDrag(v.id, e.clientX, e.clientY)}
                onPointerUp={(e) => {
                  const boardEl = document.getElementById('rush-hour-board');
                  const tileSize = boardEl ? boardEl.clientWidth / 6 : 60;
                  endDrag(e.clientX, e.clientY, tileSize);
                }}
                // Legacy Touch Events for iPad iOS 9.3.5 Safari
                onTouchStart={(e) => {
                  if (e.touches[0]) {
                    startDrag(v.id, e.touches[0].clientX, e.touches[0].clientY);
                  }
                }}
                onTouchEnd={(e) => {
                  const boardEl = document.getElementById('rush-hour-board');
                  const tileSize = boardEl ? boardEl.clientWidth / 6 : 60;
                  if (e.changedTouches[0]) {
                    endDrag(e.changedTouches[0].clientX, e.changedTouches[0].clientY, tileSize);
                  }
                }}
                style={{
                  position: 'absolute',
                  left: `${leftPercent}%`,
                  top: `${topPercent}%`,
                  width: `${wPercent}%`,
                  height: `${hPercent}%`,
                  padding: '3px',
                  boxSizing: 'border-box',
                  transition: exitingCar && v.isTarget ? 'left 0.8s ease-in' : 'left 0.16s ease, top 0.16s ease, transform 0.16s ease',
                  transform: isGrabbed ? 'scale(1.06)' : undefined,
                  zIndex: isGrabbed ? 25 : isBlocker ? 20 : isSel ? 10 : 2,
                  cursor: isGrabbed ? 'grabbing' : 'grab',
                }}
              >
                {/* Top-Down SVG Vehicle Art */}
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    position: 'relative',
                    borderRadius: '18px',
                  }}
                >
                  <RushHourVehicleArt
                    vehicle={v}
                    isSelected={isSel}
                    isGrabbed={isGrabbed}
                    isHinted={isHint}
                    isBlocker={isBlocker}
                  />

                  {/* Glowing Grab & Drive Direction Badges overlaid on open ends */}
                  {isGrabbed && canSlideMinus && (
                    <span
                      className="rush-drive-arrow"
                      style={{
                        position: 'absolute',
                        left: isH ? '4px' : '50%',
                        top: isH ? '50%' : '4px',
                        transform: isH ? 'translateY(-50%)' : 'translateX(-50%)',
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        background: 'rgba(15, 23, 42, 0.85)',
                        border: '2px solid #fde047',
                        color: '#fef08a',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '13px',
                        fontWeight: 900,
                        pointerEvents: 'none',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.55)',
                      }}
                    >
                      {isH ? '◀' : '▲'}
                    </span>
                  )}

                  {isGrabbed && canSlidePlus && (
                    <span
                      className="rush-drive-arrow"
                      style={{
                        position: 'absolute',
                        right: isH ? '4px' : undefined,
                        left: isH ? undefined : '50%',
                        bottom: isH ? undefined : '4px',
                        top: isH ? '50%' : undefined,
                        transform: isH ? 'translateY(-50%)' : 'translateX(-50%)',
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        background: 'rgba(15, 23, 42, 0.85)',
                        border: '2px solid #fde047',
                        color: '#fef08a',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '13px',
                        fontWeight: 900,
                        pointerEvents: 'none',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.55)',
                      }}
                    >
                      {isH ? '▶' : '▼'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* TV Polish #4: Clean TV Driving / Browse HUD */}
      {!won && grabbedVehicle && (
        <div
          className="rush-driving-hud"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '12px',
            padding: '8px 18px',
            marginBottom: '12px',
            borderRadius: '24px',
            background: 'linear-gradient(135deg, #fef08a 0%, #f59e0b 100%)',
            color: '#451a03',
            fontWeight: 800,
            fontSize: '15px',
            boxShadow: '0 6px 18px rgba(245, 158, 11, 0.45)',
            border: '3px solid #fff',
          }}
        >
          <span>
            🎮 Driving <b>{grabbedVehicle.name}</b> · Press{' '}
            <b>{grabbedVehicle.orientation === 'H' ? '◀ ▶' : '▲ ▼'}</b> to slide · Press <b>OK</b> to park
          </span>
          <button
            className="btn"
            style={{
              padding: '4px 12px',
              fontSize: '13px',
              borderRadius: '14px',
              minHeight: '30px',
              background: '#fff',
              color: '#0f172a',
            }}
            onClick={releaseCar}
          >
            🅿️ Park
          </button>
        </div>
      )}

      {!won && !grabbedVehicle && (
        <div
          className="rush-tv-browse-hud"
          style={{
            padding: '6px 16px',
            marginBottom: '10px',
            borderRadius: '20px',
            background: 'rgba(15, 23, 42, 0.65)',
            color: '#e0f2fe',
            fontWeight: 700,
            fontSize: '14px',
            border: '2px solid rgba(56, 189, 248, 0.5)',
          }}
        >
          🎮 Move onto any car and press <b>OK</b> to grab &amp; drive!
        </div>
      )}

      {/* Touch & Desktop Directional Slide Buttons for Selected Car (Hidden in TV Mode for cleaner remote nav) */}
      {selectedVehicle && !won && (
        <div
          className="rush-touch-controls"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '14px',
          }}
        >
          <div className="row align-center gap-8">
            <span style={{ fontSize: '14px', fontWeight: 700, color: '#93c5fd' }}>
              Slide {selectedVehicle.name}:
            </span>

            {selectedVehicle.orientation === 'H' ? (
              <>
                <button
                  className="btn"
                  style={{ padding: '8px 20px', fontSize: '18px', borderRadius: '20px' }}
                  onClick={() => handleMove(selectedVehicle.id, selectedVehicle.col - 1)}
                  disabled={slideRange ? selectedVehicle.col <= slideRange.min : false}
                >
                  ◀ Left
                </button>
                <button
                  className="btn"
                  style={{ padding: '8px 20px', fontSize: '18px', borderRadius: '20px' }}
                  onClick={() => handleMove(selectedVehicle.id, selectedVehicle.col + 1)}
                  disabled={slideRange ? selectedVehicle.col >= slideRange.max : false}
                >
                  Right ▶
                </button>
              </>
            ) : (
              <>
                <button
                  className="btn"
                  style={{ padding: '8px 20px', fontSize: '18px', borderRadius: '20px' }}
                  onClick={() => handleMove(selectedVehicle.id, selectedVehicle.row - 1)}
                  disabled={slideRange ? selectedVehicle.row <= slideRange.min : false}
                >
                  ▲ Up
                </button>
                <button
                  className="btn"
                  style={{ padding: '8px 20px', fontSize: '18px', borderRadius: '20px' }}
                  onClick={() => handleMove(selectedVehicle.id, selectedVehicle.row + 1)}
                  disabled={slideRange ? selectedVehicle.row >= slideRange.max : false}
                >
                  ▼ Down
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Control Buttons (Undo, Reset, Level Switcher) */}
      <div className="row justify-center gap-12" style={{ flexWrap: 'wrap' }}>
        <button
          className="btn"
          style={{ padding: '10px 18px', fontSize: '15px', borderRadius: '22px' }}
          onClick={handleUndo}
          disabled={history.length === 0 || won}
        >
          ↩ Undo
        </button>
        <button
          className="btn"
          style={{ padding: '10px 18px', fontSize: '15px', borderRadius: '22px' }}
          onClick={handleReset}
          disabled={won}
        >
          ↺ Reset Board
        </button>
        <button
          className="btn"
          style={{ padding: '10px 18px', fontSize: '15px', borderRadius: '22px' }}
          onClick={() => setShowLevelModal(true)}
        >
          🗂️ Next / Choose Card
        </button>
      </div>

      {/* WIN OVERLAY CELEBRATION */}
      {won && (
        <div className="overlay" style={{ zIndex: 100 }}>
          <Confetti />
          <div
            className="card"
            style={{
              maxWidth: '480px',
              padding: '28px',
              textAlign: 'center',
              background: 'linear-gradient(145deg, #ffffff, #fef3c7)',
              borderRadius: '32px',
              border: evaluation?.isStruggling ? '5px solid #38bdf8' : '5px solid #facc15',
              boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
              color: '#0f172a',
            }}
          >
            <div style={{ fontSize: '54px', marginBottom: '8px' }}>
              {evaluation?.isMastered ? '🏆🚗💨' : evaluation?.isStruggling ? '💪🧩🚙' : '🚗💨🎉'}
            </div>
            <h1 style={{ fontSize: '26px', margin: '0 0 8px', color: '#b45309' }}>
              {evaluation?.headline || 'Traffic Jam Solved!'}
            </h1>
            <p style={{ fontSize: '15px', margin: '0 0 14px', color: '#334155' }}>
              {evaluation?.explanation ||
                `Rowan zoomed the red escape car out of the traffic jam in ${moveCount} moves!`}
            </p>

            {/* Adaptive Progression Banner */}
            {evaluation?.isStruggling && (
              <div
                style={{
                  background: '#e0f2fe',
                  border: '2px solid #38bdf8',
                  borderRadius: '16px',
                  padding: '8px 14px',
                  marginBottom: '16px',
                  fontSize: '13px',
                  color: '#0369a1',
                  fontWeight: 700,
                }}
              >
                🔄 <b>Adaptive Practice:</b> Practicing another <b>{currentLevel.difficulty}</b> puzzle
                to build confidence and pattern mastery!
              </div>
            )}
            {evaluation?.isMastered && (
              <div
                style={{
                  background: '#fef08a',
                  border: '2px solid #eab308',
                  borderRadius: '16px',
                  padding: '8px 14px',
                  marginBottom: '16px',
                  fontSize: '13px',
                  color: '#854d0e',
                  fontWeight: 700,
                }}
              >
                ⭐ <b>Mastery Unlocked:</b> Optimal speed achieved! Leveling up!
              </div>
            )}

            <div
              style={{
                display: 'inline-block',
                background: '#fef08a',
                color: '#854d0e',
                fontWeight: 800,
                padding: '6px 16px',
                borderRadius: '20px',
                marginBottom: '20px',
              }}
            >
              ⭐ +5 Stars Earned! ⭐
            </div>

            <div className="row justify-center gap-12" style={{ flexWrap: 'wrap' }}>
              <button
                className="btn primary big"
                data-autofocus
                style={{ padding: '12px 26px', fontSize: '17px', borderRadius: '26px' }}
                onClick={() =>
                  loadLevel(
                    evaluation
                      ? evaluation.recommendedLevelIndex
                      : (levelIndex + 1) % RUSH_HOUR_LEVELS.length
                  )
                }
              >
                {evaluation?.buttonLabel || 'Next Challenge ▶'}
              </button>
              <button
                className="btn"
                style={{ padding: '12px 20px', fontSize: '16px', borderRadius: '26px' }}
                onClick={() => loadLevel(levelIndex)}
              >
                ↺ Replay
              </button>
              <button
                className="btn"
                style={{ padding: '12px 20px', fontSize: '16px', borderRadius: '26px' }}
                onClick={() => {
                  setWon(false);
                  setShowLevelModal(true);
                }}
              >
                📋 Choose Card
              </button>
              <button
                className="btn"
                style={{ padding: '12px 20px', fontSize: '16px', borderRadius: '26px' }}
                onClick={onExit}
              >
                🗺️ Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CHALLENGE CARD SELECTOR MODAL */}
      {showLevelModal && (
        <div className="overlay" style={{ zIndex: 90 }} onClick={() => setShowLevelModal(false)}>
          <div
            className="card"
            style={{
              maxWidth: '560px',
              maxHeight: '85vh',
              overflowY: 'auto',
              padding: '24px',
              borderRadius: '28px',
              background: '#1e293b',
              color: '#f8fafc',
              border: '3px solid #64748b',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="row justify-between align-center" style={{ width: '100%', marginBottom: '12px' }}>
              <h2 style={{ margin: 0, fontSize: '22px', color: '#facc15' }}>
                📋 Choose a Challenge Card ({RUSH_HOUR_LEVELS.length} Cards)
              </h2>
              <button
                className="btn mini"
                onClick={() => setShowLevelModal(false)}
                style={{ padding: '4px 10px', fontSize: '16px' }}
              >
                ✕
              </button>
            </div>

            {/* Difficulty Filter Tabs inside Card Deck Modal */}
            <div
              className="row justify-center gap-6"
              style={{ flexWrap: 'wrap', width: '100%', marginBottom: '14px' }}
            >
              <button
                className="chip-btn"
                onClick={() => setModalTierFilter('All')}
                style={{
                  padding: '5px 12px',
                  fontSize: '12px',
                  fontWeight: 800,
                  borderRadius: '16px',
                  minHeight: '32px',
                  background: modalTierFilter === 'All' ? '#facc15' : '#334155',
                  color: modalTierFilter === 'All' ? '#0f172a' : '#e2e8f0',
                  border: modalTierFilter === 'All' ? '2px solid #fff' : '1px solid rgba(255,255,255,0.2)',
                }}
              >
                All ({RUSH_HOUR_LEVELS.length})
              </button>
              {RUSH_HOUR_DIFFICULTIES.map((tier) => {
                const active = modalTierFilter === tier.key;
                const count = RUSH_HOUR_LEVELS.filter((l) => l.difficulty === tier.key).length;
                return (
                  <button
                    key={tier.key}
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

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
              {RUSH_HOUR_DIFFICULTIES.filter(
                (t) => modalTierFilter === 'All' || modalTierFilter === t.key
              ).map((tier) => {
                const tierLevels = RUSH_HOUR_LEVELS.filter((lvl) => lvl.difficulty === tier.key);
                if (tierLevels.length === 0) return null;

                return (
                  <div key={tier.key} style={{ textAlign: 'left' }}>
                    <div
                      style={{
                        fontSize: '14px',
                        fontWeight: 800,
                        color: tier.color,
                        marginBottom: '8px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.8px',
                      }}
                    >
                      {tier.badge} {tier.label} Cards ({tier.range})
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {tierLevels.map((lvl) => {
                        const isDone = completedLevels.has(lvl.id);
                        const isCurrent = currentLevel.id === lvl.id;
                        return (
                          <button
                            key={lvl.id}
                            className="btn"
                            aria-label={`Card #${lvl.id}, ${lvl.minMoves} moves`}
                            onClick={() => {
                              const idx = RUSH_HOUR_LEVELS.findIndex((item) => item.id === lvl.id);
                              loadLevel(idx);
                              setShowLevelModal(false);
                            }}
                            style={{
                              padding: '8px 8px',
                              minWidth: '96px',
                              flex: '1 1 96px',
                              maxWidth: '126px',
                              margin: '3px',
                              borderRadius: '16px',
                              fontSize: '13px',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              background: isCurrent ? '#facc15' : isDone ? '#1e3a5f' : '#334155',
                              color: isCurrent ? '#1e293b' : '#f8fafc',
                              border: isCurrent ? '2px solid #fff' : '1px solid rgba(255,255,255,0.2)',
                            }}
                          >
                            <span style={{ fontWeight: 800 }}>#{lvl.id}</span>
                            <span style={{ fontSize: '11px', opacity: 0.85 }}>{lvl.minMoves} moves</span>
                            {isDone && <span style={{ fontSize: '12px' }}>⭐ Done</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
