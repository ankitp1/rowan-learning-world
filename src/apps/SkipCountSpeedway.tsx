import { useCallback, useEffect, useState } from 'react';
import { getGameLevel, setGameLevel } from '../core/db';
import { awardStars } from '../core/engine';
import { isLegacyDevice } from '../core/legacyDevice';
import { sfx, speak, stopSpeaking } from '../core/speech';
import type { MiniAppProps } from '../core/types';
import { Confetti } from '../ui/Art';
import {
  generateSkipProblem,
  SKIP_TIERS,
  type SkipProblem,
  type SkipTier,
} from './mathTricksLogic';

export default function SkipCountSpeedway({ profile, onExit, onComplete }: MiniAppProps) {
  const tierStoreKey = `rlw.skipSpeedway.tier.${profile.id}`;
  const [tierIdx, setTierIdx] = useState(() => {
    const saved = getGameLevel(tierStoreKey);
    return Math.max(0, Math.min(SKIP_TIERS.length - 1, saved));
  });
  const tier: SkipTier = SKIP_TIERS[tierIdx].key;
  const tierCfg = SKIP_TIERS[tierIdx];

  const [problem, setProblem] = useState<SkipProblem>(() => generateSkipProblem(tier));
  const [won, setWon] = useState(false);
  const [streak, setStreak] = useState(0);
  const [message, setMessage] = useState(problem.prompt);

  useEffect(() => {
    setGameLevel(tierStoreKey, tierIdx);
  }, [tierIdx, tierStoreKey]);

  const loadNew = useCallback((nextTier: SkipTier) => {
    const p = generateSkipProblem(nextTier);
    setProblem(p);
    setWon(false);
    setMessage(p.prompt);
    void speak(p.prompt);
  }, []);

  useEffect(() => {
    loadNew(tier);
    return () => stopSpeaking();
  }, [tier, loadNew]);

  const pickAnswer = (val: number) => {
    if (won) return;
    if (val === problem.answer) {
      setWon(true);
      setStreak((s) => s + 1);
      sfx.chest();
      awardStars(profile.id, 2);
      onComplete?.({ correct: 1, total: 1 });
      const msg =
        tier === 'tens-ones'
          ? `Zoom! ${problem.tens} tens (${(problem.tens || 0) * 10}) + ${problem.ones} ones = ${problem.answer}!`
          : `Zoom! Counting by ${problem.step}s gives ${problem.answer}!`;
      setMessage(msg);
      void speak(msg);
    } else {
      sfx.soft();
      const hint =
        tier === 'tens-ones'
          ? `Count the tall 10-rods by 10s first (${(problem.tens || 0) * 10}), then add ${problem.ones} cubes!`
          : `Add +${problem.step} to the stone right before the question mark!`;
      setMessage(hint);
      void speak(hint);
    }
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
        <h2>⚡ Skip-Count Speedway</h2>
        <span className="pill" style={{ background: '#c084fc', color: '#0f172a', fontWeight: 800 }}>
          ⭐ Streak: {streak}
        </span>
      </header>

      {/* Tier Selector */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', margin: '4px auto 8px' }}>
        {SKIP_TIERS.map((t, idx) => {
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

      {/* Main Speedway Card */}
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
        <p style={{ margin: '0 0 12px', fontSize: '1.1rem', color: '#fde047', fontWeight: 700 }}>
          {message}
        </p>

        {tier === 'tens-ones' ? (
          /* Visual 10-Rods + Loose 1-Cubes */
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'flex-end', margin: '8px 0 14px' }}>
            {/* Ten Rods */}
            <div style={{ margin: '6px 14px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.88rem', color: '#38bdf8', fontWeight: 700, marginBottom: '6px' }}>
                {problem.tens} Ten-Rod{(problem.tens || 0) > 1 ? 's' : ''} ({(problem.tens || 0) * 10})
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-end' }}>
                {Array.from({ length: problem.tens || 0 }).map((_, rIdx) => (
                  <svg key={rIdx} viewBox="0 0 28 140" width="28" height="126" style={{ margin: '0 4px' }}>
                    {Array.from({ length: 10 }).map((__, seg) => (
                      <rect
                        key={seg}
                        x="3"
                        y={4 + seg * 13}
                        width="22"
                        height="11"
                        rx="2"
                        fill="#38bdf8"
                        stroke="#e0f2fe"
                        strokeWidth="1.2"
                      />
                    ))}
                  </svg>
                ))}
              </div>
            </div>

            {/* Loose One Cubes */}
            <div style={{ margin: '6px 14px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.88rem', color: '#fde047', fontWeight: 700, marginBottom: '6px' }}>
                {problem.ones} One-Cube{(problem.ones || 0) > 1 ? 's' : ''}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', maxWidth: '150px', justifyContent: 'center' }}>
                {Array.from({ length: problem.ones || 0 }).map((_, cIdx) => (
                  <div
                    key={cIdx}
                    style={{
                      width: '24px',
                      height: '24px',
                      margin: '3px',
                      borderRadius: '5px',
                      background: '#fde047',
                      border: '2px solid #ffffff',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Speedway Stepping Stones */
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', margin: '8px 0 14px' }}>
            {problem.sequence.map((val, idx) => {
              const isMissing = val === null;
              const shown = isMissing ? (won ? problem.answer : '?') : val;
              return (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', margin: '4px' }}>
                  <div
                    style={{
                      width: '72px',
                      height: '72px',
                      borderRadius: '18px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.65rem',
                      fontWeight: 800,
                      background: isMissing
                        ? won
                          ? '#16a34a'
                          : '#ca8a04'
                        : '#1e293b',
                      color: '#ffffff',
                      border: isMissing ? '3px solid #fde047' : `2px solid ${tierCfg.color}`,
                    }}
                  >
                    {shown}
                  </div>
                  {idx < problem.sequence.length - 1 && (
                    <span style={{ margin: '0 4px', fontSize: '0.9rem', fontWeight: 800, color: tierCfg.color }}>
                      +{problem.step}→
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {won ? (
          <div style={{ marginTop: '10px' }}>
            <button
              type="button"
              className="btn primary big"
              onClick={() => loadNew(tier)}
              data-autofocus=""
            >
              🏁 Next Race ➡️
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', marginTop: '8px' }}>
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
