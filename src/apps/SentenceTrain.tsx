import { useCallback, useEffect, useState } from 'react';
import { getGameLevel, setGameLevel } from '../core/db';
import { awardStars } from '../core/engine';
import { isLegacyDevice } from '../core/legacyDevice';
import { sfx, speak, stopSpeaking } from '../core/speech';
import type { MiniAppProps } from '../core/types';
import { Confetti } from '../ui/Art';
import { WordPicture } from '../ui/WordPicture';
import {
  scrambleWords,
  SENTENCE_PUZZLES,
  SENTENCE_TIERS,
  type SentenceTier,
} from './readingAcceleratorsLogic';

export default function SentenceTrain({ profile, onExit, onComplete }: MiniAppProps) {
  const storeKey = `rlw.sentenceTrain.${profile.id}`;
  const [puzzleIdx, setPuzzleIdx] = useState(() => {
    const saved = getGameLevel(storeKey);
    return Math.max(0, Math.min(SENTENCE_PUZZLES.length - 1, saved));
  });
  const puzzle = SENTENCE_PUZZLES[puzzleIdx] || SENTENCE_PUZZLES[0];

  const [pool, setPool] = useState<string[]>(() => scrambleWords(puzzle.words, puzzleIdx + 1));
  const [built, setBuilt] = useState<string[]>([]);
  const [won, setWon] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setGameLevel(storeKey, puzzleIdx);
  }, [puzzleIdx, storeKey]);

  const loadPuzzle = useCallback((idx: number) => {
    const p = SENTENCE_PUZZLES[idx] || SENTENCE_PUZZLES[0];
    setPuzzleIdx(idx);
    setPool(scrambleWords(p.words, idx + 3));
    setBuilt([]);
    setWon(false);
    const intro = `Build the sentence: "${p.sceneHint}" — Tap a word car to hear it and hitch it to the train!`;
    setMessage(intro);
    void speak(`Build the sentence! ${p.words.join(' ')}`);
  }, []);

  useEffect(() => {
    loadPuzzle(puzzleIdx);
    return () => stopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectTier = (tier: SentenceTier) => {
    const first = SENTENCE_PUZZLES.findIndex((p) => p.tier === tier);
    if (first >= 0) {
      sfx.tap();
      loadPuzzle(first);
    }
  };

  const tapPoolWord = (word: string, poolIndex: number) => {
    if (won) return;
    const expected = puzzle.words[built.length];
    void speak(word.replace('.', ''));
    if (word === expected) {
      sfx.good();
      const nextBuilt = [...built, word];
      const nextPool = pool.filter((_, i) => i !== poolIndex);
      setBuilt(nextBuilt);
      setPool(nextPool);
      if (nextBuilt.length === puzzle.words.length) {
        setWon(true);
        sfx.chest();
        awardStars(profile.id, 3);
        onComplete?.({ correct: 1, total: 1 });
        setGameLevel(storeKey, (puzzleIdx + 1) % SENTENCE_PUZZLES.length);
        const full = puzzle.words.join(' ');
        setMessage(`🚂 All aboard! You read: "${full}"`);
        setTimeout(() => void speak(full), 300);
      } else {
        setMessage(`Great! "${word}" is hitched! What word comes next?`);
      }
    } else {
      sfx.soft();
      const hint =
        built.length === 0
          ? `Look for the word that starts with a BIG capital letter!`
          : `Listen to the whole sentence again — tap 🔊 Hear Sentence!`;
      setMessage(`Not "${word}" yet! ${hint}`);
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
        <h2>🚂 Sentence Train</h2>
        <span className="pill" style={{ background: '#38bdf8', color: '#0f172a', fontWeight: 800 }}>
          Train {puzzleIdx + 1}/{SENTENCE_PUZZLES.length}
        </span>
      </header>

      {/* Tier Pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', margin: '4px auto 8px' }}>
        {SENTENCE_TIERS.map((t) => {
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

      {/* Main Train Card */}
      <div
        className="card"
        style={{
          maxWidth: '760px',
          width: '100%',
          padding: '18px 16px',
          background: 'rgba(15, 23, 42, 0.92)',
          color: '#f8fafc',
          border: '3px solid #38bdf8',
        }}
      >
        {/* Picture Scene + Hear Button */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '10px' }}>
          <WordPicture emoji={puzzle.emoji} size={68} label={puzzle.sceneHint} />
          <div style={{ margin: '0 14px', textAlign: 'left' }}>
            <div style={{ fontSize: '1.08rem', fontWeight: 700, color: '#fde047' }}>{puzzle.sceneHint}</div>
            <button
              type="button"
              className="btn"
              onClick={() => void speak(puzzle.words.join(' '))}
              style={{ marginTop: '6px', padding: '6px 14px', fontSize: '0.92rem', minHeight: '38px' }}
            >
              🔊 Hear Sentence
            </button>
          </div>
        </div>

        {/* Train Track & Hitched Word Cars */}
        <div
          style={{
            width: '100%',
            padding: '14px 10px',
            borderRadius: '18px',
            background: 'rgba(30, 41, 59, 0.85)',
            borderBottom: '5px dashed #94a3b8',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: '12px',
          }}
        >
          <span style={{ fontSize: '2.2rem', margin: '4px 8px' }} aria-hidden>
            🚂
          </span>
          {puzzle.words.map((_, slotIdx) => {
            const word = built[slotIdx];
            return (
              <div
                key={slotIdx}
                style={{
                  minWidth: '82px',
                  height: '56px',
                  margin: '4px 5px',
                  padding: '0 14px',
                  borderRadius: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.35rem',
                  fontWeight: 800,
                  background: word ? (won ? '#16a34a' : '#2563eb') : 'rgba(15, 23, 42, 0.7)',
                  color: word ? '#ffffff' : '#64748b',
                  border: word ? '3px solid #fde047' : '2px dashed #64748b',
                }}
              >
                {word || `${slotIdx + 1}`}
              </div>
            );
          })}
        </div>

        <p style={{ margin: '0 0 10px', fontSize: '0.98rem', color: '#e2e8f0', fontWeight: 600 }}>
          {message}
        </p>

        {/* Word Car Pool or Next Train */}
        {won ? (
          <button
            type="button"
            className="btn primary big"
            onClick={() => loadPuzzle((puzzleIdx + 1) % SENTENCE_PUZZLES.length)}
            data-autofocus=""
          >
            🚂 Next Sentence Train ➡️
          </button>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center' }}>
            {pool.map((w, idx) => (
              <button
                key={`${w}-${idx}`}
                type="button"
                className="btn primary"
                onClick={() => tapPoolWord(w, idx)}
                style={{
                  margin: '6px',
                  minWidth: '96px',
                  padding: '12px 20px',
                  fontSize: '1.35rem',
                  fontWeight: 800,
                }}
              >
                {w}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
