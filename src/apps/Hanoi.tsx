import { useMemo, useState } from 'react';
import { awardStars } from '../core/engine';
import { sfx, speak, stopSpeaking } from '../core/speech';
import type { MiniAppProps, Theme } from '../core/types';
import { Confetti } from '../ui/Art';
import { GameShell, useStoredLevel } from '../ui/GameShell';
import { Bubble } from '../ui/QuestionCard';
import {
  canMove,
  disksFor,
  getHanoiGuidance,
  isWon,
  move,
  optimalMoves,
  startState,
  topDisk,
  type Pegs,
} from './hanoi';

function Game({ n, level, theme, childName, onWin, onNext, onSelectLevel, onExit }: {
  n: number;
  level: number;
  theme: Theme;
  childName?: string;
  onWin: (stars: number) => void;
  onNext: () => void;
  onSelectLevel: (lvl: number) => void;
  onExit: () => void;
}) {
  const [s, setS] = useState<Pegs>(startState(n));
  const [history, setHistory] = useState<Pegs[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  // Per-move hint escalation: 0 = none, 1 = source peg + why, 2 = source + destination peg
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [hint, setHint] = useState<{ from: number; to: number; why?: string } | null>(null);
  const [hintsUsedTotal, setHintsUsedTotal] = useState(0);
  const [offTrackStreak, setOffTrackStreak] = useState(0);
  const [shake, setShake] = useState<number | null>(null);
  const [bubble, setBubble] = useState(
    `Move the whole tower to the flag peg. Only one disk at a time, and never a big disk on a small one.`
  );

  const won = isWon(s);
  const best = optimalMoves(n);
  const guidance = useMemo(() => getHanoiGuidance(s), [s]);
  const isStuck = offTrackStreak >= 3 && !won;
  const isHardTower = n >= 5;

  const commitMove = (fromPeg: number, toPeg: number, viaHelper = false) => {
    const prevStepsLeft = guidance.stepsRemaining;
    const prevLocked = guidance.lockedOnGoal;
    const next = move(s, fromPeg, toPeg);
    const nextGuidance = getHanoiGuidance(next);
    const nextMoves = moves + 1;

    setHistory((h) => [...h, s]);
    setS(next);
    setSel(null);
    setMoves(nextMoves);
    setHint(null);
    setHintLevel(0);
    sfx.tap();

    if (isWon(next)) {
      sfx.chest();
      const stars = nextMoves === best && hintsUsedTotal === 0 ? 5 : nextMoves <= best + 4 ? 4 : 3;
      onWin(stars);
      const raw =
        nextMoves === best
          ? 'Perfect! The fewest possible moves!'
          : (theme.praise[0] || 'Great job! You solved the whole tower!');
      const m = raw.replaceAll('{name}', childName || 'Rowan');
      setBubble(m);
      void speak(m);
      return;
    }

    // Celebrate big disk milestones on larger towers!
    if (nextGuidance.lockedOnGoal > prevLocked) {
      sfx.star();
      const lockedDiskNum = n - nextGuidance.lockedOnGoal + 1;
      const cheer = `Awesome! Disk ${lockedDiskNum} is locked on the Flag Peg! (${nextGuidance.lockedOnGoal} of ${n} done!)`;
      setBubble(cheer);
      void speak(cheer);
      setOffTrackStreak(0);
      return;
    }

    // Track if player is wandering away from the solution (stuck detector)
    if (!viaHelper && nextGuidance.stepsRemaining > prevStepsLeft) {
      const nextStreak = offTrackStreak + 1;
      setOffTrackStreak(nextStreak);
      if (nextStreak >= 3) {
        const nudge =
          'Tricky knot! No worries — tap 💡 Hint to see the next smart move, or ↩ Undo to step back!';
        setBubble(nudge);
        void speak(nudge);
      }
    } else {
      setOffTrackStreak(0);
    }
  };

  const tap = (peg: number) => {
    if (won) return;
    if (sel === null) {
      if (topDisk(s, peg) < 0) {
        setShake(peg);
        setTimeout(() => setShake(null), 400);
        return;
      }
      sfx.tap();
      setSel(peg);
      return;
    }
    if (sel === peg) {
      setSel(null);
      return;
    }
    if (!canMove(s, sel, peg)) {
      sfx.soft();
      setShake(peg);
      setTimeout(() => setShake(null), 400);
      const nextStreak = offTrackStreak + 1;
      setOffTrackStreak(nextStreak);
      const m =
        nextStreak >= 2
          ? "A big disk can't sit on a small one. Tap 💡 Hint if you'd like a clue!"
          : "A big disk can't sit on a small one. Try another peg.";
      setBubble(m);
      void speak(m);
      return;
    }
    commitMove(sel, peg, false);
  };

  // Unlimited per-move escalating hint with "Why?" explanation
  const askHint = () => {
    if (won || !guidance.nextStep) return;
    sfx.star();
    setSel(null);
    setOffTrackStreak(0);
    setHintsUsedTotal((c) => c + 1);

    const step = guidance.nextStep;
    const diskNum = step.disk + 1;
    const fromName = step.from === 2 ? 'Flag Peg' : `Peg ${step.from + 1}`;
    const toName = step.to === 2 ? 'Flag Peg' : `Peg ${step.to + 1}`;

    if (hintLevel === 0) {
      setHintLevel(1);
      setHint({ from: step.from, to: -1, why: guidance.why });
      const msg = `Pick up Disk ${diskNum} from ${fromName}. ${guidance.why}`;
      setBubble(msg);
      void speak(msg);
    } else {
      setHintLevel(2);
      setHint({ from: step.from, to: step.to, why: guidance.why });
      const msg = `Move Disk ${diskNum} from ${fromName} to ${toName}! ${guidance.why}`;
      setBubble(msg);
      void speak(msg);
    }
  };

  // Helper executes 1 optimal step so Rowan never gets permanently stuck on 5–7 disks
  const handleDoStep = () => {
    if (won || !guidance.nextStep) return;
    const step = guidance.nextStep;
    const diskNum = step.disk + 1;
    const toName = step.to === 2 ? 'the Flag Peg' : `Peg ${step.to + 1}`;
    setHintsUsedTotal((c) => c + 1);
    commitMove(step.from, step.to, true);
    const stepMsg = `Moved Disk ${diskNum} to ${toName}! ${guidance.why}`;
    setBubble(stepMsg);
    void speak(stepMsg);
  };

  const handleUndo = () => {
    if (history.length === 0 || won) return;
    sfx.soft();
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setS(prev);
    setSel(null);
    setMoves((m) => Math.max(0, m - 1));
    setHint(null);
    setHintLevel(0);
    setOffTrackStreak(0);
    setBubble('Stepped back 1 move! Try a different peg.');
  };

  const handleRestart = () => {
    sfx.soft();
    setS(startState(n));
    setHistory([]);
    setSel(null);
    setMoves(0);
    setHint(null);
    setHintLevel(0);
    setOffTrackStreak(0);
    setBubble(`Fresh start with ${n} disks! Move the whole tower to the flag peg.`);
  };

  // Responsive disk height so 6–7 disks fit cleanly inside the peg container
  const diskHeightPx = n >= 7 ? 24 : n === 6 ? 28 : 34;

  return (
    <GameShell
      title="Tower Puzzle"
      icon="🗼"
      onExit={onExit}
      right={`${n} disks · ${moves} moves · best ${best}`}
      className="hanoi"
    >
      {/* Disk Size Selector + Milestone Progress Strip */}
      <div
        className="row justify-center align-center gap-8"
        style={{ flexWrap: 'wrap', marginBottom: '6px', width: '100%', maxWidth: '860px' }}
      >
        <div className="row align-center gap-6">
          {[0, 1, 2, 3, 4].map((lvl) => {
            const diskCount = disksFor(lvl);
            const active = lvl === level;
            return (
              <button
                key={lvl}
                className={`chip-btn${active ? ' active' : ''}`}
                style={{
                  padding: '4px 12px',
                  fontSize: '13px',
                  fontWeight: 800,
                  background: active ? '#facc15' : 'rgba(15, 23, 42, 0.45)',
                  color: active ? '#422006' : '#fff',
                  border: active ? '2px solid #fff' : '2px solid rgba(255,255,255,0.25)',
                  minHeight: '34px',
                }}
                onClick={() => onSelectLevel(lvl)}
                aria-label={`${diskCount} disks`}
              >
                {diskCount} Disks
              </button>
            );
          })}
        </div>

        {(n >= 4 || hint !== null) && !won && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              padding: '5px 14px',
              borderRadius: '18px',
              background: 'rgba(15, 23, 42, 0.55)',
              color: '#fef08a',
              fontSize: '13px',
              fontWeight: 700,
              border: '1px solid rgba(250, 204, 21, 0.45)',
            }}
          >
            <span>🎯 {guidance.subGoal}</span>
            <span style={{ color: '#93c5fd' }}>· 🧭 {guidance.stepsRemaining} left</span>
          </div>
        )}
      </div>

      <Bubble theme={theme} text={bubble} />

      <div className="pegs">
        {[0, 1, 2].map((p) => {
          const disks = s.map((peg, d) => (peg === p ? d : -1)).filter((d) => d >= 0); // small -> large, top to bottom
          const isHintFrom = hint !== null && hint.from === p;
          const isHintTo = hint !== null && hint.to === p;
          return (
            <button
              key={p}
              className={`hpeg${sel === p ? ' sel' : ''}${isHintFrom || isHintTo ? ' hint' : ''}${shake === p ? ' shake' : ''}`}
              onClick={() => tap(p)}
              aria-label={`peg ${p + 1}${p === 2 ? ', goal' : ''}`}
            >
              <span className="flag">{p === 2 ? '🏁' : p + 1}</span>
              {isHintFrom && (
                <span
                  style={{
                    position: 'absolute',
                    top: '48px',
                    zIndex: 5,
                    background: '#22c55e',
                    color: '#fff',
                    fontWeight: 900,
                    fontSize: '12px',
                    padding: '2px 10px',
                    borderRadius: '12px',
                    boxShadow: '0 3px 8px rgba(0,0,0,0.3)',
                  }}
                >
                  👆 Pick Up
                </span>
              )}
              {isHintTo && (
                <span
                  style={{
                    position: 'absolute',
                    top: '48px',
                    zIndex: 5,
                    background: '#38bdf8',
                    color: '#082f49',
                    fontWeight: 900,
                    fontSize: '12px',
                    padding: '2px 10px',
                    borderRadius: '12px',
                    boxShadow: '0 3px 8px rgba(0,0,0,0.3)',
                  }}
                >
                  👇 Drop Here
                </span>
              )}
              <span className="pole" />
              <span className="stack">
                {disks.map((d, i) => (
                  <span
                    key={d}
                    className={`disk${sel === p && i === 0 ? ' lifted' : ''}`}
                    style={{
                      width: `${30 + (n === 1 ? 0 : (d / (n - 1)) * 64)}%`,
                      height: `${diskHeightPx}px`,
                      background: `hsl(${d * 48 + 8} 82% 54%)`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fff',
                      fontWeight: 900,
                      fontSize: n >= 6 ? '14px' : '16px',
                      textShadow: '0 1px 3px rgba(0,0,0,0.55)',
                    }}
                  >
                    {d + 1}
                  </span>
                ))}
              </span>
            </button>
          );
        })}
      </div>

      {/* Controls: Unlimited Guided Hint, Step Assist, Undo, Start Over */}
      <div className="row justify-center gap-10" style={{ flexWrap: 'wrap' }}>
        <button
          className={`btn${isStuck ? ' primary' : ''}`}
          onClick={askHint}
          disabled={won}
          style={{
            boxShadow: isStuck ? '0 0 0 4px rgba(250, 204, 21, 0.7)' : undefined,
          }}
        >
          {hintLevel === 0 ? '💡 Hint' : '💡 Show Target Peg'}
        </button>

        {(hint !== null || isHardTower || isStuck) && !won && (
          <button
            className="btn primary"
            onClick={handleDoStep}
            title="Let your buddy move 1 disk for you"
          >
            ▶ Do 1 Step
          </button>
        )}

        <button className="btn" onClick={handleUndo} disabled={history.length === 0 || won}>
          ↩ Undo
        </button>

        <button className="btn" onClick={handleRestart}>
          ↺ Start over
        </button>
      </div>

      {won && (
        <div className="overlay">
          <Confetti />
          <div className="card">
            <div className="big-emoji">🗼🎉</div>
            <h1>Tower moved!</h1>
            <p>
              {moves === best
                ? 'In the fewest possible moves!'
                : `You moved all ${n} disks in ${moves} moves! (The fewest possible is ${best}.)`}
            </p>
            <div className="row justify-center gap-10" style={{ flexWrap: 'wrap' }}>
              {level < 4 && (
                <button className="btn primary" data-autofocus onClick={onNext}>
                  Add a disk ({disksFor(level + 1)} Disks) ▶
                </button>
              )}
              <button
                className="btn"
                data-autofocus={level >= 4 ? true : undefined}
                onClick={handleRestart}
              >
                ↺ Practice {n} Disks Again
              </button>
              <button className="btn" onClick={onExit}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </GameShell>
  );
}

/** Tower puzzle (Tower of Hanoi): 3 disks growing to 7 with unlimited per-move guided hints, step assist, and undo. */
export default function Hanoi({ profile, theme, onExit }: MiniAppProps) {
  const [level, setLevel] = useStoredLevel(`rlw.hanoi.${profile.id}`);
  const [round, setRound] = useState(0);
  const n = disksFor(level);
  return (
    <Game
      key={`${level}-${round}`}
      n={n}
      level={level}
      theme={theme}
      childName={profile.name}
      onWin={(stars) => awardStars(profile.id, stars)}
      onNext={() => {
        stopSpeaking();
        if (level < 4) setLevel(level + 1);
        else setRound(round + 1);
      }}
      onSelectLevel={(lvl) => {
        stopSpeaking();
        setLevel(lvl);
        setRound((r) => r + 1);
      }}
      onExit={onExit}
    />
  );
}
