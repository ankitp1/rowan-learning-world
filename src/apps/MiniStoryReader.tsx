import { useEffect, useState } from 'react';
import { getGameLevel, setGameLevel } from '../core/db';
import { awardStars } from '../core/engine';
import { isLegacyDevice } from '../core/legacyDevice';
import { sfx, speak, stopSpeaking } from '../core/speech';
import type { MiniAppProps } from '../core/types';
import { Confetti } from '../ui/Art';
import { WordPicture } from '../ui/WordPicture';
import { MINI_STORIES } from './readingAcceleratorsLogic';

export default function MiniStoryReader({ profile, onExit, onComplete }: MiniAppProps) {
  const storeKey = `rlw.miniStory.${profile.id}`;
  const [storyIdx, setStoryIdx] = useState(() => {
    const saved = getGameLevel(storeKey);
    return Math.max(0, Math.min(MINI_STORIES.length - 1, saved));
  });
  const story = MINI_STORIES[storyIdx] || MINI_STORIES[0];

  const [pageIdx, setPageIdx] = useState(0); // 0..2 = pages, 3 = comprehension quiz
  const [activeWordIdx, setActiveWordIdx] = useState<number | null>(null);
  const [quizWon, setQuizWon] = useState(false);
  const [quizFeedback, setQuizFeedback] = useState('');

  useEffect(() => {
    setGameLevel(storeKey, storyIdx);
  }, [storyIdx, storeKey]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const selectStory = (idx: number) => {
    sfx.tap();
    stopSpeaking();
    setStoryIdx(idx);
    setPageIdx(0);
    setActiveWordIdx(null);
    setQuizWon(false);
    setQuizFeedback('');
  };

  const isQuiz = pageIdx >= story.pages.length;
  const page = story.pages[Math.min(pageIdx, story.pages.length - 1)];
  const words = page.text.split(' ');

  const tapWord = (w: string, idx: number) => {
    setActiveWordIdx(idx);
    sfx.tap();
    const clean = w.replace(/[^a-zA-Z’']/g, '');
    void speak(clean || w);
  };

  const answerQuiz = (correct: boolean, text: string) => {
    if (quizWon) return;
    if (correct) {
      setQuizWon(true);
      sfx.chest();
      awardStars(profile.id, 4);
      onComplete?.({ correct: 1, total: 1 });
      setGameLevel(storeKey, (storyIdx + 1) % MINI_STORIES.length);
      const msg = `Super reader! "${text}" is right! You finished "${story.title}"!`;
      setQuizFeedback(msg);
      void speak(msg);
    } else {
      sfx.soft();
      setQuizFeedback('Good try! Think back to the story or tap another choice!');
      void speak('Good try! Pick another answer.');
    }
  };

  const legacy = isLegacyDevice();

  return (
    <div className="screen" style={{ paddingBottom: '16px' }}>
      {quizWon && !legacy && <Confetti />}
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
        <h2>📖 {story.title}</h2>
        <span className="pill" style={{ background: story.color, color: '#0f172a', fontWeight: 800 }}>
          {story.levelTag}
        </span>
      </header>

      {/* Story Book Picker */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', margin: '4px auto 8px' }}>
        {MINI_STORIES.map((s, idx) => {
          const active = idx === storyIdx;
          return (
            <button
              key={s.id}
              type="button"
              className="btn"
              onClick={() => selectStory(idx)}
              style={{
                margin: '3px 4px',
                padding: '6px 12px',
                fontSize: '0.88rem',
                fontWeight: 700,
                borderRadius: '999px',
                background: active ? s.color : 'rgba(15, 23, 42, 0.78)',
                color: active ? '#0f172a' : '#f8fafc',
                border: active ? '2px solid #ffffff' : `2px solid ${s.color}`,
              }}
            >
              {s.badge} {s.title}
            </button>
          );
        })}
      </div>

      {/* Book Page Card */}
      <div
        className="card"
        style={{
          maxWidth: '740px',
          width: '100%',
          padding: '20px 18px',
          background: '#fffdf5',
          color: '#0f172a',
          border: `4px solid ${story.color}`,
        }}
      >
        {!isQuiz ? (
          <>
            <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#64748b', marginBottom: '4px' }}>
              Page {pageIdx + 1} of {story.pages.length} · Tap ANY word if you want help!
            </div>

            <div style={{ margin: '8px 0 12px' }}>
              <WordPicture emoji={page.emoji} size={90} label={story.title} />
            </div>

            {/* Tappable Word-by-Word Decodable Text */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                alignItems: 'center',
                margin: '6px 0 16px',
              }}
            >
              {words.map((w, idx) => {
                const isHi = activeWordIdx === idx;
                return (
                  <button
                    key={`${pageIdx}-${idx}`}
                    type="button"
                    onClick={() => tapWord(w, idx)}
                    style={{
                      margin: '4px 5px',
                      padding: '8px 12px',
                      minHeight: '48px',
                      minWidth: '44px',
                      borderRadius: '14px',
                      fontSize: '1.65rem',
                      fontWeight: 700,
                      background: isHi ? '#fde047' : '#f1f5f9',
                      color: '#0f172a',
                      border: isHi ? '3px solid #ca8a04' : '2px solid #cbd5e1',
                    }}
                  >
                    {w}
                  </button>
                );
              })}
            </div>

            {/* Page Controls */}
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
              <button
                type="button"
                className="btn"
                onClick={() => void speak(page.text)}
                style={{ margin: '5px', padding: '10px 18px', fontSize: '1rem' }}
              >
                🔊 Read Page to Me
              </button>
              {pageIdx > 0 && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    sfx.tap();
                    setActiveWordIdx(null);
                    setPageIdx((p) => p - 1);
                  }}
                  style={{ margin: '5px', padding: '10px 16px' }}
                >
                  ⬅️ Back
                </button>
              )}
              <button
                type="button"
                className="btn primary"
                onClick={() => {
                  sfx.good();
                  setActiveWordIdx(null);
                  setPageIdx((p) => p + 1);
                  if (pageIdx === story.pages.length - 1) {
                    void speak(story.question);
                  }
                }}
                style={{ margin: '5px', padding: '10px 22px', fontSize: '1.08rem' }}
              >
                {pageIdx < story.pages.length - 1 ? 'Next Page ➡️' : 'Story Quiz! 🌟'}
              </button>
            </div>
          </>
        ) : (
          /* End-of-Book Comprehension Check */
          <>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0369a1' }}>
              🌟 Story Check!
            </div>
            <h3 style={{ margin: '6px 0 12px', fontSize: '1.6rem', color: '#0f172a' }}>
              {story.question}
            </h3>
            {quizFeedback && (
              <p style={{ margin: '0 0 12px', fontSize: '1.05rem', fontWeight: 700, color: quizWon ? '#15803d' : '#b45309' }}>
                {quizFeedback}
              </p>
            )}
            {quizWon ? (
              <button
                type="button"
                className="btn primary big"
                onClick={() => selectStory((storyIdx + 1) % MINI_STORIES.length)}
                data-autofocus=""
              >
                📖 Read Next Story ➡️
              </button>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center' }}>
                {story.choices.map((c) => (
                  <button
                    key={c.text}
                    type="button"
                    className="btn"
                    onClick={() => answerQuiz(c.correct, c.text)}
                    style={{
                      margin: '8px',
                      padding: '12px 20px',
                      minWidth: '150px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                    }}
                  >
                    <WordPicture emoji={c.emoji} size={52} label={c.text} />
                    <span style={{ marginTop: '6px', fontSize: '1.15rem', fontWeight: 800 }}>{c.text}</span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
