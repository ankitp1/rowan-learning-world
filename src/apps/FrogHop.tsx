import { useCallback, useEffect, useState } from 'react';
import { getGameLevel, setGameLevel } from '../core/db';
import { awardStars } from '../core/engine';
import { isLegacyDevice } from '../core/legacyDevice';
import { sfx, speak, stopSpeaking } from '../core/speech';
import type { MiniAppProps } from '../core/types';
import { Confetti } from '../ui/Art';
import {
  FROG_TIERS,
  generateFrogProblem,
  type FrogProblem,
  type FrogTier,
} from './mathTricksLogic';

export default function FrogHop({ profile, onExit, onComplete }: MiniAppProps) {
  const tierStoreKey = `rlw.frogHop.tier.${profile.id}`;
  const [tierIdx, setTierIdx] = useState(() => {
    const saved = getGameLevel(tierStoreKey);
    return Math.max(0, Math.min(FROG_TIERS.length - 1, saved));
  });
  const tier: FrogTier = FROG_TIERS[tierIdx].key;
  const tierCfg = FROG_TIERS[tierIdx];

  const [problem, setProblem] = useState<FrogProblem>(() => generateFrogProblem(tier));
  const [frogPos, setFrogPos] = useState<number>(problem.startPad);
  const [hops, setHops] = useState<{ from: number; to: number; delta: number }[]>([]);
  const [streak, setStreak] = useState(0);
  const [won, setWon] = useState(false);
  const [message, setMessage] = useState(problem.trickTip);

  useEffect(() => {
    setGameLevel(tierStoreKey, tierIdx);
  }, [tierIdx, tierStoreKey]);

  const loadNewProblem = useCallback((nextTier: FrogTier) => {
    const p = generateFrogProblem(nextTier);
    setProblem(p);
    setFrogPos(p.startPad);
    setHops([]);
    setWon(false);
    setMessage(p.trickTip);
    void speak(`What is ${p.a} ${p.op === '+' ? 'plus' : 'minus'} ${p.b}? ${p.trickTip}`);
  }, []);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const selectTier = (idx: number) => {
    sfx.tap();
    setTierIdx(idx);
    loadNewProblem(FROG_TIERS[idx].key);
  };

  const doHop = (delta: number) => {
    if (won) return;
    const nextPos = frogPos + delta;
    if (nextPos < 0 || nextPos > 60) {
      sfx.soft();
      return;
    }
    const nextHops = [...hops, { from: frogPos, to: nextPos, delta }];
    setFrogPos(nextPos);
    setHops(nextHops);
    sfx.tap();

    if (nextPos === problem.answer) {
      setWon(true);
      setStreak((s) => s + 1);
      sfx.chest();
      awardStars(profile.id, 2);
      onComplete?.({ correct: 1, total: 1 });
      const winMsg = `Splash-tastic! ${problem.a} ${problem.op} ${problem.b} = ${problem.answer}!`;
      setMessage(winMsg);
      void speak(`${nextPos}! ${winMsg}`);
    } else if (
      (problem.op === '+' && nextPos > problem.answer) ||
      (problem.op === '-' && nextPos < problem.answer)
    ) {
      sfx.soft();
      const overMsg = `Oops, we hopped past ${problem.answer}! Tap Undo Hop to bounce back!`;
      setMessage(overMsg);
      void speak(`Oops! Hopped a little too far — tap Undo!`);
    } else {
      const remaining = Math.abs(problem.answer - nextPos);
      setMessage(`Landed on ${nextPos}! ${remaining} more to go!`);
      void speak(`${nextPos}!`);
    }
  };

  const undoHop = () => {
    if (won || hops.length === 0) return;
    const prev = hops[hops.length - 1];
    setHops(hops.slice(0, -1));
    setFrogPos(prev.from);
    sfx.soft();
    setMessage(`Back on ${prev.from}. Try your next hop!`);
  };

  // Build visible lily pads for the SVG number line
  const pads: number[] = [];
  if (tier === 'ten-jumps') {
    const visited = new Set<number>([problem.startPad, problem.answer]);
    for (let i = 1; i <= problem.tenJumps; i++) visited.add(problem.startPad + i * 10);
    const afterTens = problem.startPad + problem.tenJumps * 10;
    for (let i = 1; i <= problem.oneJumps; i++) visited.add(afterTens + i);
    for (const h of hops) visited.add(h.to);
    pads.push(...Array.from(visited).sort((x, y) => x - y));
  } else {
    for (let v = problem.minPad; v <= problem.maxPad; v++) pads.push(v);
  }

  const svgW = 680;
  const svgH = 190;
  const padX = (val: number) => {
    const idx = pads.indexOf(val);
    const count = Math.max(2, pads.length);
    const margin = 48;
    const span = svgW - margin * 2;
    return margin + ((idx >= 0 ? idx : 0) / (count - 1)) * span;
  };

  const legacy = isLegacyDevice();

  return (
    <div className="screen" style={{ paddingBottom: '16px' }}>
      {won && !legacy && <Confetti />}
      <header className="topbar">
        <button
          className="back"
          onClick={() => {
            stopSpeaking();
            onExit();
          }}
          aria-label="Back"
        >
          ⬅
        </button>
        <h2>🐸 Number Line Frog Hop</h2>
        <span className="pill" style={{ background: '#4ade80', color: '#0f172a', fontWeight: 800 }}>
          ⭐ Streak: {streak}
        </span>
      </header>

      {/* Tier Selector */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', margin: '4px auto 8px' }}>
        {FROG_TIERS.map((t, idx) => {
          const active = idx === tierIdx;
          return (
            <button
              key={t.key}
              type="button"
              className="btn"
              onClick={() => selectTier(idx)}
              style={{
                margin: '3px 5px',
                padding: '7px 14px',
                fontSize: '0.92rem',
                fontWeight: 700,
                borderRadius: '999px',
                background: active ? t.color : 'rgba(15, 23, 42, 0.78)',
                color: active ? '#0f172a' : '#f8fafc',
                border: active ? '2px solid #ffffff' : `2px solid ${t.color}`,
              }}
            >
              {t.badge} {t.label}
            </button>
          );
        })}
      </div>

      {/* Main Card */}
      <div
        className="card"
        style={{
          maxWidth: '780px',
          width: '100%',
          padding: '18px 16px',
          background: 'rgba(15, 23, 42, 0.88)',
          color: '#f8fafc',
          border: `3px solid ${tierCfg.color}`,
        }}
      >
        {/* Big Equation */}
        <div style={{ fontSize: '2.2rem', fontWeight: 800, color: '#fde047', textAlign: 'center' }}>
          {problem.a} {problem.op} {problem.b} ={' '}
          <span style={{ color: won ? '#4ade80' : '#ffffff' }}>{won ? problem.answer : '?'}</span>
        </div>

        <p style={{ margin: '4px 0 8px', fontSize: '1rem', color: '#e2e8f0', fontWeight: 600 }}>
          {message}
        </p>

        {/* Interactive Pond & Lily-Pad Number Line SVG */}
        <div style={{ width: '100%', overflowX: 'auto' }}>
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            style={{ width: '100%', maxWidth: '680px', height: 'auto', display: 'block', margin: '0 auto', borderRadius: '16px', background: '#0c4a6e' }}
            role="img"
            aria-label={`Frog number line starting at ${problem.startPad}`}
          >
            {/* Pond water ripples */}
            <line x1="20" y1="138" x2={svgW - 20} y2="138" stroke="#38bdf8" strokeWidth="4" strokeDasharray="10 8" strokeOpacity="0.45" />

            {/* Hop Arcs */}
            {hops.map((h, i) => {
              const x1 = padX(h.from);
              const x2 = padX(h.to);
              const midX = (x1 + x2) / 2;
              const arcY = Math.abs(h.delta) >= 10 ? 22 : 48;
              return (
                <g key={i}>
                  <path
                    d={`M ${x1} 118 Q ${midX} ${arcY} ${x2} 118`}
                    fill="none"
                    stroke={Math.abs(h.delta) >= 10 ? '#c084fc' : '#fde047'}
                    strokeWidth="5"
                    strokeDasharray="8 5"
                  />
                  <rect x={midX - 20} y={arcY - 2} width="40" height="22" rx="10" fill={Math.abs(h.delta) >= 10 ? '#9333ea' : '#ca8a04'} />
                  <text x={midX} y={arcY + 13} textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="800">
                    {h.delta > 0 ? `+${h.delta}` : `${h.delta}`}
                  </text>
                </g>
              );
            })}

            {/* Lily Pads */}
            {pads.map((val) => {
              const cx = padX(val);
              const isStart = val === problem.startPad;
              const isCurrent = val === frogPos;
              const isAns = won && val === problem.answer;
              return (
                <g key={val} transform={`translate(${cx}, 136)`}>
                  <ellipse
                    cx={0}
                    cy={0}
                    rx={26}
                    ry={18}
                    fill={isAns ? '#4ade80' : isCurrent ? '#22c55e' : isStart ? '#15803d' : '#166534'}
                    stroke={isCurrent || isAns ? '#fef08a' : '#86efac'}
                    strokeWidth={isCurrent ? 4 : 2}
                  />
                  <text x={0} y={6} textAnchor="middle" fill="#ffffff" fontSize="18" fontWeight="800">
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Friendly SVG Frog on current pad (native SVG transform for iOS 9.3.5!) */}
            <g transform={`translate(${padX(frogPos)}, 98)`}>
              <ellipse cx={0} cy={6} rx={20} ry={14} fill="#4ade80" stroke="#14532d" strokeWidth="2.5" />
              <circle cx={-9} cy={-8} r={7} fill="#86efac" stroke="#14532d" strokeWidth="2" />
              <circle cx={9} cy={-8} r={7} fill="#86efac" stroke="#14532d" strokeWidth="2" />
              <circle cx={-9} cy={-9} r={3} fill="#0f172a" />
              <circle cx={9} cy={-9} r={3} fill="#0f172a" />
              <path d="M -8 8 Q 0 15 8 8" fill="none" stroke="#14532d" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          </svg>
        </div>

        {/* Controls */}
        {won ? (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '10px' }}>
            <button
              type="button"
              className="btn primary big"
              onClick={() => loadNewProblem(tier)}
              data-autofocus=""
            >
              Next Frog Hop ➡️
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', marginTop: '10px' }}>
            {tier === 'ten-jumps' && (
              <button
                type="button"
                className="btn"
                onClick={() => doHop(10)}
                style={{
                  margin: '5px',
                  padding: '12px 22px',
                  fontSize: '1.15rem',
                  background: '#9333ea',
                  color: '#ffffff',
                  border: '3px solid #e9d5ff',
                }}
              >
                🚀 Giant +10 Hop
              </button>
            )}
            {problem.op === '+' ? (
              <button
                type="button"
                className="btn primary"
                onClick={() => doHop(1)}
                data-autofocus=""
                style={{ margin: '5px', padding: '12px 26px', fontSize: '1.15rem' }}
              >
                🐸 Hop +1
              </button>
            ) : (
              <button
                type="button"
                className="btn primary"
                onClick={() => doHop(-1)}
                data-autofocus=""
                style={{ margin: '5px', padding: '12px 26px', fontSize: '1.15rem' }}
              >
                ⬅️ Hop −1 Back
              </button>
            )}
            <button
              type="button"
              className="btn"
              onClick={undoHop}
              disabled={hops.length === 0}
              style={{ margin: '5px', padding: '12px 18px', fontSize: '1rem' }}
            >
              ↩️ Undo Hop
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
