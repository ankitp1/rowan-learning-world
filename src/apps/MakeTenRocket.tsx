import { useCallback, useEffect, useState } from 'react';
import { getGameLevel, setGameLevel } from '../core/db';
import { awardStars } from '../core/engine';
import { isLegacyDevice } from '../core/legacyDevice';
import { sfx, speak, stopSpeaking } from '../core/speech';
import type { MiniAppProps } from '../core/types';
import { Confetti } from '../ui/Art';
import {
  generateRocketProblem,
  ROCKET_TIERS,
  type RocketProblem,
  type RocketTier,
} from './mathTricksLogic';

function TenFrameSvg({
  filledA,
  filledMoved,
  label,
  accent,
}: {
  filledA: number;
  filledMoved: number;
  label: string;
  accent: string;
}) {
  return (
    <div style={{ margin: '6px 10px', textAlign: 'center' }}>
      <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#cbd5e1', marginBottom: '4px' }}>{label}</div>
      <svg viewBox="0 0 260 110" width="230" height="98" style={{ display: 'block', margin: '0 auto' }}>
        <rect x="4" y="4" width="252" height="102" rx="14" fill="#1e293b" stroke={accent} strokeWidth="3.5" />
        {Array.from({ length: 10 }).map((_, idx) => {
          const col = idx % 5;
          const row = Math.floor(idx / 5);
          const x = 14 + col * 48;
          const y = 14 + row * 44;
          const isA = idx < filledA;
          const isMoved = idx >= filledA && idx < filledA + filledMoved;
          return (
            <g key={idx}>
              <rect
                x={x}
                y={y}
                width={40}
                height={36}
                rx={8}
                fill={isA ? '#38bdf8' : isMoved ? '#fde047' : '#0f172a'}
                stroke={isA || isMoved ? '#ffffff' : '#475569'}
                strokeWidth="2"
              />
              {(isA || isMoved) && (
                <circle cx={x + 20} cy={y + 18} r={10} fill={isA ? '#e0f2fe' : '#fef9c3'} />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function MakeTenRocket({ profile, onExit, onComplete }: MiniAppProps) {
  const tierStoreKey = `rlw.makeTenRocket.tier.${profile.id}`;
  const [tierIdx, setTierIdx] = useState(() => {
    const saved = getGameLevel(tierStoreKey);
    return Math.max(0, Math.min(ROCKET_TIERS.length - 1, saved));
  });
  const tier: RocketTier = ROCKET_TIERS[tierIdx].key;
  const tierCfg = ROCKET_TIERS[tierIdx];

  const [problem, setProblem] = useState<RocketProblem>(() => generateRocketProblem(tier));
  const [bridged, setBridged] = useState(false);
  const [won, setWon] = useState(false);
  const [streak, setStreak] = useState(0);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setGameLevel(tierStoreKey, tierIdx);
  }, [tierIdx, tierStoreKey]);

  const loadNew = useCallback((nextTier: RocketTier) => {
    const p = generateRocketProblem(nextTier);
    setProblem(p);
    setBridged(nextTier === 'make10');
    setWon(false);
    const intro =
      nextTier === 'make10'
        ? `How many more fuel cells fill the 10-Rocket? (${p.a} + ? = 10)`
        : `Tap "Fill the ${p.friendlyTen}!" to slide ${p.needToFillTen} fuel cells over, then pick the total!`;
    setMessage(intro);
    void speak(
      nextTier === 'make10'
        ? `${p.a} plus what makes 10?`
        : `What is ${p.a} plus ${p.b}? Tap Fill the ${p.friendlyTen} to see the trick!`
    );
  }, []);

  useEffect(() => {
    loadNew(tier);
    return () => stopSpeaking();
  }, [tier, loadNew]);

  const triggerBridge = () => {
    if (bridged) return;
    setBridged(true);
    sfx.good();
    const msg = `Awesome! ${problem.a} + ${problem.needToFillTen} = ${problem.friendlyTen}, and ${problem.leftover} left over → ${problem.friendlyTen} + ${problem.leftover}!`;
    setMessage(msg);
    void speak(msg);
  };

  const pickAnswer = (val: number) => {
    if (won) return;
    if (val === problem.answer) {
      setWon(true);
      setBridged(true);
      setStreak((s) => s + 1);
      sfx.chest();
      awardStars(profile.id, 2);
      onComplete?.({ correct: 1, total: 1 });
      const msg =
        tier === 'make10'
          ? `Blast off! ${problem.a} + ${problem.answer} = 10!`
          : `Blast off! ${problem.a} + ${problem.b} = ${problem.friendlyTen} + ${problem.leftover} = ${problem.answer}!`;
      setMessage(msg);
      void speak(msg);
    } else {
      sfx.soft();
      setMessage(`Almost! Count the full ${problem.friendlyTen}-frame plus the leftover cells!`);
      void speak(`Try again! Look at the full ${problem.friendlyTen} plus the extra cells.`);
    }
  };

  // Visual counts for the active Ten-Frames
  const onesInA = problem.a % 10;
  const movedCount = bridged && tier !== 'make10' ? problem.needToFillTen : 0;
  const remainingB = tier === 'make10' ? 0 : bridged ? problem.leftover : problem.b;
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
        <h2>🚀 Make-a-10 Rocket</h2>
        <span className="pill" style={{ background: '#38bdf8', color: '#0f172a', fontWeight: 800 }}>
          ⭐ Streak: {streak}
        </span>
      </header>

      {/* Tier Selector */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', margin: '4px auto 8px' }}>
        {ROCKET_TIERS.map((t, idx) => {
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

      {/* Main Rocket Stage */}
      <div
        className="card"
        style={{
          maxWidth: '760px',
          width: '100%',
          padding: '18px 16px',
          background: 'rgba(15, 23, 42, 0.9)',
          color: '#f8fafc',
          border: `3px solid ${tierCfg.color}`,
        }}
      >
        <div style={{ fontSize: '2.1rem', fontWeight: 800, color: '#fde047', textAlign: 'center' }}>
          {tier === 'make10' ? (
            <>
              {problem.a} + <span style={{ color: won ? '#4ade80' : '#ffffff' }}>{won ? problem.answer : '?'}</span> = 10
            </>
          ) : (
            <>
              {problem.a} + {problem.b}{' '}
              {bridged && (
                <span style={{ color: '#38bdf8' }}>
                  = {problem.friendlyTen} + {problem.leftover}
                </span>
              )}{' '}
              = <span style={{ color: won ? '#4ade80' : '#ffffff' }}>{won ? problem.answer : '?'}</span>
            </>
          )}
        </div>

        <p style={{ margin: '4px 0 10px', fontSize: '0.98rem', color: '#e2e8f0', fontWeight: 600 }}>
          {message}
        </p>

        {/* Interactive Ten-Frames */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
          {problem.a >= 10 && (
            <TenFrameSvg filledA={10} filledMoved={0} label="Full 10 Pod (10)" accent="#4ade80" />
          )}
          <TenFrameSvg
            filledA={onesInA}
            filledMoved={tier === 'make10' && won ? problem.needToFillTen : movedCount}
            label={
              bridged && tier !== 'make10'
                ? `Full 10 Pod! (${onesInA} + ${problem.needToFillTen})`
                : `Rocket Pod (${onesInA} of 10)`
            }
            accent={bridged && tier !== 'make10' ? '#4ade80' : '#38bdf8'}
          />
          {tier !== 'make10' && (
            <TenFrameSvg
              filledA={0}
              filledMoved={remainingB}
              label={bridged ? `Leftover (${remainingB})` : `Fuel Tank (+${problem.b})`}
              accent="#fbbf24"
            />
          )}
        </div>

        {/* Step 1: Slide to Make 10 Button */}
        {tier !== 'make10' && !bridged && !won && (
          <div style={{ margin: '10px 0' }}>
            <button
              type="button"
              className="btn primary"
              onClick={triggerBridge}
              style={{ padding: '12px 24px', fontSize: '1.1rem' }}
            >
              ⚡ Slide {problem.needToFillTen} to Fill the {problem.friendlyTen}!
            </button>
          </div>
        )}

        {/* Answer Choices or Next Rocket */}
        {won ? (
          <div style={{ marginTop: '12px' }}>
            <button
              type="button"
              className="btn primary big"
              onClick={() => loadNew(tier)}
              data-autofocus=""
            >
              🚀 Launch Next Rocket ➡️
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
                  minWidth: '92px',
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
