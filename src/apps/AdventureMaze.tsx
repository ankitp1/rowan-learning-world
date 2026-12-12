import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getGameLevel, setGameLevel } from '../core/db';
import { awardStars } from '../core/engine';
import { isLegacyDevice } from '../core/legacyDevice';
import { sfx, speak, stopSpeaking } from '../core/speech';
import { isMobileMode, isTVMode } from '../core/tv';
import type { MiniAppProps } from '../core/types';
import { Confetti } from '../ui/Art';
import {
  ARROW_DIR,
  countGems,
  GATE_BIT,
  generateEndlessQuest,
  initialQuestState,
  KEY_BIT,
  QUEST_LEVELS,
  QUEST_WORLDS,
  solveQuest,
  stepQuest,
  worldForTier,
  type Dir,
  type QuestLevel,
  type QuestState,
  type QuestTier,
} from './adventureMazeEngine';

const STORAGE_KEY = 'rowan-maze-quest-cleared';

function loadCleared(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

function saveCleared(map: Record<string, boolean>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota issues
  }
}

function computeBoardDims(cols: number, rows: number): { width: number; height: number } {
  if (typeof window === 'undefined') return { width: 480, height: 480 };
  const isTv = isTVMode() || document.documentElement.classList.contains('tv-mode');
  const legacy = isLegacyDevice();
  const mobile = isMobileMode();
  const w = window.innerWidth || 400;
  const h = window.innerHeight || 700;

  let maxW: number;
  let maxH: number;
  if (isTv) {
    maxW = 660;
    maxH = 590;
  } else if (mobile) {
    const landscape = w >= h;
    maxW = landscape ? Math.min(w - 300, 420) : Math.min(w - 34, 420);
    maxH = landscape ? Math.max(220, h - 110) : Math.min(h - 220, 420);
  } else if (legacy) {
    maxW = Math.min(w - 310, 460);
    maxH = Math.min(h - 210, 440);
  } else {
    maxW = Math.min(w - 320, 560);
    maxH = Math.min(h - 200, 540);
  }

  const safeW = Math.max(240, maxW);
  const safeH = Math.max(220, maxH);
  const cell = Math.max(18, Math.floor(Math.min(safeW / cols, safeH / rows)));
  return { width: cell * cols, height: cell * rows };
}

const DIR_WORD: Record<Dir, string> = { N: 'up', E: 'right', S: 'down', W: 'left' };
const ARROW_ROT: Record<string, number> = { '>': 0, v: 90, '<': 180, '^': 270 };

export default function AdventureMaze({ profile, onExit }: MiniAppProps) {
  const levelStoreKey = `rlw.adventureMaze.${profile.id}`;
  const [levelIdx, setLevelIdx] = useState(() => {
    const saved = getGameLevel(levelStoreKey);
    return Math.max(0, Math.min(QUEST_LEVELS.length - 1, saved));
  });
  const [customLevel, setCustomLevel] = useState<QuestLevel | null>(null);
  const [endlessSeed, setEndlessSeed] = useState(1);
  const [cleared, setCleared] = useState<Record<string, boolean>>(() => loadCleared());

  // Persist current level index so Rowan always resumes right where he left off
  useEffect(() => {
    if (!customLevel) {
      setGameLevel(levelStoreKey, levelIdx);
    }
  }, [customLevel, levelIdx, levelStoreKey]);

  const level: QuestLevel = customLevel || QUEST_LEVELS[levelIdx] || QUEST_LEVELS[0];
  const world = worldForTier(level.tier);
  const cols = level.grid[0].length;
  const rows = level.grid.length;
  const totalGems = useMemo(() => countGems(level), [level]);

  const [state, setState] = useState<QuestState>(() => initialQuestState(level));
  const [facing, setFacing] = useState<Dir>('E');
  const [lastTrail, setLastTrail] = useState<{ x: number; y: number }[]>([]);
  const [hintPath, setHintPath] = useState<{ x: number; y: number }[]>([]);
  const [usedHint, setUsedHint] = useState(false);
  const [toast, setToast] = useState<string>(level.tip);
  const [stuckWarn, setStuckWarn] = useState(false);
  const [boardDims, setBoardDims] = useState(() => computeBoardDims(cols, rows));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const swipeRef = useRef<{ x: number; y: number } | null>(null);

  // Reset state whenever level changes
  useEffect(() => {
    setState(initialQuestState(level));
    setFacing('E');
    setLastTrail([]);
    setHintPath([]);
    setUsedHint(false);
    setStuckWarn(false);
    setToast(level.tip);
    setBoardDims(computeBoardDims(level.grid[0].length, level.grid.length));
  }, [level]);

  // Responsive board sizing (including mobile orientation changes)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onResize = () => setBoardDims(computeBoardDims(cols, rows));
    const onOrient = () => {
      onResize();
      if (timer) clearTimeout(timer);
      timer = setTimeout(onResize, 160);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onOrient);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrient);
      if (timer) clearTimeout(timer);
    };
  }, [cols, rows]);

  // Lock TV spatial nav so arrow keys drive the explorer directly
  // Uses setAttribute/removeAttribute (never `delete dataset.*` for Safari 9.3.5 safety)
  useEffect(() => {
    document.body.setAttribute('data-nav-lock', '1');
    return () => {
      document.body.removeAttribute('data-nav-lock');
    };
  }, []);

  const selectLevelByIndex = useCallback((idx: number) => {
    setCustomLevel(null);
    setLevelIdx(Math.max(0, Math.min(QUEST_LEVELS.length - 1, idx)));
    sfx.tap();
  }, []);

  const selectWorld = useCallback((tier: QuestTier) => {
    const firstIdx = QUEST_LEVELS.findIndex((l) => l.tier === tier);
    if (firstIdx >= 0) {
      setCustomLevel(null);
      setLevelIdx(firstIdx);
      sfx.tap();
    }
  }, []);

  const startEndless = useCallback(
    (tier: QuestTier) => {
      const nextSeed = endlessSeed + 1;
      setEndlessSeed(nextSeed);
      const q = generateEndlessQuest(tier, Date.now() + nextSeed * 7919);
      setCustomLevel(q);
      sfx.tap();
    },
    [endlessSeed]
  );

  const resetLevel = useCallback(() => {
    setState(initialQuestState(level));
    setFacing('E');
    setLastTrail([]);
    setHintPath([]);
    setStuckWarn(false);
    setToast(level.tip);
    sfx.tap();
  }, [level]);

  const move = useCallback(
    (dir: Dir) => {
      if (state.won) return;
      setFacing(dir);
      const res = stepQuest(level, state, dir);
      if (!res.moved) {
        sfx.soft();
        if (res.message) {
          setToast(res.message);
          speak(res.message);
        }
        return;
      }

      setState(res.state);
      setLastTrail(res.trail);
      setHintPath([]);
      setStuckWarn(false);

      if (res.event === 'win') {
        sfx.chest();
        awardStars(profile.id, !usedHint ? 3 : 2);
        const nextCleared = { ...cleared, [level.id]: true };
        setCleared(nextCleared);
        saveCleared(nextCleared);
        if (!customLevel) {
          setGameLevel(levelStoreKey, Math.min(QUEST_LEVELS.length - 1, levelIdx + 1));
        }
        const gemBonus = totalGems > 0 && res.state.gems.length === totalGems ? ' With all bonus gems!' : '';
        const msg = `Awesome job! You beat ${level.title}!${gemBonus}`;
        setToast(msg);
        speak(msg);
      } else if (res.event === 'key') {
        sfx.good();
        if (res.message) {
          setToast(res.message);
          speak(res.message);
        }
      } else if (res.event === 'portal') {
        sfx.star();
        if (res.message) setToast(res.message);
      } else if (res.event === 'switch') {
        sfx.good();
        if (res.message) {
          setToast(res.message);
          speak(res.message);
        }
      } else if (res.event === 'gem') {
        sfx.star();
        if (res.message) setToast(res.message);
      } else {
        sfx.tap();
      }
    },
    [cleared, level, profile.id, state, totalGems, usedHint]
  );

  const showHint = useCallback(() => {
    if (state.won) return;
    const sol = solveQuest(level, state);
    if (!sol || sol.length === 0) {
      setStuckWarn(true);
      const msg = 'Oops! That one-way path trapped us. Tap Reset to try another route!';
      setToast(msg);
      speak(msg);
      sfx.soft();
      return;
    }
    setUsedHint(true);
    setStuckWarn(false);
    // Show up to the next 6 steps as a glowing golden breadcrumb path
    const pts: { x: number; y: number }[] = [{ x: state.x, y: state.y }];
    const limit = Math.min(sol.length, 6);
    for (let i = 0; i < limit; i++) {
      const tr = sol[i].trail;
      for (let j = 0; j < tr.length; j++) {
        pts.push(tr[j]);
      }
    }
    setHintPath(pts);
    const firstDir = sol[0].dir;
    const msg = `Hint: Try going ${DIR_WORD[firstDir]}! Follow the golden dots.`;
    setToast(msg);
    speak(`Try going ${DIR_WORD[firstDir]}!`);
    sfx.good();
  }, [level, state]);

  // Keyboard & TV Remote D-pad handler
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const dirMap: Record<string, Dir> = {
        ArrowUp: 'N',
        ArrowDown: 'S',
        ArrowLeft: 'W',
        ArrowRight: 'E',
        w: 'N',
        W: 'N',
        s: 'S',
        S: 'S',
        a: 'W',
        A: 'W',
        d: 'D' as Dir,
      };
      if (e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        move('E');
        return;
      }
      const dir = dirMap[e.key];
      if (dir) {
        e.preventDefault();
        move(dir);
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        showHint();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        resetLevel();
      } else if ((e.key === 'Enter' || e.key === ' ') && state.won) {
        e.preventDefault();
        if (customLevel) {
          startEndless(level.tier);
        } else if (levelIdx < QUEST_LEVELS.length - 1) {
          selectLevelByIndex(levelIdx + 1);
        } else {
          startEndless(level.tier);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [customLevel, level.tier, levelIdx, move, resetLevel, selectLevelByIndex, showHint, startEndless, state.won]);

  // Direct tap on an adjacent cell in the SVG maze
  const handleCellTap = (tx: number, ty: number) => {
    if (state.won) return;
    const dx = tx - state.x;
    const dy = ty - state.y;
    if (dx === 0 && dy === 0) return;
    if (Math.abs(dx) >= Math.abs(dy)) {
      move(dx > 0 ? 'E' : 'W');
    } else {
      move(dy > 0 ? 'S' : 'N');
    }
  };

  // World levels for the current tier
  const worldLevels = useMemo(
    () => QUEST_LEVELS.map((l, idx) => ({ level: l, idx })).filter((x) => x.level.tier === level.tier),
    [level.tier]
  );

  const hasGold = (state.keys & 1) !== 0;
  const hasRuby = (state.keys & 2) !== 0;
  const hasSapphire = (state.keys & 4) !== 0;
  const levelHasGold = level.grid.some((r) => r.indexOf('k') >= 0);
  const levelHasRuby = level.grid.some((r) => r.indexOf('r') >= 0);
  const levelHasSwitch = level.grid.some((r) => r.indexOf('w') >= 0);

  const nextLevelAction = () => {
    if (customLevel) {
      startEndless(level.tier);
    } else if (levelIdx < QUEST_LEVELS.length - 1) {
      selectLevelByIndex(levelIdx + 1);
    } else {
      startEndless(level.tier);
    }
  };

  const legacy = isLegacyDevice();
  const mobile = isMobileMode();

  return (
    <div className="screen" style={{ paddingBottom: '12px' }}>
      {state.won && !legacy && <Confetti />}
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
        <h2>🏰 Maze Quest — {level.title}</h2>
        <span className="pill" style={{ background: world.accent, color: '#0f172a', fontWeight: 700 }}>
          {level.challengeTag}
        </span>
      </header>

      {/* Mobile Compact Menu Toggle so Maze + D-Pad sit right above the fold */}
      {mobile && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            width: '100%',
            margin: '2px auto 4px',
          }}
        >
          <button
            type="button"
            className="btn"
            onClick={() => setMobileMenuOpen((v) => !v)}
            style={{
              margin: '0 4px',
              padding: '6px 14px',
              fontSize: '0.88rem',
              fontWeight: 700,
              borderRadius: '999px',
              background: 'rgba(15, 23, 42, 0.85)',
              color: '#f8fafc',
              border: `2px solid ${world.accent}`,
            }}
          >
            {world.badge} {world.worldName} · {customLevel ? 'Bonus' : `Lv ${level.number}/${QUEST_LEVELS.length}`}{' '}
            {mobileMenuOpen ? '▴' : '▾'}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              startEndless(level.tier);
              setMobileMenuOpen(false);
            }}
            style={{
              margin: '0 4px',
              padding: '6px 12px',
              fontSize: '0.86rem',
              fontWeight: 700,
              borderRadius: '999px',
              background: '#7e22ce',
              color: '#ffffff',
              border: '1px solid #c084fc',
            }}
          >
            🎲 Random
          </button>
        </div>
      )}

      {/* World Selector Bar + Level Strip (always visible on TV/iPad/Desktop, toggleable drawer on Mobile) */}
      {(!mobile || mobileMenuOpen) && (
        <>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              alignItems: 'center',
              margin: '4px auto 6px',
              maxWidth: '1080px',
            }}
          >
            {QUEST_WORLDS.map((w) => {
              const active = w.tier === level.tier;
              const worldTotal = QUEST_LEVELS.filter((l) => l.tier === w.tier).length;
              const worldCleared = QUEST_LEVELS.filter((l) => l.tier === w.tier && cleared[l.id]).length;
              return (
                <button
                  key={w.tier}
                  type="button"
                  className="btn"
                  onClick={() => selectWorld(w.tier)}
                  style={{
                    margin: '3px 5px',
                    padding: '7px 13px',
                    fontSize: '0.92rem',
                    fontWeight: 700,
                    borderRadius: '999px',
                    background: active ? w.accent : 'rgba(15, 23, 42, 0.72)',
                    color: active ? '#0f172a' : '#f8fafc',
                    border: active ? `2px solid #ffffff` : `2px solid ${w.accent}`,
                  }}
                >
                  {w.badge} {w.worldName} ({worldCleared}/{worldTotal})
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              alignItems: 'center',
              margin: '0 auto 8px',
            }}
          >
            {worldLevels.map(({ level: lv, idx }) => {
              const isCurrent = !customLevel && idx === levelIdx;
              const isDone = !!cleared[lv.id];
              return (
                <button
                  key={lv.id}
                  type="button"
                  className="btn"
                  onClick={() => {
                    selectLevelByIndex(idx);
                    setMobileMenuOpen(false);
                  }}
                  style={{
                    margin: '2px 4px',
                    padding: '5px 12px',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    borderRadius: '10px',
                    background: isCurrent ? '#fbbf24' : isDone ? '#166534' : 'rgba(30, 41, 59, 0.85)',
                    color: isCurrent ? '#0f172a' : '#f8fafc',
                    border: isCurrent ? '2px solid #ffffff' : '1px solid rgba(255,255,255,0.2)',
                  }}
                >
                  {isDone ? '★ ' : ''}Lv {lv.number}
                </button>
              );
            })}
            <button
              type="button"
              className="btn"
              onClick={() => {
                startEndless(level.tier);
                setMobileMenuOpen(false);
              }}
              style={{
                margin: '2px 6px',
                padding: '5px 13px',
                fontSize: '0.88rem',
                fontWeight: 700,
                borderRadius: '10px',
                background: customLevel ? '#a855f7' : 'rgba(88, 28, 135, 0.8)',
                color: '#ffffff',
                border: customLevel ? '2px solid #ffffff' : '1px solid #c084fc',
              }}
            >
              🎲 New Random Maze
            </button>
          </div>
        </>
      )}

      {/* Main Play Area: SVG Maze Board + Side HUD & Controls */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'flex-start',
          margin: '0 auto',
          maxWidth: '1120px',
          width: '100%',
        }}
      >
        {/* Interactive SVG Maze Board */}
        <div
          style={{
            margin: '4px 10px',
            padding: '10px',
            borderRadius: '18px',
            background: world.bgTint,
            border: `3px solid ${world.accent}`,
            boxShadow: legacy ? 'none' : '0 10px 28px rgba(0,0,0,0.45)',
            touchAction: 'none',
            position: 'relative',
          }}
          onTouchStart={(e) => {
            const t = e.touches[0];
            if (t) swipeRef.current = { x: t.clientX, y: t.clientY };
          }}
          onTouchEnd={(e) => {
            const start = swipeRef.current;
            swipeRef.current = null;
            const t = e.changedTouches[0];
            if (!start || !t) return;
            const dx = t.clientX - start.x;
            const dy = t.clientY - start.y;
            if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
            if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'E' : 'W');
            else move(dy > 0 ? 'S' : 'N');
          }}
        >
          <svg
            width={boardDims.width}
            height={boardDims.height}
            viewBox={`0 0 ${cols} ${rows}`}
            role="img"
            aria-label={`Maze Quest board for ${level.title}`}
            style={{ display: 'block', borderRadius: '10px', userSelect: 'none' }}
          >
            {/* Floor & Special Tiles */}
            {level.grid.map((rowStr, y) =>
              rowStr.split('').map((ch, x) => {
                const key = `${x}-${y}`;
                const isWall = ch === '#';
                if (isWall) {
                  return (
                    <g key={key} transform={`translate(${x}, ${y})`}>
                      <rect
                        x={0.04}
                        y={0.04}
                        width={0.92}
                        height={0.92}
                        rx={0.16}
                        fill={world.wallFill}
                        stroke={world.wallStroke}
                        strokeWidth={0.06}
                      />
                      <rect
                        x={0.14}
                        y={0.12}
                        width={0.72}
                        height={0.22}
                        rx={0.08}
                        fill="rgba(255,255,255,0.12)"
                      />
                    </g>
                  );
                }

                const floorColor = (x + y) % 2 === 0 ? world.floorA : world.floorB;
                const isGemCollected = state.gems.indexOf(`${x},${y}`) !== -1;
                const isKeyCollected = KEY_BIT[ch] ? (state.keys & KEY_BIT[ch]) !== 0 : false;
                const isGateUnlocked = GATE_BIT[ch] ? (state.keys & GATE_BIT[ch]) !== 0 : false;

                return (
                  <g
                    key={key}
                    transform={`translate(${x}, ${y})`}
                    onClick={() => handleCellTap(x, y)}
                    style={{ cursor: 'pointer' }}
                  >
                    {/* Base floor */}
                    <rect x={0} y={0} width={1} height={1} fill={floorColor} />

                    {/* Slippery Ice (~) */}
                    {ch === '~' && (
                      <g>
                        <rect x={0.03} y={0.03} width={0.94} height={0.94} rx={0.1} fill="#7dd3fc" fillOpacity={0.35} stroke="#bae6fd" strokeWidth={0.04} />
                        <line x1={0.2} y1={0.78} x2={0.78} y2={0.2} stroke="#e0f2fe" strokeWidth={0.07} strokeLinecap="round" strokeOpacity={0.7} />
                        <line x1={0.22} y1={0.42} x2={0.46} y2={0.18} stroke="#e0f2fe" strokeWidth={0.06} strokeLinecap="round" strokeOpacity={0.6} />
                      </g>
                    )}

                    {/* Toggle Bridges (= opens when bridgeOn, - opens when !bridgeOn) */}
                    {(ch === '=' || ch === '-') && (() => {
                      const open = ch === '=' ? state.bridgeOn : !state.bridgeOn;
                      const bridgeColor = ch === '=' ? '#38bdf8' : '#fb923c';
                      const bridgeDark = ch === '=' ? '#0369a1' : '#9a3412';
                      return open ? (
                        <g>
                          <rect x={0.05} y={0.08} width={0.9} height={0.84} rx={0.12} fill={bridgeColor} stroke="#ffffff" strokeWidth={0.05} />
                          <line x1={0.12} y1={0.33} x2={0.88} y2={0.33} stroke={bridgeDark} strokeWidth={0.05} />
                          <line x1={0.12} y1={0.67} x2={0.88} y2={0.67} stroke={bridgeDark} strokeWidth={0.05} />
                        </g>
                      ) : (
                        <g>
                          <rect x={0.04} y={0.04} width={0.92} height={0.92} rx={0.1} fill="#7f1d1d" stroke={bridgeColor} strokeWidth={0.05} strokeDasharray="0.14 0.1" />
                          <path d="M 0.18 0.42 Q 0.35 0.28 0.5 0.42 T 0.82 0.42" fill="none" stroke="#f97316" strokeWidth={0.07} strokeLinecap="round" />
                          <path d="M 0.18 0.68 Q 0.35 0.54 0.5 0.68 T 0.82 0.68" fill="none" stroke="#fbbf24" strokeWidth={0.07} strokeLinecap="round" />
                        </g>
                      );
                    })()}

                    {/* Floor Switch (w) */}
                    {ch === 'w' && (
                      <g>
                        <rect x={0.14} y={0.14} width={0.72} height={0.72} rx={0.16} fill="#334155" stroke="#94a3b8" strokeWidth={0.05} />
                        <circle
                          cx={0.5}
                          cy={0.5}
                          r={0.26}
                          fill={state.bridgeOn ? '#38bdf8' : '#fb923c'}
                          stroke="#ffffff"
                          strokeWidth={0.06}
                        />
                        <circle cx={0.5} cy={0.5} r={0.1} fill="#ffffff" />
                      </g>
                    )}

                    {/* Magic Portals (1 = Purple, 2 = Cyan) */}
                    {(ch === '1' || ch === '2') && (
                      <g>
                        <circle cx={0.5} cy={0.5} r={0.4} fill={ch === '1' ? '#581c87' : '#164e63'} stroke={ch === '1' ? '#d8b4fe' : '#67e8f9'} strokeWidth={0.07} />
                        <circle cx={0.5} cy={0.5} r={0.25} fill="none" stroke={ch === '1' ? '#c084fc' : '#22d3ee'} strokeWidth={0.06} strokeDasharray="0.16 0.08" />
                        <circle cx={0.5} cy={0.5} r={0.11} fill="#ffffff" />
                      </g>
                    )}

                    {/* One-Way Turbo Arrows (> < ^ v) */}
                    {ARROW_DIR[ch] && (
                      <g transform={`translate(0.5, 0.5) rotate(${ARROW_ROT[ch]})`}>
                        <rect x={-0.42} y={-0.42} width={0.84} height={0.84} rx={0.16} fill="#f59e0b" fillOpacity={0.24} stroke="#fbbf24" strokeWidth={0.05} />
                        <path d="M -0.22 -0.24 L 0.14 0 L -0.22 0.24" fill="none" stroke="#fde047" strokeWidth={0.12} strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M 0.02 -0.24 L 0.32 0 L 0.02 0.24" fill="none" stroke="#ffffff" strokeWidth={0.1} strokeLinecap="round" strokeLinejoin="round" />
                      </g>
                    )}

                    {/* Keys (k=Gold, r=Ruby, b=Sapphire) */}
                    {KEY_BIT[ch] && !isKeyCollected && (() => {
                      const col = ch === 'k' ? '#facc15' : ch === 'r' ? '#fb7185' : '#60a5fa';
                      const rim = ch === 'k' ? '#854d0e' : ch === 'r' ? '#881337' : '#1e3a8a';
                      return (
                        <g>
                          <circle cx={0.34} cy={0.5} r={0.2} fill={col} stroke={rim} strokeWidth={0.05} />
                          <circle cx={0.34} cy={0.5} r={0.07} fill={floorColor} />
                          <rect x={0.5} y={0.44} width={0.36} height={0.12} rx={0.04} fill={col} stroke={rim} strokeWidth={0.03} />
                          <rect x={0.68} y={0.54} width={0.08} height={0.14} fill={col} />
                          <rect x={0.8} y={0.54} width={0.07} height={0.11} fill={col} />
                        </g>
                      );
                    })()}

                    {/* Locked / Unlocked Gates (G=Gold, R=Ruby, B=Sapphire) */}
                    {GATE_BIT[ch] && (() => {
                      const col = ch === 'G' ? '#facc15' : ch === 'R' ? '#fb7185' : '#60a5fa';
                      if (isGateUnlocked) {
                        return (
                          <g>
                            <rect x={0.06} y={0.06} width={0.88} height={0.88} rx={0.14} fill="none" stroke={col} strokeWidth={0.06} strokeDasharray="0.16 0.1" strokeOpacity={0.7} />
                          </g>
                        );
                      }
                      return (
                        <g>
                          <rect x={0.06} y={0.06} width={0.88} height={0.88} rx={0.14} fill={col} fillOpacity={0.28} stroke={col} strokeWidth={0.08} />
                          <line x1={0.32} y1={0.1} x2={0.32} y2={0.9} stroke={col} strokeWidth={0.07} />
                          <line x1={0.68} y1={0.1} x2={0.68} y2={0.9} stroke={col} strokeWidth={0.07} />
                          <rect x={0.34} y={0.44} width={0.32} height={0.28} rx={0.06} fill={col} stroke="#0f172a" strokeWidth={0.04} />
                          <path d="M 0.4 0.44 V 0.34 A 0.1 0.1 0 0 1 0.6 0.34 V 0.44" fill="none" stroke="#ffffff" strokeWidth={0.06} />
                        </g>
                      );
                    })()}

                    {/* Bonus Gem (*) */}
                    {ch === '*' && !isGemCollected && (
                      <g>
                        <polygon points="0.5,0.16 0.82,0.44 0.5,0.84 0.18,0.44" fill="#38bdf8" stroke="#e0f2fe" strokeWidth={0.05} />
                        <polygon points="0.5,0.16 0.66,0.44 0.5,0.52 0.34,0.44" fill="#bae6fd" />
                      </g>
                    )}

                    {/* Start Marker (S) */}
                    {ch === 'S' && (
                      <circle cx={0.5} cy={0.5} r={0.2} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth={0.05} />
                    )}

                    {/* Exit Castle (E) */}
                    {ch === 'E' && (
                      <g>
                        <rect x={0.12} y={0.12} width={0.76} height={0.76} rx={0.16} fill="#f59e0b" fillOpacity={0.25} stroke="#fbbf24" strokeWidth={0.06} />
                        {/* Castle battlements */}
                        <rect x={0.22} y={0.44} width={0.56} height={0.4} fill="#fbbf24" stroke="#78350f" strokeWidth={0.04} />
                        <rect x={0.22} y={0.32} width={0.14} height={0.14} fill="#fbbf24" />
                        <rect x={0.43} y={0.32} width={0.14} height={0.14} fill="#fbbf24" />
                        <rect x={0.64} y={0.32} width={0.14} height={0.14} fill="#fbbf24" />
                        {/* Arch door */}
                        <path d="M 0.4 0.84 V 0.62 A 0.1 0.1 0 0 1 0.6 0.62 V 0.84 Z" fill="#78350f" />
                        {/* Flag */}
                        <line x1={0.5} y1={0.32} x2={0.5} y2={0.14} stroke="#ffffff" strokeWidth={0.04} />
                        <polygon points="0.5,0.14 0.72,0.2 0.5,0.26" fill="#ef4444" />
                      </g>
                    )}
                  </g>
                );
              })
            )}

            {/* Recent Move / Ice Slide Trail */}
            {lastTrail.length > 1 && (
              <polyline
                points={lastTrail.map((p) => `${p.x + 0.5},${p.y + 0.5}`).join(' ')}
                fill="none"
                stroke="#ffffff"
                strokeWidth={0.14}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity={0.4}
              />
            )}

            {/* Glowing Golden Hint Breadcrumb Trail */}
            {hintPath.length > 1 && (
              <g>
                <polyline
                  points={hintPath.map((p) => `${p.x + 0.5},${p.y + 0.5}`).join(' ')}
                  fill="none"
                  stroke="#fde047"
                  strokeWidth={0.16}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="0.22 0.18"
                />
                {hintPath.slice(1).map((p, idx) => (
                  <circle key={`h-${idx}`} cx={p.x + 0.5} cy={p.y + 0.5} r={0.14} fill="#fef08a" stroke="#ca8a04" strokeWidth={0.04} />
                ))}
              </g>
            )}

            {/* Explorer Avatar (Native SVG transform for 100% iOS 9.3.5 Safari compatibility!) */}
            <g transform={`translate(${state.x}, ${state.y})`}>
              <circle cx={0.5} cy={0.52} r={0.36} fill="#38bdf8" stroke="#ffffff" strokeWidth={0.07} />
              {/* Explorer hat/helmet */}
              <path d="M 0.18 0.44 A 0.32 0.28 0 0 1 0.82 0.44 Z" fill="#f97316" stroke="#ffffff" strokeWidth={0.04} />
              {/* Eyes looking in facing direction */}
              {(() => {
                const ex = facing === 'E' ? 0.07 : facing === 'W' ? -0.07 : 0;
                const ey = facing === 'S' ? 0.06 : facing === 'N' ? -0.05 : 0;
                return (
                  <g>
                    <circle cx={0.39 + ex} cy={0.54 + ey} r={0.06} fill="#0f172a" />
                    <circle cx={0.61 + ex} cy={0.54 + ey} r={0.06} fill="#0f172a" />
                    <path d={`M ${0.4 + ex * 0.5} ${0.68 + ey * 0.4} Q ${0.5 + ex * 0.5} ${0.75 + ey * 0.4} ${0.6 + ex * 0.5} ${0.68 + ey * 0.4}`} fill="none" stroke="#0f172a" strokeWidth={0.05} strokeLinecap="round" />
                  </g>
                );
              })()}
            </g>
          </svg>
        </div>

        {/* Right Side Panel: Inventory, Coach Tip, Touch D-Pad & Action Buttons */}
        <div
          style={{
            margin: '4px 10px',
            width: '272px',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Status & Inventory Card */}
          <div
            className="card"
            style={{
              padding: '12px 14px',
              marginBottom: '10px',
              textAlign: 'left',
              background: 'rgba(15, 23, 42, 0.82)',
              border: `2px solid ${world.accent}`,
            }}
          >
            <div style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '6px', color: '#f8fafc' }}>
              {world.badge} Level {customLevel ? 'Bonus' : `${level.number} / ${QUEST_LEVELS.length}`}
            </div>
            <p style={{ margin: '0 0 10px', fontSize: '0.92rem', lineHeight: 1.35, color: '#e2e8f0' }}>
              {toast}
            </p>

            {/* Key Bag, Switch State & Gems */}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
              {levelHasGold && (
                <span
                  style={{
                    margin: '2px 6px 2px 0',
                    padding: '4px 9px',
                    borderRadius: '999px',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    background: hasGold ? '#facc15' : 'rgba(255,255,255,0.1)',
                    color: hasGold ? '#0f172a' : '#94a3b8',
                  }}
                >
                  🔑 Gold {hasGold ? '✓' : ''}
                </span>
              )}
              {levelHasRuby && (
                <span
                  style={{
                    margin: '2px 6px 2px 0',
                    padding: '4px 9px',
                    borderRadius: '999px',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    background: hasRuby ? '#fb7185' : 'rgba(255,255,255,0.1)',
                    color: hasRuby ? '#0f172a' : '#94a3b8',
                  }}
                >
                  🔑 Ruby {hasRuby ? '✓' : ''}
                </span>
              )}
              {hasSapphire && (
                <span
                  style={{
                    margin: '2px 6px 2px 0',
                    padding: '4px 9px',
                    borderRadius: '999px',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    background: '#60a5fa',
                    color: '#0f172a',
                  }}
                >
                  🔑 Sapphire ✓
                </span>
              )}
              {levelHasSwitch && (
                <span
                  style={{
                    margin: '2px 6px 2px 0',
                    padding: '4px 9px',
                    borderRadius: '999px',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    background: state.bridgeOn ? '#38bdf8' : '#fb923c',
                    color: '#0f172a',
                  }}
                >
                  🔘 {state.bridgeOn ? 'Blue ON' : 'Orange ON'}
                </span>
              )}
              {totalGems > 0 && (
                <span
                  style={{
                    margin: '2px 6px 2px 0',
                    padding: '4px 9px',
                    borderRadius: '999px',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    background: 'rgba(56, 189, 248, 0.22)',
                    color: '#bae6fd',
                  }}
                >
                  💎 {state.gems.length}/{totalGems}
                </span>
              )}
              <span
                style={{
                  margin: '2px 0',
                  padding: '4px 9px',
                  borderRadius: '999px',
                  fontSize: '0.84rem',
                  background: 'rgba(255,255,255,0.08)',
                  color: '#cbd5e1',
                }}
              >
                Steps: {state.moves}
              </span>
            </div>
          </div>

          {/* Win Banner OR Touch D-Pad + Action Buttons */}
          {state.won ? (
            <div
              className="card"
              style={{
                padding: '16px',
                textAlign: 'center',
                background: 'linear-gradient(135deg, #14532d, #166534)',
                border: '3px solid #4ade80',
              }}
            >
              <div style={{ fontSize: '2rem', marginBottom: '4px' }}>
                {!usedHint && state.gems.length === totalGems ? '⭐⭐⭐' : !usedHint ? '⭐⭐' : '⭐'}
              </div>
              <h3 style={{ margin: '0 0 6px', color: '#ffffff' }}>Castle Reached!</h3>
              <p style={{ margin: '0 0 12px', fontSize: '0.9rem', color: '#dcfce7' }}>
                Solved in {state.moves} steps!
              </p>
              <button
                type="button"
                className="btn primary"
                onClick={nextLevelAction}
                style={{ width: '100%', padding: '12px', fontSize: '1.05rem', fontWeight: 700, marginBottom: '8px' }}
              >
                {!customLevel && levelIdx < QUEST_LEVELS.length - 1 ? 'Next Maze ➡️' : '🎲 Another Random Maze'}
              </button>
              <button type="button" className="btn" onClick={resetLevel} style={{ width: '100%', padding: '8px' }}>
                🔄 Replay Level
              </button>
            </div>
          ) : (
            <div
              className="card"
              style={{
                padding: '12px',
                background: 'rgba(15, 23, 42, 0.78)',
                border: '1px solid rgba(255,255,255,0.16)',
              }}
            >
              {/* Pure Flexbox Touch D-Pad (100% Safari 9.3.5 safe) */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '10px' }}>
                <button
                  type="button"
                  aria-label="Move Up"
                  className="btn"
                  onClick={() => move('N')}
                  style={{ width: '64px', height: '54px', fontSize: '1.5rem', margin: '3px', borderRadius: '14px' }}
                >
                  ⬆️
                </button>
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                  <button
                    type="button"
                    aria-label="Move Left"
                    className="btn"
                    onClick={() => move('W')}
                    style={{ width: '64px', height: '54px', fontSize: '1.5rem', margin: '3px', borderRadius: '14px' }}
                  >
                    ⬅️
                  </button>
                  <button
                    type="button"
                    aria-label="Move Down"
                    className="btn"
                    onClick={() => move('S')}
                    style={{ width: '64px', height: '54px', fontSize: '1.5rem', margin: '3px', borderRadius: '14px' }}
                  >
                    ⬇️
                  </button>
                  <button
                    type="button"
                    aria-label="Move Right"
                    className="btn"
                    onClick={() => move('E')}
                    style={{ width: '64px', height: '54px', fontSize: '1.5rem', margin: '3px', borderRadius: '14px' }}
                  >
                    ➡️
                  </button>
                </div>
              </div>

              {/* Action Row: Hint + Reset */}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={showHint}
                  style={{
                    flex: 1,
                    marginRight: '6px',
                    padding: '10px 8px',
                    fontWeight: 700,
                    background: '#ca8a04',
                    color: '#ffffff',
                    border: '2px solid #fde047',
                  }}
                >
                  💡 Hint
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={resetLevel}
                  style={{
                    flex: 1,
                    marginLeft: '6px',
                    padding: '10px 8px',
                    fontWeight: 700,
                    background: stuckWarn ? '#dc2626' : 'rgba(51, 65, 85, 0.9)',
                    color: '#ffffff',
                    border: stuckWarn ? '2px solid #fca5a5' : '1px solid rgba(255,255,255,0.22)',
                  }}
                >
                  🔄 Reset
                </button>
              </div>
              <div style={{ marginTop: '8px', fontSize: '0.78rem', color: '#94a3b8', textAlign: 'center' }}>
                Tap maze, swipe, D-pad, or TV remote arrows
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
