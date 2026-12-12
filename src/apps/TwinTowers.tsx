import { useCallback, useEffect, useState } from 'react';
import { getGameLevel, setGameLevel } from '../core/db';
import { awardStars } from '../core/engine';
import { isLegacyDevice } from '../core/legacyDevice';
import { sfx, speak, stopSpeaking } from '../core/speech';
import type { MiniAppProps } from '../core/types';
import { Confetti } from '../ui/Art';
import {
  generateTwinProblem,
  TWIN_TIERS,
  type TwinProblem,
  type TwinTier,
} from './mathTricksLogic';

export default function TwinTowers({ profile, onExit, onComplete }: MiniAppProps) {
  const tierStoreKey = `rlw.twinTowers.tier.${profile.id}`;
  const [tierIdx, setTierIdx] = useState(() => {
    const saved = getGameLevel(tierStoreKey);
    return Math.max(0, Math.min(TWIN_TIERS.length - 1, saved));
  });
  const tier: TwinTier = TWIN_TIERS[tierIdx].key;
  const tierCfg = TWIN_TIERS[tierIdx];

  const [problem, setProblem] = useState<TwinProblem>(() => generateTwinProblem(tier));
  const [showTrick, setShowTrick] = useState(false);
  const [won, setWon] = useState(false);
  const [streak, setStreak] = useState(0);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setGameLevel(tierStoreKey, tierIdx);
  }, [tierIdx, tierStoreKey]);

  const loadNew = useCallback((nextTier: TwinTier) => {
    const p = generateTwinProblem(nextTier);
    setProblem(p);
    setShowTrick(false);
    setWon(false);
    const intro =
      p.extra === 0
        ? `Twin Towers! What is ${p.a} + ${p.b}?`
        : `Twins + 1! Spot the matching twins (${p.baseDouble} + ${p.baseDouble}), then add the 1 golden block!`;
    setMessage(intro);
    void speak(`What is ${p.a} plus ${p.b}?`);
  }, []);

  useEffect(() => {
    loadNew(tier);
    return () => stopSpeaking();
  }, [tier, loadNew]);

  const pickAnswer = (val: number) => {
    if (won) return;
    if (val === problem.answer) {
      setWon(true);
      setShowTrick(true);
      setStreak((s) => s + 1);
      sfx.chest();
      awardStars(profile.id, 2);
      onComplete?.({ correct: 1, total: 1 });
      setMessage(`Yes! ${problem.trickText}`);
      void speak(`Awesome! ${problem.trickText}`);
    } else {
      sfx.soft();
      setShowTrick(true);
      setMessage(`Hint: ${problem.trickText.replace(`= ${problem.answer}!`, '= ?')}`);
      void speak(`Try the twins trick! ${problem.baseDouble} plus ${problem.baseDouble} is ${problem.baseDouble * 2}.`);
    }
  };

  const maxH = Math.max(problem.a, problem.b);
  const blockH = maxH > 7 ? 16 : 22;
  const svgH = maxH * (blockH + 3) + 34;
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
        <h2>🪞 Twin Towers (Doubles)</h2>
        <span className="pill" style={{ background: '#fbbf24', color: '#0f172a', fontWeight: 800 }}>
          ⭐ Streak: {streak}
        </span>
      </header>

      {/* Tier Selector */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', margin: '4px auto 8px' }}>
        {TWIN_TIERS.map((t, idx) => {
          const active = idx === tierIdx;
          return (
            <button
              key={t.key}
              type="button"
              className="btn"
              onClick={() => {
                sfx.tap();
                setTierIdx(idx);
              }}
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
          maxWidth: '720px',
          width: '100%',
          padding: '18px 16px',
          background: 'rgba(15, 23, 42, 0.9)',
          color: '#f8fafc',
          border: `3px solid ${tierCfg.color}`,
        }}
      >
        <div style={{ fontSize: '2.2rem', fontWeight: 800, color: '#fde047', textAlign: 'center' }}>
          {problem.a} + {problem.b} ={' '}
          <span style={{ color: won ? '#4ade80' : '#ffffff' }}>{won ? problem.answer : '?'}</span>
        </div>

        <p style={{ margin: '4px 0 8px', fontSize: '0.98rem', color: '#e2e8f0', fontWeight: 600 }}>
          {message}
        </p>

        {/* Visual Twin Block Towers SVG */}
        <svg
          viewBox={`0 0 320 ${svgH}`}
          width="300"
          height={Math.min(250, svgH)}
          style={{ display: 'block', margin: '0 auto', maxWidth: '100%' }}
          role="img"
          aria-label={`Tower of ${problem.a} blocks and tower of ${problem.b} blocks`}
        >
          {/* Mirror symmetry dashed line */}
          <line x1="160" y1="8" x2="160" y2={svgH - 22} stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="6 6" />

          {/* Left Tower (a blocks) */}
          {Array.from({ length: problem.a }).map((_, i) => {
            const isExtra = i >= problem.baseDouble;
            const y = svgH - 26 - (i + 1) * (blockH + 3);
            return (
              <rect
                key={`l-${i}`}
                x={62}
                y={y}
                width={74}
                height={blockH}
                rx={5}
                fill={isExtra ? '#fde047' : '#38bdf8'}
                stroke="#ffffff"
                strokeWidth="2"
              />
            );
          })}
          <text x={99} y={svgH - 6} textAnchor="middle" fill="#e2e8f0" fontSize="16" fontWeight="800">
            {problem.a}
          </text>

          {/* Right Tower (b blocks) */}
          {Array.from({ length: problem.b }).map((_, i) => {
            const isExtra = i >= problem.baseDouble;
            const y = svgH - 26 - (i + 1) * (blockH + 3);
            return (
              <rect
                key={`r-${i}`}
                x={184}
                y={y}
                width={74}
                height={blockH}
                rx={5}
                fill={isExtra ? '#fde047' : '#4ade80'}
                stroke="#ffffff"
                strokeWidth="2"
              />
            );
          })}
          <text x={221} y={svgH - 6} textAnchor="middle" fill="#e2e8f0" fontSize="16" fontWeight="800">
            {problem.b}
          </text>
        </svg>

        {showTrick && (
          <div
            style={{
              marginTop: '6px',
              padding: '8px 14px',
              borderRadius: '14px',
              background: 'rgba(253, 224, 71, 0.16)',
              border: '2px solid #fde047',
              color: '#fef08a',
              fontSize: '0.95rem',
              fontWeight: 700,
            }}
          >
            🎩 Trick: Twins {problem.baseDouble} + {problem.baseDouble} = {problem.baseDouble * 2}
            {problem.extra === 1 ? ' → + 1 golden block!' : '!'}
          </div>
        )}

        {won ? (
          <div style={{ marginTop: '12px' }}>
            <button
              type="button"
              className="btn primary big"
              onClick={() => loadNew(tier)}
              data-autofocus=""
            >
              Next Twin Towers ➡️
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', marginTop: '10px' }}>
            {problem.choices.map((c) => (
              <button
                key={c}
                type="button"
                className="btn"
                onClick={() => pickAnswer(c)}
                style={{
                  margin: '6px',
                  minWidth: '90px',
                  padding: '12px 22px',
                  fontSize: '1.45rem',
                  fontWeight: 800,
                }}
              >
                {c}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
