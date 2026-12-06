import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { setGameLevel } from '../core/db';
import { awardStars } from '../core/engine';
import { focusFirst } from '../core/nav';
import { sfx, speak, stopSpeaking } from '../core/speech';
import { isMobileMode, isTVMode } from '../core/tv';
import type { MiniAppProps } from '../core/types';
import { Confetti } from '../ui/Art';
import { useStoredLevel } from '../ui/GameShell';
import { Bubble } from '../ui/QuestionCard';
import {
  generateMaze,
  MAZE_DIFFICULTIES,
  shortestPath,
  slide,
  specForTier,
  type Dir,
  type MazeDifficulty,
} from './mazeGen';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function computeMazePixels(): number {
  if (typeof window === 'undefined') return 440;
  if (isTVMode() || (typeof document !== 'undefined' && document.documentElement.classList.contains('tv-mode'))) {
    return 600;
  }
  const w = window.innerWidth || 1024;
  const h = window.innerHeight || 768;
  if (isMobileMode()) {
    if (w >= h) {
      return Math.max(240, Math.min(360, h - 110, w - 300));
    }
    return Math.max(260, Math.min(400, w - 34));
  }
  const maxByW = Math.floor(w * 0.56);
  const maxByH = Math.max(300, h - 190);
  return Math.max(300, Math.min(540, maxByW, maxByH));
}

/**
 * Number Maze: 4 progressive difficulty tiers (Junior 8x8 up to Advanced 24x24).
 * Collect 1, 2, 3... in order, then reach the exit.
 * One press glides along the corridor until a junction, so large mazes stay fun on TV remote & old iPad!
 */
export default function Maze({ profile, theme, onExit, onComplete }: MiniAppProps) {
  const storeKey = `rlw.maze.${profile.id}`;
  const [level, setLevel] = useStoredLevel(storeKey);
  const [difficulty, setDifficulty] = useState<MazeDifficulty>('Junior');
  const [tierWins, setTierWins] = useState<Record<MazeDifficulty, number>>({
    Junior: 0,
    Beginner: 0,
    Intermediate: 0,
    Advanced: 0,
  });
  const [shuffle, setShuffle] = useState(0);
  const [mazePx, setMazePx] = useState<number>(() => computeMazePixels());
  const { size, numbers: k } = specForTier(difficulty, tierWins[difficulty]);
  const maze = useMemo(() => generateMaze(size, size, k), [size, k, level, shuffle, difficulty]);

  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [trail, setTrail] = useState<{ x: number; y: number }[]>([{ x: 0, y: 0 }]);
  const [hintTrail, setHintTrail] = useState<{ x: number; y: number }[]>([]);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [next, setNext] = useState(1);
  const [won, setWon] = useState(false);
  const [bubble, setBubble] = useState('');
  const busy = useRef(false);
  const alive = useRef(true);
  const live = useRef({ pos, next, won, maze });
  live.current = { pos, next, won, maze };
  const swipe = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    alive.current = true;
    const onResize = () => setMazePx(computeMazePixels());
    window.addEventListener('resize', onResize);
    return () => {
      alive.current = false;
      window.removeEventListener('resize', onResize);
    };
  }, []);

  useEffect(() => {
    busy.current = false;
    setPos({ x: 0, y: 0 });
    setTrail([{ x: 0, y: 0 }]);
    setHintTrail([]);
    setHintsUsed(0);
    setNext(1);
    setWon(false);
    setBubble(
      `Find the numbers 1 to ${maze.numbers.length} in order, then reach the ${theme.container.name}!`
    );
  }, [maze, theme.container.name]);

  const say = useCallback((t: string) => {
    setBubble(t);
    void speak(t);
  }, []);

  const arrive = useCallback(
    (cell: { x: number; y: number }, want: number) => {
      const m = live.current.maze;
      const num = m.numbers.find((n) => n.x === cell.x && n.y === cell.y);
      if (num && num.n === want) {
        sfx.star();
        setHintTrail([]);
        setNext(want + 1);
        say(
          want === m.numbers.length
            ? `${num.n}! That's all of them. Now find the ${theme.container.name}!`
            : `${num.n}! Now find ${num.n + 1}.`
        );
        return;
      }
      if (cell.x === m.w - 1 && cell.y === m.h - 1) {
        if (want > m.numbers.length) {
          setWon(true);
          setHintTrail([]);
          sfx.chest();
          awardStars(profile.id, 3);
          const lvl = level + 1;
          setGameLevel(storeKey, lvl);
          setTierWins((prev) => ({ ...prev, [difficulty]: prev[difficulty] + 1 }));
          const raw = theme.praise[Math.floor(Math.random() * theme.praise.length)] || 'Great job!';
          say(raw.replaceAll('{name}', profile.name || 'Rowan'));
        } else {
          say(`Collect all the numbers first. Next is ${want}.`);
        }
      }
    },
    [difficulty, level, profile.id, profile.name, say, storeKey, theme.container.name, theme.praise]
  );

  const move = useCallback(
    async (d: Dir) => {
      const s = live.current;
      if (busy.current || s.won) return;
      const path = slide(s.maze, s.pos.x, s.pos.y, d, s.next);
      if (!path.length) {
        sfx.soft();
        return;
      }
      busy.current = true;
      setHintTrail([]);
      for (const cell of path) {
        if (!alive.current) return;
        setPos(cell);
        setTrail((t) => [...t, cell]);
        await sleep(40);
      }
      busy.current = false;
      arrive(path[path.length - 1], live.current.next);
    },
    [arrive]
  );

  const handleHint = () => {
    if (won) return;
    const s = live.current;
    const targetObj = s.maze.numbers.find((n) => n.n === s.next);
    const tx = targetObj ? targetObj.x : s.maze.w - 1;
    const ty = targetObj ? targetObj.y : s.maze.h - 1;
    const path = shortestPath(s.maze, s.pos.x, s.pos.y, tx, ty);
    if (path.length > 1) {
      sfx.tap();
      setHintTrail(path);
      setHintsUsed((h) => h + 1);
      const nextStep = path[1];
      const dirWord =
        nextStep.x > s.pos.x
          ? 'Right ▶'
          : nextStep.x < s.pos.x
          ? 'Left ◀'
          : nextStep.y > s.pos.y
          ? 'Down ▼'
          : 'Up ▲';
      say(
        targetObj
          ? `Follow the glowing gold path ${dirWord} to find ${targetObj.n}!`
          : `Follow the glowing gold path ${dirWord} to the ${theme.container.name}!`
      );
    }
  };

  useEffect(() => {
    if (won) {
      document.body.removeAttribute('data-nav-lock');
      const id = setTimeout(focusFirst, 60);
      return () => clearTimeout(id);
    }
    document.body.setAttribute('data-nav-lock', '1');
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, Dir> = {
        ArrowUp: 'N',
        ArrowRight: 'E',
        ArrowDown: 'S',
        ArrowLeft: 'W',
        w: 'N',
        d: 'E',
        s: 'S',
        a: 'W',
      };
      const d = map[e.key];
      if (d) {
        e.preventDefault();
        void move(d);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.removeAttribute('data-nav-lock');
      window.removeEventListener('keydown', onKey);
      stopSpeaking();
    };
  }, [move, won]);

  const onPointerDown = (e: React.PointerEvent) => {
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    void move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : dy > 0 ? 'S' : 'N');
  };
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (t) swipe.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const s = swipe.current;
    swipe.current = null;
    const t = e.changedTouches[0];
    if (!s || !t) return;
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    void move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : dy > 0 ? 'S' : 'N');
  };

  const walls = useMemo(() => {
    let d = '';
    for (let y = 0; y < maze.h; y++) {
      for (let x = 0; x < maze.w; x++) {
        const c = maze.cells[y][x];
        if (c.N) d += `M${x} ${y}h1`;
        if (c.W) d += `M${x} ${y}v1`;
        if (x === maze.w - 1 && c.E) d += `M${x + 1} ${y}v1`;
        if (y === maze.h - 1 && c.S) d += `M${x} ${y + 1}h1`;
      }
    }
    return d;
  }, [maze]);

  const got = (n: number) => n < next;
  const unlocked = next > maze.numbers.length;

  const tierOrder: MazeDifficulty[] = ['Junior', 'Beginner', 'Intermediate', 'Advanced'];
  const curTierIdx = tierOrder.indexOf(difficulty);
  const canStepUp = curTierIdx < tierOrder.length - 1 && hintsUsed === 0;
  const nextTier = tierOrder[Math.min(curTierIdx + 1, tierOrder.length - 1)];

  return (
    <div className="screen maze" style={{ maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
      <header className="topbar" style={{ width: '100%', marginBottom: '4px' }}>
        <button className="back" onClick={onExit} aria-label="Back">
          ⬅
        </button>
        <div style={{ flex: 1, textAlign: 'left' }}>
          <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 800, color: '#fff' }}>
            🌀 Number Maze
          </h2>
          <span style={{ fontSize: '13px', color: '#fef08a' }}>
            {difficulty} · {size}×{size} · Maze #{level + 1}
          </span>
        </div>
        <div className="row align-center gap-8">
          <button
            type="button"
            className="chip-btn"
            onClick={handleHint}
            style={{ background: '#fef08a', color: '#713f12', padding: '6px 14px', fontSize: '14px' }}
          >
            💡 Hint
          </button>
          <button
            type="button"
            className="chip-btn"
            onClick={() => {
              sfx.tap();
              setShuffle((s) => s + 1);
            }}
            style={{ padding: '6px 14px', fontSize: '14px' }}
          >
            🔀 New
          </button>
        </div>
      </header>

      {/* 1-Tap Difficulty Tier Selector */}
      <div
        className="row justify-center align-center gap-8"
        style={{ flexWrap: 'wrap', margin: '0 auto 8px', width: '100%' }}
        role="group"
        aria-label="Maze Difficulty"
      >
        {MAZE_DIFFICULTIES.map((tier) => {
          const isActive = difficulty === tier.key;
          return (
            <button
              key={tier.key}
              type="button"
              className="chip-btn"
              aria-pressed={isActive}
              aria-label={`Difficulty ${tier.label}`}
              onClick={() => {
                sfx.tap();
                setDifficulty(tier.key);
                setShuffle((s) => s + 1);
              }}
              style={{
                padding: '5px 14px',
                fontSize: '13px',
                fontWeight: 800,
                borderRadius: '20px',
                minHeight: '34px',
                background: isActive ? tier.color : 'rgba(15, 23, 42, 0.58)',
                color: isActive ? '#0f172a' : '#f8fafc',
                border: isActive ? '2px solid #ffffff' : `2px solid ${tier.color}`,
              }}
            >
              {tier.badge} {tier.label} ({tier.baseSize}×{tier.baseSize})
            </button>
          );
        })}
      </div>

      {/* Main 2-Column TV & iPad Layout */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '20px',
          width: '100%',
        }}
      >
        {/* Left: Huge Crisp SVG Maze Board (explicit px width/height for TV & iOS 9.3.5!) */}
        <svg
          className="maze-svg"
          width={mazePx}
          height={mazePx}
          style={{ width: `${mazePx}px`, height: `${mazePx}px`, flexShrink: 0 }}
          viewBox={`-0.25 -0.25 ${size + 0.5} ${size + 0.5}`}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          role="application"
          aria-label="maze, use the arrow keys or tap arrows"
        >
          <rect x="-0.2" y="-0.2" width={size + 0.4} height={size + 0.4} rx="0.5" className="maze-frame" />
          <rect x="0" y="0" width={size} height={size} className="maze-floor" />
          {/* Visited trail */}
          <polyline
            className="maze-trail"
            points={trail.map((c) => `${c.x + 0.5},${c.y + 0.5}`).join(' ')}
          />
          {/* Glowing Golden BFS Hint Trail */}
          {hintTrail.length > 1 && (
            <polyline
              points={hintTrail.map((c) => `${c.x + 0.5},${c.y + 0.5}`).join(' ')}
              fill="none"
              stroke="#f59e0b"
              strokeWidth="0.22"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="0.28 0.24"
            />
          )}
          <circle cx="0.5" cy="0.5" r="0.3" className="maze-start" />
          {unlocked && <circle cx={size - 0.5} cy={size - 0.5} r="0.55" className="maze-exit-glow" />}
          <text
            x={size - 0.5}
            y={size - 0.46}
            className="maze-exit"
            style={{ opacity: unlocked ? 1 : 0.55 }}
          >
            {theme.container.emoji}
          </text>
          <path d={walls} className="maze-walls" />
          {maze.numbers
            .filter((n) => !got(n.n))
            .map((n) => (
              <g key={n.n} className={n.n === next ? 'maze-num next' : 'maze-num'}>
                <circle cx={n.x + 0.5} cy={n.y + 0.5} r="0.38" />
                <text x={n.x + 0.5} y={n.y + 0.54}>
                  {n.n}
                </text>
              </g>
            ))}
          {/* Native SVG transform attribute works on iOS 9.3.5 Safari AND modern browsers! */}
          <g className="maze-player" transform={`translate(${pos.x}, ${pos.y})`}>
            <text x="0.5" y="0.56">
              {profile.avatar}
            </text>
          </g>
        </svg>

        {/* Right: Companion, Number Progress, and Touch D-Pad */}
        <div
          style={{
            flex: '1 1 280px',
            maxWidth: '380px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '14px',
          }}
        >
          <Bubble theme={theme} text={bubble} />

          <div className="maze-chips-row" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center' }}>
            {maze.numbers.map((n) => (
              <span
                key={n.n}
                className={`chip${got(n.n) ? ' got' : ''}${n.n === next ? ' next' : ''}`}
                style={{ margin: '3px' }}
              >
                {n.n}
              </span>
            ))}
          </div>

          {/* Large Touch-Friendly D-Pad (Pure Flexbox rows for 100% iOS 9.3.5 compatibility) */}
          <div aria-label="move buttons" style={{ textAlign: 'center' }}>
            <div style={{ marginBottom: '6px' }}>
              <button
                type="button"
                className="btn"
                onClick={() => void move('N')}
                aria-label="up"
                style={{ width: '76px', height: '66px', fontSize: '28px', padding: 0 }}
              >
                ▲
              </button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <button
                type="button"
                className="btn"
                onClick={() => void move('W')}
                aria-label="left"
                style={{ width: '76px', height: '66px', fontSize: '28px', padding: 0, margin: '0 6px' }}
              >
                ◀
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => void move('S')}
                aria-label="down"
                style={{ width: '76px', height: '66px', fontSize: '28px', padding: 0, margin: '0 6px' }}
              >
                ▼
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => void move('E')}
                aria-label="right"
                style={{ width: '76px', height: '66px', fontSize: '28px', padding: 0, margin: '0 6px' }}
              >
                ▶
              </button>
            </div>
          </div>

          <p className="small" style={{ margin: 0, opacity: 0.9 }}>
            {isTVMode()
              ? 'Use the TV remote arrows to glide down each hallway!'
              : 'Swipe on the maze or tap the arrows to glide!'}
          </p>
        </div>
      </div>

      {won && (
        <div className="overlay" style={{ zIndex: 100 }}>
          <Confetti />
          <div className="card" style={{ maxWidth: '460px', textAlign: 'center' }}>
            <div className="big-emoji">{theme.container.emoji}🎉</div>
            <h1>You escaped!</h1>
            <p>
              {canStepUp
                ? `Amazing job with zero hints! Ready to try ${nextTier} difficulty?`
                : `Awesome maze solving! You earned +3 Stars!`}
            </p>
            <div className="row" style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
              {canStepUp && (
                <button
                  className="btn primary big"
                  data-autofocus
                  onClick={() => {
                    setDifficulty(nextTier);
                    setLevel(level + 1);
                  }}
                >
                  Level Up: {nextTier} ▶
                </button>
              )}
              <button
                className={canStepUp ? 'btn' : 'btn primary big'}
                data-autofocus={!canStepUp ? '' : undefined}
                onClick={() => setLevel(level + 1)}
              >
                Another {difficulty} Maze ▶
              </button>
              <button
                className="btn"
                onClick={() => (onComplete ? onComplete({ correct: 1, total: 1 }) : onExit())}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
