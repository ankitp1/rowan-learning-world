import { useCallback, useEffect, useState } from 'react';
import { getGameLevel, setGameLevel } from '../core/db';
import { awardStars } from '../core/engine';
import { isLegacyDevice } from '../core/legacyDevice';
import { sfx, speak, stopSpeaking } from '../core/speech';
import type { MiniAppProps } from '../core/types';
import { Confetti } from '../ui/Art';
import { WordPicture } from '../ui/WordPicture';
import { MAGIC_E_PAIRS } from './readingAcceleratorsLogic';

export default function MagicEWand({ profile, onExit, onComplete }: MiniAppProps) {
  const storeKey = `rlw.magicE.${profile.id}`;
  const [pairIdx, setPairIdx] = useState(() => {
    const saved = getGameLevel(storeKey);
    return Math.max(0, Math.min(MAGIC_E_PAIRS.length - 1, saved));
  });
  // Alternate asking for the Magic-E word vs the Short-Vowel word so Rowan truly contrasts both!
  const [askLong, setAskLong] = useState(true);
  const [wandUsed, setWandUsed] = useState(false);
  const [won, setWon] = useState(false);
  const [streak, setStreak] = useState(0);
  const [message, setMessage] = useState('');

  const pair = MAGIC_E_PAIRS[pairIdx] || MAGIC_E_PAIRS[0];
  const targetWord = askLong ? pair.longWord : pair.shortWord;
  const targetEmoji = askLong ? pair.longEmoji : pair.shortEmoji;
  const targetClue = askLong ? pair.longClue : pair.shortClue;

  useEffect(() => {
    setGameLevel(storeKey, pairIdx);
  }, [pairIdx, storeKey]);

  const startRound = useCallback((idx: number, wantLong: boolean) => {
    const p = MAGIC_E_PAIRS[idx] || MAGIC_E_PAIRS[0];
    setPairIdx(idx);
    setAskLong(wantLong);
    setWandUsed(false);
    setWon(false);
    const clue = wantLong ? p.longClue : p.shortClue;
    const msg = `Find the matching word: ${clue}! Tap the Magic-E Wand to hear how "e" changes the vowel!`;
    setMessage(msg);
    void speak(`Find the word for ${wantLong ? p.longWord : p.shortWord}. ${clue}.`);
  }, []);

  useEffect(() => {
    startRound(pairIdx, true);
    return () => stopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const waveWand = () => {
    const next = !wandUsed;
    setWandUsed(next);
    sfx.star();
    if (next) {
      const msg = `✨ Magic E! "${pair.shortWord}" becomes "${pair.longWord}" — the "${pair.vowel.toUpperCase()}" says its name!`;
      setMessage(msg);
      void speak(`Magic E! ${pair.shortWord} becomes ${pair.longWord}!`);
    } else {
      const msg = `No Magic E: "${pair.shortWord}" has a short "${pair.vowel}" sound!`;
      setMessage(msg);
      void speak(`Without Magic E, it says ${pair.shortWord}!`);
    }
  };

  const pickWord = (word: string) => {
    if (won) return;
    if (word === targetWord) {
      setWon(true);
      setStreak((s) => s + 1);
      sfx.chest();
      awardStars(profile.id, 2);
      onComplete?.({ correct: 1, total: 1 });
      const nextIdx = (pairIdx + 1) % MAGIC_E_PAIRS.length;
      setGameLevel(storeKey, nextIdx);
      const winMsg = askLong
        ? `✨ Magic! The silent "e" made "${pair.shortWord}" turn into "${pair.longWord}"!`
        : `🎯 Spot on! "${pair.shortWord}" has no Magic E!`;
      setMessage(winMsg);
      void speak(`Yes, ${word}! ${winMsg}`);
    } else {
      sfx.soft();
      setMessage(`Listen closely! Tap the ✨ Magic-E Wand to compare "${pair.shortWord}" and "${pair.longWord}"!`);
      void speak(`Try waving the Magic E wand to hear ${pair.shortWord} and ${pair.longWord}!`);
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
        <h2>🪄 Magic-E Wand</h2>
        <span className="pill" style={{ background: '#c084fc', color: '#0f172a', fontWeight: 800 }}>
          ⭐ Streak: {streak}
        </span>
      </header>

      <div
        className="card"
        style={{
          maxWidth: '700px',
          width: '100%',
          padding: '18px 16px',
          background: 'rgba(15, 23, 42, 0.92)',
          color: '#f8fafc',
          border: '3px solid #c084fc',
        }}
      >
        {/* Target Picture Clue */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '12px 18px',
            borderRadius: '20px',
            background: 'rgba(255,255,255,0.08)',
            marginBottom: '10px',
          }}
        >
          <WordPicture emoji={targetEmoji} size={74} label={targetWord} />
          <div style={{ marginLeft: '14px', textAlign: 'left' }}>
            <div style={{ fontSize: '0.85rem', color: '#c084fc', fontWeight: 800, textTransform: 'uppercase' }}>
              Match This Picture
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#fde047' }}>{targetClue}</div>
          </div>
        </div>

        {/* Interactive Magic-E Transformation Bar */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '12px',
            borderRadius: '18px',
            background: wandUsed ? 'rgba(147, 51, 234, 0.35)' : 'rgba(30, 41, 59, 0.8)',
            border: wandUsed ? '2px solid #fde047' : '2px solid #475569',
            marginBottom: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', margin: '4px 10px' }}>
            {pair.shortWord.split('').map((ch, idx) => (
              <span
                key={idx}
                style={{
                  width: '48px',
                  height: '52px',
                  margin: '0 3px',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.7rem',
                  fontWeight: 800,
                  background: ch === pair.vowel && wandUsed ? '#fde047' : '#ffffff',
                  color: '#0f172a',
                }}
              >
                {ch}
              </span>
            ))}
            {wandUsed && (
              <span
                style={{
                  width: '48px',
                  height: '52px',
                  margin: '0 3px',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.7rem',
                  fontWeight: 800,
                  background: '#a855f7',
                  color: '#ffffff',
                  border: '3px solid #fde047',
                }}
              >
                e
              </span>
            )}
          </div>
          <button
            type="button"
            className="btn"
            onClick={waveWand}
            style={{
              margin: '4px 8px',
              padding: '10px 18px',
              fontSize: '1rem',
              background: '#9333ea',
              color: '#ffffff',
              border: '2px solid #fde047',
            }}
          >
            {wandUsed ? '🪄 Remove Magic E' : '🪄 Wave Magic-E Wand (+e)'}
          </button>
        </div>

        <p style={{ margin: '0 0 12px', fontSize: '0.98rem', color: '#e2e8f0', fontWeight: 600 }}>
          {message}
        </p>

        {/* Word Choices or Next */}
        {won ? (
          <button
            type="button"
            className="btn primary big"
            onClick={() => startRound((pairIdx + 1) % MAGIC_E_PAIRS.length, !askLong)}
            data-autofocus=""
          >
            🪄 Next Magic Word ➡️
          </button>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center' }}>
            {[pair.shortWord, pair.longWord].map((w) => (
              <button
                key={w}
                type="button"
                className="btn"
                onClick={() => pickWord(w)}
                style={{
                  margin: '8px',
                  minWidth: '150px',
                  padding: '14px 28px',
                  fontSize: '1.7rem',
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
