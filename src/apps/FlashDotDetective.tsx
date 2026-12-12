import { useCallback, useEffect, useRef, useState } from 'react';
import { getGameLevel, setGameLevel } from '../core/db';
import { awardStars } from '../core/engine';
import { isLegacyDevice } from '../core/legacyDevice';
import { sfx, speak, stopSpeaking } from '../core/speech';
import type { MiniAppProps } from '../core/types';
import { Confetti } from '../ui/Art';
import {
  FLASH_TIERS,
  generateFlashProblem,
  type FlashProblem,
  type FlashTier,
} from './mathTricksLogic';

const DICE_COORDS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[25, 25], [50, 50], [75, 75]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
  6: [[28, 22], [72, 22], [28, 50], [72, 50], [28, 78], [72, 78]],
};

function FlashPatternSvg({ tier, count }: { tier: FlashTier; count: number }) {
  if (tier === 'dice-6') {
    const pts = DICE_COORDS[count] || DICE_COORDS[5];
    return (
      <svg viewBox="0 0 100 100" width="150" height="150" style={{ display: 'block', margin: '0 auto' }}>
        <rect x="4" y="4" width="92" height="92" rx="18" fill="#ffffff" stroke="#fde047" strokeWidth="4" />
        {pts.map(([cx, cy], idx) => (
          <circle key={idx} cx={cx} cy={cy} r="10" fill="#0f172a" />
        ))}
      </svg>
    );
  }

  const frames = tier === 'double-ten' ? [10, count - 10] : [count];
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
      {frames.map((filled, fIdx) => (
        <svg key={fIdx} viewBox="0 0 260 110" width="230" height="98" style={{ margin: '6px' }}>
          <rect x="4" y="4" width="252" height="102" rx="14" fill="#1e293b" stroke="#38bdf8" strokeWidth="3.5" />
          {Array.from({ length: 10 }).map((_, idx) => {
            const col = idx % 5;
            const row = Math.floor(idx / 5);
            const x = 14 + col * 48;
            const y = 14 + row * 44;
            const on = idx < filled;
            return (
              <g key={idx}>
                <rect x={x} y={y} width={40} height={36} rx={8} fill="#0f172a" stroke="#475569" strokeWidth="2" />
                {on && <circle cx={x + 20} cy={y + 18} r={13} fill={fIdx === 0 ? '#fde047' : '#38bdf8'} stroke="#ffffff" strokeWidth="2" />}
              </g>
            );
          })}
        </svg>
      ))}
    </div>
  );
}

export default function FlashDotDetective({ profile, onExit, onComplete }: MiniAppProps) {
  const tierStoreKey = `rlw.flashDots.tier.${profile.id}`;
  const [tierIdx, setTierIdx] = useState(() => {
    const saved = getGameLevel(tierStoreKey);
    return Math.max(0, Math.min(FLASH_TIERS.length - 1, saved));
  });
  const tier: FlashTier = FLASH_TIERS[tierIdx].key;
  const tierCfg = FLASH_TIERS[tierIdx];

  const [problem, setProblem] = useState<FlashProblem>(() => generateFlashProblem(tier));
  const [visible, setVisible] = useState(true);
  const [won, setWon] = useState(false);
  const [streak, setStreak] = useState(0);
  const [message, setMessage] = useState('Look fast! How many dots did you see?');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setGameLevel(tierStoreKey, tierIdx);
  }, [tierIdx, tierStoreKey]);

  const triggerFlash = useCallback((ms: number) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setVisible(true);
    timerRef.current = setTimeout(() => {
      setVisible(false);
    }, ms);
  }, []);

  const loadNew = useCallback(
    (nextTier: FlashTier) => {
      const p = generateFlashProblem(nextTier);
      setProblem(p);
      setWon(false);
      setMessage('Look fast! How many dots did you see?');
      triggerFlash(p.flashMs);
      void speak('Look fast! How many dots?');
    },
    [triggerFlash]
  );

  useEffect(() => {
    loadNew(tier);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      stopSpeaking();
    };
  }, [tier, loadNew]);

  const pickAnswer = (val: number) => {
    if (won) return;
    if (val === problem.count) {
      if (timerRef.current) clearTimeout(timerRef.current);
      setVisible(true);
      setWon(true);
      setStreak((s) => s + 1);
      sfx.chest();
      awardStars(profile.id, 2);
      onComplete?.({ correct: 1, total: 1 });
      setMessage(`Eagle eyes! ${problem.trickTip}`);
      void speak(`Yes, ${problem.count}! ${problem.trickTip}`);
    } else {
      sfx.soft();
      triggerFlash(1600);
      setMessage('Good try! Take another quick peek!');
      void speak('Take another quick peek!');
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
        <h2>👀 Flash Dot Detective</h2>
        <span className="pill" style={{ background: '#4ade80', color: '#0f172a', fontWeight: 800 }}>
          ⭐ Streak: {streak}
        </span>
      </header>

      {/* Tier Selector */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', margin: '4px auto 8px' }}>
        {FLASH_TIERS.map((t, idx) => {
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
        <p style={{ margin: '0 0 12px', fontSize: '1.08rem', color: '#fde047', fontWeight: 700 }}>
          {message}
        </p>

        {/* Flash Stage */}
        <div
          style={{
            minHeight: '160px',
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '18px',
            background: 'rgba(30, 41, 59, 0.7)',
            padding: '14px',
            marginBottom: '12px',
          }}
        >
          {visible ? (
            <FlashPatternSvg tier={tier} count={problem.count} />
          ) : (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2.4rem', marginBottom: '6px' }}>🕵️‍♂️</div>
              <div style={{ fontSize: '1.05rem', color: '#cbd5e1', fontWeight: 700 }}>
                How many dots did you spot?
              </div>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  sfx.tap();
                  triggerFlash(1500);
                }}
                style={{ marginTop: '10px', padding: '8px 18px', fontSize: '0.95rem' }}
              >
                👁️ Peek Again
              </button>
            </div>
          )}
        </div>

        {won ? (
          <div>
            <button
              type="button"
              className="btn primary big"
              onClick={() => loadNew(tier)}
              data-autofocus=""
            >
              👀 Next Flash ➡️
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center' }}>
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
