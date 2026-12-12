import { useCallback, useEffect, useState } from 'react';
import { getGameLevel, setGameLevel } from '../core/db';
import { awardStars } from '../core/engine';
import { isLegacyDevice } from '../core/legacyDevice';
import { sfx, speak, speakSound, stopSpeaking } from '../core/speech';
import type { MiniAppProps } from '../core/types';
import { Confetti } from '../ui/Art';
import { WordPicture } from '../ui/WordPicture';
import { LADDER_TIERS, WORD_LADDERS, type LadderTier } from './readingAcceleratorsLogic';

export default function WordLadder({ profile, onExit, onComplete }: MiniAppProps) {
  const storeKey = `rlw.wordLadder.${profile.id}`;
  const [puzzleIdx, setPuzzleIdx] = useState(() => {
    const saved = getGameLevel(storeKey);
    return Math.max(0, Math.min(WORD_LADDERS.length - 1, saved));
  });
  const puzzle = WORD_LADDERS[puzzleIdx] || WORD_LADDERS[0];

  const [rungIdx, setRungIdx] = useState(1); // rung 0 is the starting word
  const [won, setWon] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setGameLevel(storeKey, puzzleIdx);
  }, [puzzleIdx, storeKey]);

  const loadPuzzle = useCallback((idx: number) => {
    const p = WORD_LADDERS[idx] || WORD_LADDERS[0];
    setPuzzleIdx(idx);
    setRungIdx(1);
    setWon(false);
    const firstTarget = p.rungs[1];
    const intro = `Start with "${p.rungs[0].word.toUpperCase()}". Change 1 letter to make: ${firstTarget.clue}!`;
    setMessage(intro);
    void speak(`Start with ${p.rungs[0].word}. Change one letter to make ${firstTarget.word}! ${firstTarget.clue}.`);
  }, []);

  useEffect(() => {
    loadPuzzle(puzzleIdx);
    return () => stopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectTier = (tier: LadderTier) => {
    const first = WORD_LADDERS.findIndex((p) => p.tier === tier);
    if (first >= 0) {
      sfx.tap();
      loadPuzzle(first);
    }
  };

  const currentTarget = puzzle.rungs[rungIdx];
  const prevRung = puzzle.rungs[rungIdx - 1];

  const pickLetter = (letter: string) => {
    if (won || !currentTarget) return;
    const expected = currentTarget.word[currentTarget.changedIdx];
    if (letter === expected) {
      sfx.good();
      if (rungIdx >= puzzle.rungs.length - 1) {
        setWon(true);
        sfx.chest();
        awardStars(profile.id, 3);
        onComplete?.({ correct: 1, total: 1 });
        setGameLevel(storeKey, (puzzleIdx + 1) % WORD_LADDERS.length);
        const winMsg = `Top of the ladder! You climbed all the way to "${currentTarget.word.toUpperCase()}"!`;
        setMessage(winMsg);
        void speak(`${currentTarget.word}! ${winMsg}`);
      } else {
        const nextIdx = rungIdx + 1;
        const nextTarget = puzzle.rungs[nextIdx];
        setRungIdx(nextIdx);
        const msg = `Yes! "${currentTarget.word.toUpperCase()}"! Next rung: ${nextTarget.clue}!`;
        setMessage(msg);
        void speak(`Yes, ${currentTarget.word}! Now change one letter to make ${nextTarget.word}. ${nextTarget.clue}.`);
      }
    } else {
      sfx.soft();
      void speakSound(letter);
      setMessage(`"${letter.toUpperCase()}" makes a different sound — listen for "${currentTarget.word}"!`);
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
        <h2>🪜 Word Ladder — {puzzle.title}</h2>
        <span className="pill" style={{ background: '#4ade80', color: '#0f172a', fontWeight: 800 }}>
          Ladder {puzzleIdx + 1}/{WORD_LADDERS.length}
        </span>
      </header>

      {/* Tier Pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', margin: '4px auto 8px' }}>
        {LADDER_TIERS.map((t) => {
          const active = t.key === puzzle.tier;
          return (
            <button
              key={t.key}
              type="button"
              className="btn"
              onClick={() => selectTier(t.key)}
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

      {/* Main Ladder Card */}
      <div
        className="card"
        style={{
          maxWidth: '720px',
          width: '100%',
          padding: '16px',
          background: 'rgba(15, 23, 42, 0.9)',
          color: '#f8fafc',
          border: '3px solid #38bdf8',
        }}
      >
        <p style={{ margin: '0 0 10px', fontSize: '1.05rem', color: '#fde047', fontWeight: 700 }}>
          {message}
        </p>

        {/* Visual Rung Stack (completed rungs + current target rung) */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', marginBottom: '12px' }}>
          {puzzle.rungs.map((r, idx) => {
            const isCompleted = won || idx < rungIdx;
            const isCurrent = !won && idx === rungIdx;
            if (!isCompleted && !isCurrent) {
              return (
                <div
                  key={idx}
                  style={{
                    width: '100%',
                    maxWidth: '420px',
                    padding: '6px 14px',
                    margin: '3px 0',
                    borderRadius: '14px',
                    background: 'rgba(30, 41, 59, 0.45)',
                    border: '2px dashed rgba(148, 163, 184, 0.35)',
                    color: '#64748b',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                  }}
                >
                  🔒 Rung {idx + 1}
                </div>
              );
            }

            return (
              <div
                key={idx}
                style={{
                  width: '100%',
                  maxWidth: '460px',
                  padding: '8px 14px',
                  margin: '4px 0',
                  borderRadius: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: isCurrent ? 'rgba(253, 224, 71, 0.16)' : 'rgba(22, 101, 52, 0.45)',
                  border: isCurrent ? '3px solid #fde047' : '2px solid #4ade80',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span style={{ marginRight: '10px' }}>
                    <WordPicture emoji={r.emoji} size={42} label={r.word} />
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    {r.word.split('').map((ch, li) => {
                      const isBlank = isCurrent && li === r.changedIdx;
                      const letterText = isBlank ? '?' : isCurrent && prevRung ? prevRung.word[li] : ch;
                      return (
                        <button
                          key={li}
                          type="button"
                          onClick={() => {
                            if (!isBlank) void speakSound(letterText);
                          }}
                          style={{
                            width: '46px',
                            height: '46px',
                            margin: '0 3px',
                            minWidth: '46px',
                            minHeight: '46px',
                            borderRadius: '12px',
                            fontSize: '1.45rem',
                            fontWeight: 800,
                            textTransform: 'uppercase',
                            background: isBlank ? '#ca8a04' : '#ffffff',
                            color: isBlank ? '#ffffff' : '#0f172a',
                            border: isBlank ? '3px solid #fde047' : '2px solid #94a3b8',
                          }}
                        >
                          {letterText}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn"
                  onClick={() => void speak(r.word)}
                  style={{ padding: '6px 10px', minHeight: '40px', minWidth: '40px', fontSize: '1.1rem' }}
                  aria-label={`Hear word ${r.word}`}
                >
                  🔊
                </button>
              </div>
            );
          })}
        </div>

        {/* Letter Choices or Next Ladder */}
        {won ? (
          <button
            type="button"
            className="btn primary big"
            onClick={() => loadPuzzle((puzzleIdx + 1) % WORD_LADDERS.length)}
            data-autofocus=""
          >
            🪜 Next Word Ladder ➡️
          </button>
        ) : (
          currentTarget && (
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center' }}>
              {currentTarget.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className="btn primary"
                  onClick={() => pickLetter(opt)}
                  style={{
                    margin: '6px',
                    width: '74px',
                    height: '74px',
                    fontSize: '1.9rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                  }}
                >
                  {opt}
                </button>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}
