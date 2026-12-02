import { useEffect, useMemo, useRef, useState } from 'react';
import { awardStars } from '../core/engine';
import { sfx, speak, stopSpeaking } from '../core/speech';
import type { MiniAppProps } from '../core/types';
import { Confetti, HelperAvatar } from '../ui/Art';

export type GridSize = 5 | 6 | 7;

export interface ShipDef {
  id: string;
  name: string;
  length: number;
  icon: string;
}

export const FLEETS: Record<GridSize, ShipDef[]> = {
  5: [
    { id: 'patrol', name: 'Speedboat', length: 2, icon: '🚤' },
    { id: 'sub', name: 'Submarine', length: 3, icon: '🐬' },
    { id: 'flagship', name: 'Pirate Flagship', length: 3, icon: '👑' },
  ],
  6: [
    { id: 'patrol', name: 'Speedboat', length: 2, icon: '🚤' },
    { id: 'destroyer', name: 'Explorer Sloop', length: 3, icon: '🚢' },
    { id: 'flagship', name: 'Grand Battleship', length: 4, icon: '👑' },
  ],
  7: [
    { id: 'patrol', name: 'Speedboat', length: 2, icon: '🚤' },
    { id: 'sub', name: 'Submarine', length: 3, icon: '🐬' },
    { id: 'destroyer', name: 'Explorer Sloop', length: 3, icon: '🚢' },
    { id: 'flagship', name: 'Grand Battleship', length: 4, icon: '👑' },
  ],
};

export interface ShipTheme {
  hullGradient: string;
  borderColor: string;
  glow: string;
  bowIcon: string;
  midIcon: string;
  sternIcon: string;
}

export const SHIP_THEMES: Record<string, ShipTheme> = {
  patrol: {
    hullGradient: 'linear-gradient(135deg, #10b981 0%, #047857 100%)',
    borderColor: '#6ee7b7',
    glow: '0 0 10px rgba(16, 185, 129, 0.45)',
    bowIcon: '🚤',
    midIcon: '🛡️',
    sternIcon: '💨',
  },
  sub: {
    hullGradient: 'linear-gradient(135deg, #06b6d4 0%, #0e7490 100%)',
    borderColor: '#67e8f9',
    glow: '0 0 10px rgba(6, 182, 212, 0.45)',
    bowIcon: '🐬',
    midIcon: '🔘',
    sternIcon: '🌊',
  },
  destroyer: {
    hullGradient: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
    borderColor: '#93c5fd',
    glow: '0 0 10px rgba(59, 130, 246, 0.45)',
    bowIcon: '🚢',
    midIcon: '⚓',
    sternIcon: '🚩',
  },
  flagship: {
    hullGradient: 'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)',
    borderColor: '#fde047',
    glow: '0 0 12px rgba(245, 158, 11, 0.5)',
    bowIcon: '👑',
    midIcon: '⚔️',
    sternIcon: '⚓',
  },
};

interface ShipSegmentVisual {
  background: string;
  border: string;
  boxShadow: string;
  borderRadius: string;
  icon: string;
  iconSize: string;
}

export function getShipSegmentVisual(
  ship: PlacedShip,
  r: number,
  c: number,
  isHit: boolean,
  isSunkReveal = false
): ShipSegmentVisual {
  const cellKey = `${r},${c}`;
  const cellIndex = ship.cells.indexOf(cellKey);
  const totalLen = ship.cells.length;

  const isHorizontal =
    totalLen > 1 ? ship.cells[0].split(',')[0] === ship.cells[1].split(',')[0] : true;
  const isFirst = cellIndex === 0;
  const isLast = cellIndex === totalLen - 1;

  // Connected continuous vessel silhouette
  let borderRadius = '4px';
  if (isHorizontal) {
    if (isFirst) borderRadius = '22px 4px 4px 22px';
    else if (isLast) borderRadius = '4px 22px 22px 4px';
  } else {
    if (isFirst) borderRadius = '22px 22px 4px 4px';
    else if (isLast) borderRadius = '4px 4px 22px 22px';
  }

  const shipTheme = SHIP_THEMES[ship.def.id] || SHIP_THEMES.flagship;

  if (isHit && !isSunkReveal) {
    return {
      background: 'linear-gradient(135deg, #ef4444 0%, #991b1b 100%)',
      border: '3px solid #fca5a5',
      boxShadow: '0 0 14px rgba(239, 68, 68, 0.7), inset 0 2px 4px rgba(255,255,255,0.4)',
      borderRadius,
      icon: '💥',
      iconSize: '30px',
    };
  }

  if (isSunkReveal) {
    return {
      background: 'linear-gradient(135deg, #059669 0%, #065f46 100%)',
      border: '3px solid #34d399',
      boxShadow: '0 0 12px rgba(16, 185, 129, 0.5)',
      borderRadius,
      icon: isFirst ? shipTheme.bowIcon : isLast ? shipTheme.sternIcon : shipTheme.midIcon,
      iconSize: isFirst ? '32px' : '26px',
    };
  }

  return {
    background: shipTheme.hullGradient,
    border: `2px solid ${shipTheme.borderColor}`,
    boxShadow: `0 4px 10px rgba(0,0,0,0.35), inset 0 2px 4px rgba(255,255,255,0.4), ${shipTheme.glow}`,
    borderRadius,
    icon: isFirst ? shipTheme.bowIcon : isLast ? shipTheme.sternIcon : shipTheme.midIcon,
    iconSize: isFirst ? '30px' : '24px',
  };
}

export interface PlacedShip {
  def: ShipDef;
  cells: string[]; // "r,c"
  hits: string[];  // "r,c"
}

export function placeFleet(size: GridSize): PlacedShip[] {
  const defs = FLEETS[size];
  const occupied = new Set<string>();
  const ships: PlacedShip[] = [];

  for (const def of defs) {
    let placed = false;
    let attempts = 0;
    while (!placed && attempts < 600) {
      attempts++;
      const horizontal = Math.random() < 0.5;
      const maxR = horizontal ? size : size - def.length;
      const maxC = horizontal ? size - def.length : size;
      const startR = Math.floor(Math.random() * maxR);
      const startC = Math.floor(Math.random() * maxC);

      const targetCells: string[] = [];
      let collision = false;

      for (let i = 0; i < def.length; i++) {
        const r = horizontal ? startR : startR + i;
        const c = horizontal ? startC + i : startC;
        const key = `${r},${c}`;
        if (occupied.has(key)) {
          collision = true;
          break;
        }
        targetCells.push(key);
      }

      if (!collision) {
        targetCells.forEach((k) => occupied.add(k));
        ships.push({
          def,
          cells: targetCells,
          hits: [],
        });
        placed = true;
      }
    }
  }
  return ships;
}

export function chooseCompanionTarget(
  size: GridSize,
  companionShots: Map<string, 'hit' | 'miss'>,
  playerFleet: PlacedShip[]
): { r: number; c: number } {
  // 1. Hunt mode: Find a player ship that is damaged but not yet completely sunk
  const woundedShip = playerFleet.find(
    (s) => s.hits.length > 0 && s.hits.length < s.cells.length
  );

  if (woundedShip) {
    const candidates: { r: number; c: number }[] = [];
    const deltas = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];

    for (const hitKey of woundedShip.hits) {
      const [hr, hc] = hitKey.split(',').map(Number);
      for (const [dr, dc] of deltas) {
        const nr = hr + dr;
        const nc = hc + dc;
        if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
          const neighborKey = `${nr},${nc}`;
          if (!companionShots.has(neighborKey)) {
            candidates.push({ r: nr, c: nc });
          }
        }
      }
    }

    if (candidates.length > 0) {
      return candidates[Math.floor(Math.random() * candidates.length)];
    }
  }

  // 2. Explore mode: Any unattacked cell
  const unattacked: { r: number; c: number }[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!companionShots.has(`${r},${c}`)) {
        unattacked.push({ r, c });
      }
    }
  }

  return unattacked.length > 0
    ? unattacked[Math.floor(Math.random() * unattacked.length)]
    : { r: 0, c: 0 };
}

export default function Battleship({ profile, theme, onExit, onComplete }: MiniAppProps) {
  const [size, setSize] = useState<GridSize>(5);
  const [stage, setStage] = useState<'setup' | 'playing' | 'victory' | 'defeat'>('setup');
  const [playerFleet, setPlayerFleet] = useState<PlacedShip[]>(() => placeFleet(5));
  const [companionFleet, setCompanionFleet] = useState<PlacedShip[]>(() => placeFleet(5));
  const [playerShots, setPlayerShots] = useState<Map<string, 'hit' | 'miss'>>(new Map());
  const [companionShots, setCompanionShots] = useState<Map<string, 'hit' | 'miss'>>(new Map());
  const [turn, setTurn] = useState<'player' | 'companion'>('player');
  const [commentary, setCommentary] = useState<string>('Prepare your fleet, Admiral Rowan!');
  const [sonarUsed, setSonarUsed] = useState(false);
  const [lastTargetCell, setLastTargetCell] = useState<{ r: number; c: number } | null>(null);

  const companionName = theme.helper.name || 'Captain Woody';
  const playerName = profile.name || 'Rowan';

  // Audio setup on mount
  useEffect(() => {
    stopSpeaking();
    void speak(`Welcome to Battleship, Captain ${playerName}! Deploy your fleet or tap start battle!`);
    return () => {
      stopSpeaking();
    };
  }, [playerName]);

  // Handle changing board size during setup
  const handleChangeSize = (newSize: GridSize) => {
    sfx.tap();
    setSize(newSize);
    setPlayerFleet(placeFleet(newSize));
    setCompanionFleet(placeFleet(newSize));
    setPlayerShots(new Map());
    setCompanionShots(new Map());
    setSonarUsed(false);
    void speak(`Switched to ${newSize} by ${newSize} ocean grid.`);
  };

  // Re-shuffle player fleet
  const handleShuffleFleet = () => {
    sfx.soft();
    setPlayerFleet(placeFleet(size));
    void speak('Fleet repositioned with full sails!');
  };

  // Start the battle
  const handleStartBattle = () => {
    sfx.star();
    setStage('playing');
    setTurn('player');
    const msg = `Battle stations! Choose a coordinate to fire your torpedoes, Captain ${playerName}!`;
    setCommentary(msg);
    void speak(msg);
    requestAnimationFrame(() => {
      document.getElementById('radar-cell-0-0')?.focus();
    });
  };

  // Helper coordinate label
  const coordLabel = (r: number, c: number) => `${String.fromCharCode(65 + c)}${r + 1}`;

  // Check if all ships in a fleet are sunk
  const isFleetSunk = (fleet: PlacedShip[]) =>
    fleet.every((s) => s.hits.length >= s.cells.length);

  // Rowan fires on the Radar grid
  const handleFire = (r: number, c: number) => {
    if (stage !== 'playing' || turn !== 'player') return;
    const key = `${r},${c}`;
    if (playerShots.has(key)) return;

    setLastTargetCell({ r, c });
    const targetCoord = coordLabel(r, c);

    // Check hit against companion fleet
    let hitShip: PlacedShip | null = null;
    for (const ship of companionFleet) {
      if (ship.cells.includes(key)) {
        hitShip = ship;
        break;
      }
    }

    const nextShots = new Map(playerShots);

    if (hitShip) {
      sfx.good();
      nextShots.set(key, 'hit');
      setPlayerShots(nextShots);

      // Update ship hit list
      const updatedFleet = companionFleet.map((s) => {
        if (s === hitShip) {
          return { ...s, hits: [...s.hits, key] };
        }
        return s;
      });
      setCompanionFleet(updatedFleet);

      const isSunkNow = hitShip.hits.length + 1 >= hitShip.cells.length;
      if (isSunkNow) {
        sfx.star();
        const sunkMsg = `💥 Boom! Target ${targetCoord}! You sank my ${hitShip.def.name}!`;
        setCommentary(sunkMsg);
        void speak(sunkMsg);

        // Check if all companion ships are sunk
        if (isFleetSunk(updatedFleet)) {
          sfx.chest();
          setStage('victory');
          awardStars(profile.id, 5);
          const vicMsg = `Victory! You sank my entire fleet, Admiral ${playerName}! Plus 5 Stars!`;
          setCommentary(vicMsg);
          void speak(vicMsg);
          onComplete?.({ correct: 5, total: 5 });
          return;
        }
      } else {
        const hitMsg = `💥 Direct hit at ${targetCoord}! My ${hitShip.def.name} is taking on water!`;
        setCommentary(hitMsg);
        void speak(hitMsg);
      }
    } else {
      sfx.soft();
      nextShots.set(key, 'miss');
      setPlayerShots(nextShots);
      const missMsg = `🌊 Splash at ${targetCoord}! Torpedo missed into the deep sea!`;
      setCommentary(missMsg);
      void speak(missMsg);
    }

    // Retain focus on current or nearest valid cell
    requestAnimationFrame(() => {
      document.getElementById(`radar-cell-${r}-${c}`)?.focus();
    });

    // Companion's turn after brief realistic pause
    setTurn('companion');
    setTimeout(() => {
      runCompanionTurn(nextShots);
    }, 1200);
  };

  // Companion's AI Turn
  const runCompanionTurn = (currentPlayerShots: Map<string, 'hit' | 'miss'>) => {
    setPlayerFleet((prevPlayerFleet) => {
      setCompanionShots((prevCompanionShots) => {
        const target = chooseCompanionTarget(size, prevCompanionShots, prevPlayerFleet);
        const key = `${target.r},${target.c}`;
        const targetCoord = coordLabel(target.r, target.c);

        let hitShip: PlacedShip | null = null;
        for (const ship of prevPlayerFleet) {
          if (ship.cells.includes(key)) {
            hitShip = ship;
            break;
          }
        }

        const nextCompShots = new Map(prevCompanionShots);

        if (hitShip) {
          sfx.soft();
          nextCompShots.set(key, 'hit');
          const updatedPlayerFleet = prevPlayerFleet.map((s) => {
            if (s === hitShip) {
              return { ...s, hits: [...s.hits, key] };
            }
            return s;
          });

          const isSunkNow = hitShip.hits.length + 1 >= hitShip.cells.length;
          const compMsg = isSunkNow
            ? `${companionName} launched at ${targetCoord} and sank your ${hitShip.def.name}!`
            : `${companionName} launched at ${targetCoord}... Direct hit on your ${hitShip.def.name}!`;

          setCommentary(compMsg);
          void speak(compMsg);

          if (isFleetSunk(updatedPlayerFleet)) {
            setStage('defeat');
            const defMsg = `Great battle! ${companionName} found your fleet! Let's play again!`;
            setCommentary(defMsg);
            void speak(defMsg);
          } else {
            setTurn('player');
          }
          return nextCompShots;
        } else {
          sfx.soft();
          nextCompShots.set(key, 'miss');
          const compMsg = `${companionName} fired at ${targetCoord}... Splash! A clean miss! Your turn, ${playerName}!`;
          setCommentary(compMsg);
          void speak(compMsg);
          setTurn('player');
          return nextCompShots;
        }
      });
      return prevPlayerFleet;
    });
  };

  // Sonar Ping Ability
  const handleSonarPing = () => {
    if (sonarUsed || stage !== 'playing' || turn !== 'player') return;
    sfx.star();
    setSonarUsed(true);

    // Pick a ship that is not yet fully sunk
    const aliveShip = companionFleet.find((s) => s.hits.length < s.cells.length);
    if (!aliveShip) return;

    // Pick a cell of that ship
    const remainingCells = aliveShip.cells.filter((c) => !playerShots.has(c));
    const targetCell = remainingCells.length > 0 ? remainingCells[0] : aliveShip.cells[0];
    const [r, c] = targetCell.split(',').map(Number);

    const isRowHint = Math.random() < 0.5;
    const hintMsg = isRowHint
      ? `📡 Sonar Ping: An enemy ship was detected along Row ${r + 1}!`
      : `📡 Sonar Ping: An enemy ship was detected along Column ${String.fromCharCode(65 + c)}!`;

    setCommentary(hintMsg);
    void speak(hintMsg);
  };

  // Check which ship is on Rowan's ocean cell
  const playerShipAtCell = (r: number, c: number) => {
    const key = `${r},${c}`;
    return playerFleet.find((s) => s.cells.includes(key));
  };

  // Check if companion ship is sunk at that cell
  const companionSunkShipAtCell = (r: number, c: number) => {
    const key = `${r},${c}`;
    const ship = companionFleet.find((s) => s.cells.includes(key));
    if (ship && ship.hits.length >= ship.cells.length) {
      return ship;
    }
    return null;
  };

  return (
    <div className={`screen mission battleship-screen theme-${theme.id}`}>
      {/* Top Header */}
      <header className="topbar" style={{ width: '100%', maxWidth: '1080px', margin: '0 auto 12px' }}>
        <button className="back" onClick={onExit} aria-label="Exit Battleship">⬅</button>
        <h2 style={{ fontSize: '24px' }}>🚢 Battleship: Naval Explorer</h2>
        <span
          className="badge-pill"
          style={{
            background: 'rgba(0,0,0,0.35)',
            color: '#fff',
            fontSize: '15px',
            padding: '4px 14px',
            borderRadius: '20px',
          }}
        >
          ⭐ {profile.stars}
        </span>
      </header>

      {/* SETUP STAGE */}
      {stage === 'setup' && (
        <div className="card text-center" style={{ maxWidth: '780px', margin: '0 auto', padding: '24px' }}>
          <div className="row justify-center align-center gap-12" style={{ marginBottom: '12px' }}>
            <span style={{ fontSize: '48px' }}>🚢</span>
            <div>
              <h1 style={{ fontSize: '32px', margin: 0 }}>Fleet Deployment</h1>
              <p style={{ margin: '4px 0 0', opacity: 0.85, fontSize: '16px' }}>
                Select grid size and deploy your secret fleet against {companionName}!
              </p>
            </div>
          </div>

          {/* Grid Size Selectors */}
          <div style={{ margin: '16px 0' }}>
            <span style={{ fontSize: '16px', fontWeight: 700, marginRight: '12px' }}>Grid Size:</span>
            <div className="row justify-center gap-10" style={{ display: 'inline-flex' }}>
              {([5, 6, 7] as GridSize[]).map((sz) => (
                <button
                  key={sz}
                  className={`btn ${size === sz ? 'primary' : ''}`}
                  style={{
                    padding: '8px 18px',
                    fontSize: '16px',
                    borderRadius: '20px',
                    minHeight: '40px',
                  }}
                  onClick={() => handleChangeSize(sz)}
                >
                  {sz}×{sz} {sz === 5 ? '⚡ Quick' : sz === 6 ? '🚢 Explorer' : '⚓ Grand Fleet'}
                </button>
              ))}
            </div>
          </div>

          {/* Fleet Roster Legend Pills */}
          <div className="row justify-center gap-10" style={{ flexWrap: 'wrap', marginBottom: '14px' }}>
            {FLEETS[size].map((def) => {
              const sTheme = SHIP_THEMES[def.id] || SHIP_THEMES.flagship;
              return (
                <div
                  key={def.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '6px 14px',
                    borderRadius: '20px',
                    background: sTheme.hullGradient,
                    border: `2px solid ${sTheme.borderColor}`,
                    color: '#fff',
                    fontWeight: 800,
                    fontSize: '14px',
                    boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                  }}
                >
                  <span style={{ fontSize: '20px' }}>{def.icon}</span>
                  <span>{def.name}</span>
                  <span
                    style={{
                      background: 'rgba(0,0,0,0.28)',
                      padding: '1px 7px',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  >
                    {def.length} tiles
                  </span>
                </div>
              );
            })}
          </div>

          {/* Player Fleet Preview */}
          <div style={{ margin: '12px 0' }}>
            {(() => {
              const setupCellPx = size === 5 ? 64 : size === 6 ? 56 : 50;
              return (
                <div
                  style={{
                    display: 'inline-block',
                    background: 'linear-gradient(160deg, #0369a1 0%, #0c4a6e 100%)',
                    padding: '14px',
                    borderRadius: '20px',
                    border: '4px solid #38bdf8',
                    boxShadow: '0 10px 28px rgba(0,0,0,0.28)',
                  }}
                >
                  {/* Header column letters */}
                  <div style={{ display: 'flex', alignItems: 'center', marginBottom: '4px' }}>
                    <div style={{ width: '36px', marginRight: '4px' }} />
                    {Array.from({ length: size }).map((_, c) => (
                      <div
                        key={c}
                        style={{
                          width: `${setupCellPx}px`,
                          marginRight: c < size - 1 ? '4px' : 0,
                          textAlign: 'center',
                          fontWeight: 800,
                          color: '#bae6fd',
                          fontSize: '16px',
                        }}
                      >
                        {String.fromCharCode(65 + c)}
                      </div>
                    ))}
                  </div>

                  {/* Rows */}
                  {Array.from({ length: size }).map((_, r) => (
                    <div
                      key={r}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        marginBottom: r < size - 1 ? '4px' : 0,
                      }}
                    >
                      <div
                        style={{
                          width: '36px',
                          marginRight: '4px',
                          textAlign: 'center',
                          fontWeight: 800,
                          color: '#bae6fd',
                          lineHeight: `${setupCellPx}px`,
                          fontSize: '16px',
                        }}
                      >
                        {r + 1}
                      </div>
                      {Array.from({ length: size }).map((_, c) => {
                        const ship = playerShipAtCell(r, c);
                        const visual = ship ? getShipSegmentVisual(ship, r, c, false) : null;
                        return (
                          <div
                            key={c}
                            style={{
                              width: `${setupCellPx}px`,
                              height: `${setupCellPx}px`,
                              marginRight: c < size - 1 ? '4px' : 0,
                              borderRadius: visual ? visual.borderRadius : '10px',
                              background: visual ? visual.background : 'rgba(2, 132, 199, 0.45)',
                              border: visual ? visual.border : '1px solid rgba(56, 189, 248, 0.35)',
                              boxShadow: visual ? visual.boxShadow : 'inset 0 2px 6px rgba(0,0,0,0.2)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: visual ? visual.iconSize : '18px',
                              color: '#fff',
                              textShadow: visual ? '0 2px 4px rgba(0,0,0,0.45)' : 'none',
                              opacity: visual ? 1 : 0.7,
                            }}
                          >
                            {visual ? visual.icon : '·'}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>

          {/* Setup Action Buttons */}
          <div className="row justify-center gap-16" style={{ marginTop: '20px' }}>
            <button
              className="btn"
              style={{ padding: '12px 24px', fontSize: '18px', borderRadius: '30px' }}
              onClick={handleShuffleFleet}
            >
              🎲 Shuffle My Fleet
            </button>
            <button
              className="btn primary big"
              data-autofocus
              style={{ padding: '12px 36px', fontSize: '20px', borderRadius: '30px' }}
              onClick={handleStartBattle}
            >
              ⚔️ Start Battle!
            </button>
          </div>
        </div>
      )}

      {/* ACTIVE BATTLE OR END STAGE */}
      {stage !== 'setup' && (
        <div style={{ maxWidth: '1100px', margin: '0 auto', width: '100%' }}>
          {stage === 'victory' && <Confetti />}

          {/* Companion Dialogue & Commentary Bar */}
          <div
            style={{
              padding: '14px 22px',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              background: 'rgba(255, 255, 255, 0.96)',
              borderRadius: '24px',
              border: '3px solid #38bdf8',
              boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
              color: '#0f172a',
            }}
          >
            <HelperAvatar theme={theme} size={64} mood={stage === 'victory' ? 'cheer' : 'talking'} />
            <div style={{ flex: 1, textAlign: 'left' }}>
              <div className="row align-center gap-8">
                <b style={{ fontSize: '18px', color: '#0369a1' }}>{companionName}</b>
                <span
                  className="badge-pill"
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    background: turn === 'player' ? '#dcfce7' : '#fef3c7',
                    color: turn === 'player' ? '#166534' : '#92400e',
                    border: turn === 'player' ? '1px solid #86efac' : '1px solid #fde68a',
                  }}
                >
                  {turn === 'player' ? '🎯 Your Turn to Fire' : `⌛ ${companionName} is Aiming...`}
                </span>
              </div>
              <p style={{ margin: '6px 0 0', fontSize: '17px', fontWeight: 600, color: '#1e293b' }}>
                {commentary}
              </p>
            </div>

            {stage === 'playing' && (
              <button
                className="btn"
                disabled={sonarUsed || turn !== 'player'}
                style={{
                  padding: '8px 16px',
                  fontSize: '14px',
                  borderRadius: '20px',
                  opacity: sonarUsed ? 0.5 : 1,
                }}
                onClick={handleSonarPing}
              >
                {sonarUsed ? '📡 Sonar Used' : '📡 Sonar Ping (Clue)'}
              </button>
            )}
          </div>

          {/* Grids Layout */}
          <div
            style={{
              display: 'flex',
              gap: '24px',
              justifyContent: 'center',
              alignItems: 'flex-start',
              flexWrap: 'wrap',
            }}
          >
            {/* RADAR GRID (Where Rowan fires on Companion) */}
            <div
              className="card"
              style={{
                flex: '1 1 460px',
                maxWidth: '550px',
                padding: '20px',
                textAlign: 'center',
                boxShadow: '0 12px 32px rgba(0,0,0,0.25)',
              }}
            >
              <div className="row justify-between align-center" style={{ marginBottom: '12px' }}>
                <span style={{ fontSize: '18px', fontWeight: 800 }}>🎯 Target Radar (Enemy Waters)</span>
                <span className="badge-pill" style={{ background: '#e0f2fe', color: '#0369a1', fontSize: '12px' }}>
                  {companionFleet.filter((s) => s.hits.length >= s.cells.length).length} / {companionFleet.length} Sunk
                </span>
              </div>

              {(() => {
                const radarCellPx = size === 5 ? 64 : size === 6 ? 56 : 50;
                return (
                  <div
                    style={{
                      display: 'inline-block',
                      background: '#0f172a',
                      padding: '14px',
                      borderRadius: '20px',
                      border: '4px solid #38bdf8',
                      boxShadow: 'inset 0 0 20px rgba(56, 189, 248, 0.25)',
                    }}
                  >
                    {/* Column Headers A, B, C... */}
                    <div style={{ display: 'flex', alignItems: 'center', marginBottom: '5px' }}>
                      <div style={{ width: '34px', marginRight: '5px' }} />
                      {Array.from({ length: size }).map((_, c) => (
                        <div
                          key={c}
                          style={{
                            width: `${radarCellPx}px`,
                            marginRight: c < size - 1 ? '5px' : 0,
                            textAlign: 'center',
                            fontWeight: 800,
                            color: '#38bdf8',
                            fontSize: '16px',
                          }}
                        >
                          {String.fromCharCode(65 + c)}
                        </div>
                      ))}
                    </div>

                    {/* Rows with Tiles */}
                    {Array.from({ length: size }).map((_, r) => (
                      <div
                        key={r}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          marginBottom: r < size - 1 ? '5px' : 0,
                        }}
                      >
                        <div
                          style={{
                            width: '34px',
                            marginRight: '5px',
                            textAlign: 'center',
                            fontWeight: 800,
                            color: '#38bdf8',
                            lineHeight: `${radarCellPx}px`,
                            fontSize: '16px',
                          }}
                        >
                          {r + 1}
                        </div>
                        {Array.from({ length: size }).map((_, c) => {
                          const key = `${r},${c}`;
                          const shot = playerShots.get(key);
                          const sunkShip = companionSunkShipAtCell(r, c);
                          const sunkVisual = sunkShip
                            ? getShipSegmentVisual(sunkShip, r, c, true, true)
                            : null;

                          return (
                            <button
                              key={c}
                              id={`radar-cell-${r}-${c}`}
                              disabled={shot !== undefined || stage !== 'playing' || turn !== 'player'}
                              className="radar-tile"
                              aria-label={`Target ${coordLabel(r, c)} ${shot ? (shot === 'hit' ? 'Hit' : 'Miss') : 'Unexplored'}`}
                              style={{
                                width: `${radarCellPx}px`,
                                height: `${radarCellPx}px`,
                                marginRight: c < size - 1 ? '5px' : 0,
                                borderRadius: sunkVisual ? sunkVisual.borderRadius : '12px',
                                background: sunkVisual
                                  ? sunkVisual.background
                                  : shot === 'hit'
                                  ? 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)'
                                  : shot === 'miss'
                                  ? '#334155'
                                  : '#1e293b',
                                border: sunkVisual
                                  ? sunkVisual.border
                                  : shot === 'hit'
                                  ? '3px solid #fca5a5'
                                  : shot === 'miss'
                                  ? '2px solid #475569'
                                  : '2px solid #0284c7',
                                boxShadow: sunkVisual
                                  ? sunkVisual.boxShadow
                                  : shot === 'hit'
                                  ? '0 0 12px rgba(239, 68, 68, 0.5)'
                                  : 'none',
                                cursor: shot ? 'default' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: sunkVisual ? sunkVisual.iconSize : shot === 'hit' ? '30px' : shot === 'miss' ? '26px' : '20px',
                                color: '#fff',
                                padding: 0,
                                transition: 'transform 0.1s ease',
                              }}
                              onClick={() => handleFire(r, c)}
                            >
                              {sunkVisual ? (
                                <span style={{ filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.45))' }}>
                                  {sunkVisual.icon}
                                </span>
                              ) : shot === 'hit' ? (
                                '💥'
                              ) : shot === 'miss' ? (
                                '💨'
                              ) : (
                                <span style={{ opacity: 0.45 }}>🌊</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>

            {/* ROWAN'S OCEAN GRID (Fleet Monitor) */}
            <div
              className="card"
              style={{
                flex: '1 1 420px',
                maxWidth: '500px',
                padding: '20px',
                textAlign: 'center',
              }}
            >
              <div className="row justify-between align-center" style={{ marginBottom: '12px' }}>
                <span style={{ fontSize: '18px', fontWeight: 800 }}>🛡️ Your Ocean Fleet</span>
                <span className="badge-pill" style={{ background: '#fef3c7', color: '#92400e', fontSize: '12px' }}>
                  {playerFleet.filter((s) => s.hits.length >= s.cells.length).length} / {playerFleet.length} Sunk
                </span>
              </div>

              {(() => {
                const oceanCellPx = size === 5 ? 58 : size === 6 ? 50 : 44;
                return (
                  <div
                    style={{
                      display: 'inline-block',
                      background: 'linear-gradient(160deg, #0369a1 0%, #0c4a6e 100%)',
                      padding: '12px',
                      borderRadius: '18px',
                      border: '3px solid #7dd3fc',
                      boxShadow: 'inset 0 0 18px rgba(0,0,0,0.25)',
                    }}
                  >
                    {/* Column Headers */}
                    <div style={{ display: 'flex', alignItems: 'center', marginBottom: '4px' }}>
                      <div style={{ width: '30px', marginRight: '4px' }} />
                      {Array.from({ length: size }).map((_, c) => (
                        <div
                          key={c}
                          style={{
                            width: `${oceanCellPx}px`,
                            marginRight: c < size - 1 ? '4px' : 0,
                            textAlign: 'center',
                            fontWeight: 800,
                            color: '#bae6fd',
                            fontSize: '14px',
                          }}
                        >
                          {String.fromCharCode(65 + c)}
                        </div>
                      ))}
                    </div>

                    {/* Rows with Connected Hull Ship Tiles */}
                    {Array.from({ length: size }).map((_, r) => (
                      <div
                        key={r}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          marginBottom: r < size - 1 ? '4px' : 0,
                        }}
                      >
                        <div
                          style={{
                            width: '30px',
                            marginRight: '4px',
                            textAlign: 'center',
                            fontWeight: 800,
                            color: '#bae6fd',
                            lineHeight: `${oceanCellPx}px`,
                            fontSize: '14px',
                          }}
                        >
                          {r + 1}
                        </div>
                        {Array.from({ length: size }).map((_, c) => {
                          const key = `${r},${c}`;
                          const ship = playerShipAtCell(r, c);
                          const shot = companionShots.get(key);
                          const visual = ship
                            ? getShipSegmentVisual(ship, r, c, shot === 'hit')
                            : null;

                          return (
                            <div
                              key={c}
                              style={{
                                width: `${oceanCellPx}px`,
                                height: `${oceanCellPx}px`,
                                marginRight: c < size - 1 ? '4px' : 0,
                                borderRadius: visual ? visual.borderRadius : '10px',
                                background: visual
                                  ? visual.background
                                  : shot === 'miss'
                                  ? '#0284c7'
                                  : 'rgba(7, 89, 133, 0.7)',
                                border: visual
                                  ? visual.border
                                  : shot === 'miss'
                                  ? '2px solid #38bdf8'
                                  : '1px solid rgba(56, 189, 248, 0.3)',
                                boxShadow: visual ? visual.boxShadow : 'none',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: visual ? visual.iconSize : shot === 'miss' ? '22px' : '16px',
                                color: '#fff',
                                textShadow: visual ? '0 2px 3px rgba(0,0,0,0.45)' : 'none',
                              }}
                            >
                              {visual ? visual.icon : shot === 'miss' ? '💨' : <span style={{ opacity: 0.35 }}>·</span>}
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* Fleet status legend */}
              <div style={{ marginTop: '16px', textAlign: 'left' }}>
                <span style={{ fontSize: '15px', fontWeight: 800 }}>Your Armada Status:</span>
                <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {playerFleet.map((ship) => {
                    const isSunk = ship.hits.length >= ship.cells.length;
                    const sTheme = SHIP_THEMES[ship.def.id] || SHIP_THEMES.flagship;
                    const remaining = ship.cells.length - ship.hits.length;
                    return (
                      <div
                        key={ship.def.id}
                        className="row align-center justify-between"
                        style={{
                          padding: '8px 12px',
                          borderRadius: '14px',
                          background: isSunk ? '#fee2e2' : 'rgba(255,255,255,0.88)',
                          border: isSunk ? '2px solid #f87171' : `2px solid ${sTheme.borderColor}`,
                          fontSize: '14px',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
                        }}
                      >
                        <div className="row align-center gap-8">
                          <span
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '10px',
                              background: isSunk ? '#dc2626' : sTheme.hullGradient,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '20px',
                              boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                            }}
                          >
                            {isSunk ? '💥' : ship.def.icon}
                          </span>
                          <div>
                            <div style={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.15 }}>
                              {ship.def.name}
                            </div>
                            <div style={{ display: 'flex', gap: '3px', marginTop: '3px' }}>
                              {ship.cells.map((cellKey, idx) => {
                                const hit = ship.hits.includes(cellKey);
                                return (
                                  <span
                                    key={idx}
                                    style={{
                                      width: '16px',
                                      height: '8px',
                                      borderRadius: '4px',
                                      background: hit ? '#ef4444' : sTheme.hullGradient,
                                      border: hit ? '1px solid #991b1b' : `1px solid ${sTheme.borderColor}`,
                                      display: 'inline-block',
                                    }}
                                  />
                                );
                              })}
                            </div>
                          </div>
                        </div>
                        <span
                          style={{
                            fontWeight: 800,
                            fontSize: '13px',
                            color: isSunk ? '#dc2626' : '#15803d',
                            background: isSunk ? '#fecaca' : '#dcfce7',
                            padding: '3px 10px',
                            borderRadius: '12px',
                          }}
                        >
                          {isSunk ? '💥 Sunk' : `🛡️ ${remaining}/${ship.cells.length}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* GAME OVER CARD */}
          {(stage === 'victory' || stage === 'defeat') && (
            <div
              className="card text-center"
              style={{
                maxWidth: '620px',
                margin: '20px auto 0',
                padding: '24px',
                border: stage === 'victory' ? '4px solid #10b981' : '3px solid #94a3b8',
              }}
            >
              <span style={{ fontSize: '54px' }}>{stage === 'victory' ? '🏆🌟' : '⚓💪'}</span>
              <h2 style={{ fontSize: '28px', margin: '8px 0' }}>
                {stage === 'victory' ? 'Naval Victory! Admiral Rowan!' : 'Valiant Battle!'}
              </h2>
              <p style={{ fontSize: '18px', margin: '0 0 16px', opacity: 0.9 }}>
                {stage === 'victory'
                  ? `Incredible work, ${playerName}! You sank ${companionName}'s entire armada and earned 5 Stars!`
                  : `Great effort, ${playerName}! You sank ${companionFleet.filter((s) => s.hits.length >= s.cells.length).length} enemy ships!`}
              </p>

              <div className="row justify-center gap-16">
                <button
                  className="btn primary big"
                  data-autofocus
                  style={{ padding: '10px 28px', fontSize: '18px', borderRadius: '24px' }}
                  onClick={() => {
                    setStage('setup');
                    setPlayerFleet(placeFleet(size));
                    setCompanionFleet(placeFleet(size));
                    setPlayerShots(new Map());
                    setCompanionShots(new Map());
                    setSonarUsed(false);
                    setCommentary('Prepare your fleet, Admiral Rowan!');
                  }}
                >
                  🔁 Play Again
                </button>
                <button
                  className="btn"
                  style={{ padding: '10px 24px', fontSize: '18px', borderRadius: '24px' }}
                  onClick={onExit}
                >
                  🗺️ Return to Games Island
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
