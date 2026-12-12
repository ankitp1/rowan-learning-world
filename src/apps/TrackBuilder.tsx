import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { getGameLevel, setGameLevel } from '../core/db';
import { awardStars } from '../core/engine';
import { useBackHandler } from '../core/nav';
import { isMobileMode, isTVMode } from '../core/tv';
import { sfx, speak, stopSpeaking } from '../core/speech';
import type { MiniAppProps } from '../core/types';
import { Confetti, HelperAvatar } from '../ui/Art';
import {
  applyRotations,
  getTrackHint,
  isTileRotatable,
  rotateTileClockwise,
  traceTrackPath,
  TRACK_BUILDER_LEVELS,
  TRACK_DIFFICULTIES,
  type Rotation,
  type TrackCell,
  type TrackDifficulty,
  type TrackHint,
} from './trackBuilderLogic';

export interface TrackSolveEvaluation {
  isMastered: boolean;
  isStruggling: boolean;
  recommendedLevelIndex: number;
  headline: string;
  explanation: string;
  buttonLabel: string;
}

function computeBoardPixels(): number {
  if (typeof window === 'undefined') return 384;
  // On Chromecast / Android TV (1728x972 scaled stage), make the track board big and bold!
  if (isTVMode() || (typeof document !== 'undefined' && document.documentElement.classList.contains('tv-mode'))) {
    return 560;
  }
  const w = window.innerWidth || 1024;
  const h = window.innerHeight || 768;
  if (isMobileMode()) {
    if (w >= h) {
      return Math.max(240, Math.min(360, h - 110, w - 260));
    }
    return Math.max(256, Math.min(396, w - 28));
  }
  const maxByW = Math.floor(w * 0.88);
  const maxByH = Math.max(260, h - 295);
  const cap = w >= 1200 && h >= 820 ? 500 : 396;
  return Math.max(256, Math.min(cap, maxByW, maxByH));
}

function cloneRotations(rotations: Rotation[][]): Rotation[][] {
  return rotations.map((row) => [...row]);
}

function headingDegreesBetween(
  fromCell: [number, number],
  toCell: [number, number]
): number {
  const dr = toCell[0] - fromCell[0];
  const dc = toCell[1] - fromCell[1];
  if (dc === 1) return 0; // East
  if (dr === 1) return 90; // South
  if (dc === -1) return 180; // West
  if (dr === -1) return -90; // North
  return 0;
}

function portToHeadingDegrees(rot: Rotation): number {
  // 'start' rotation: 0=N, 90=E, 180=S, 270=W -> locomotive faces East at 0 deg
  switch (rot) {
    case 0:
      return -90;
    case 90:
      return 0;
    case 180:
      return 90;
    case 270:
      return 180;
  }
}

/**
 * Custom Top-Down Inline SVG Tile Renderer (iOS 9.3.5 + Chromecast WebView friendly).
 */
function TrackTileSvg({
  cell,
  isConnected,
  isHinted,
  isBreakPoint,
}: {
  cell: TrackCell;
  isConnected: boolean;
  isHinted: boolean;
  isBreakPoint: boolean;
}) {
  const isEven = (cell.row + cell.col) % 2 === 0;
  const grassFill = isEven ? '#56c967' : '#4bbd5c';
  const grassAccent = isEven ? '#3fa950' : '#389c48';
  const isWater = cell.type === 'pond' || cell.type === 'bridge';

  // Rail colors: gleaming silver normally, glowing warm gold when powered from Start Station!
  const railOuter = isConnected ? '#d97706' : '#475569';
  const railMain = isConnected ? '#fde047' : '#cbd5e1';
  const railShine = isConnected ? '#fefce8' : '#f8fafc';
  const rotatable = isTileRotatable(cell);

  return (
    <svg
      viewBox="0 0 100 100"
      width="100%"
      height="100%"
      aria-hidden="true"
      style={{ display: 'block', borderRadius: '8px' }}
    >
      {/* 1. Terrain Base: Sparkling Blue River/Pond or Lush Meadow Grass */}
      {isWater ? (
        <g>
          <rect x="0" y="0" width="100" height="100" fill="#0284c7" />
          <rect x="3" y="3" width="94" height="94" rx="6" fill="#0ea5e9" />
          {/* Sparkling water ripples */}
          <path
            d="M 12 24 Q 26 18 40 24 T 68 24 M 22 54 Q 38 48 54 54 T 86 54 M 14 80 Q 30 74 46 80 T 78 80"
            fill="none"
            stroke="#bae6fd"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.7"
          />
          {cell.type === 'pond' && (
            <g>
              {/* Floating Lilypads & Lotus */}
              <circle cx="32" cy="36" r="13" fill="#22c55e" stroke="#15803d" strokeWidth="2" />
              <path d="M 32 36 L 45 32 L 43 41 Z" fill="#0ea5e9" />
              <circle cx="70" cy="68" r="11" fill="#4ade80" stroke="#15803d" strokeWidth="2" />
              <circle cx="30" cy="34" r="4.5" fill="#f472b6" stroke="#fbcfe8" strokeWidth="1.5" />
              {/* Cute little yellow rubber-ducky / pond duck */}
              <ellipse cx="66" cy="34" rx="8" ry="5.5" fill="#fde047" stroke="#ca8a04" strokeWidth="1.5" />
              <circle cx="72" cy="29" r="4.5" fill="#fde047" stroke="#ca8a04" strokeWidth="1.5" />
              <polygon points="76,28 81,30 76,32" fill="#f97316" />
              <circle cx="73" cy="28" r="1.1" fill="#0f172a" />
            </g>
          )}
        </g>
      ) : (
        <g>
          <rect x="0" y="0" width="100" height="100" fill={grassFill} />
          {/* Tiny meadow grass blades */}
          <path
            d="M 16 20 l -3 -6 M 19 20 l 2 -7 M 82 24 l -2 -6 M 85 24 l 3 -5 M 18 84 l -2 -5 M 80 82 l 2 -6"
            stroke={grassAccent}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* 2. Scenic Obstacles: Pine Trees & Mountain Boulders */}
      {cell.type === 'tree' && (
        <g>
          {/* Back right pine tree */}
          <ellipse cx="66" cy="74" rx="15" ry="6" fill="rgba(0,0,0,0.18)" />
          <rect x="62" y="60" width="8" height="14" rx="2" fill="#78350f" />
          <polygon points="66,22 46,50 86,50" fill="#15803d" stroke="#14532d" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="66,34 44,63 88,63" fill="#16a34a" stroke="#14532d" strokeWidth="2" strokeLinejoin="round" />
          {/* Front left pine tree */}
          <ellipse cx="36" cy="82" rx="18" ry="7" fill="rgba(0,0,0,0.22)" />
          <rect x="31" y="66" width="10" height="16" rx="2" fill="#78350f" />
          <polygon points="36,18 14,48 58,48" fill="#16a34a" stroke="#14532d" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="36,32 12,62 60,62" fill="#22c55e" stroke="#15803d" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="36,46 15,71 57,71" fill="#4ade80" stroke="#15803d" strokeWidth="2" strokeLinejoin="round" />
        </g>
      )}

      {cell.type === 'rock' && (
        <g>
          <ellipse cx="50" cy="78" rx="33" ry="10" fill="rgba(0,0,0,0.22)" />
          {/* Main boulder */}
          <path
            d="M 18 74 L 24 42 L 46 24 L 74 34 L 84 68 L 70 78 L 26 78 Z"
            fill="#64748b"
            stroke="#334155"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Sunlit facets */}
          <polygon points="27,44 46,27 68,36 54,52 30,54" fill="#94a3b8" />
          <polygon points="46,27 68,36 60,42 44,36" fill="#cbd5e1" />
          {/* Smaller front pebble */}
          <ellipse cx="68" cy="72" rx="14" ry="10" fill="#475569" stroke="#1e293b" strokeWidth="2.5" />
          <ellipse cx="66" cy="69" rx="8" ry="5" fill="#94a3b8" />
        </g>
      )}

      {/* 3. Straight & River Bridge Track Pieces */}
      {(cell.type === 'straight' || cell.type === 'bridge') && (
        <g transform={`rotate(${cell.rotation} 50 50)`}>
          {cell.type === 'bridge' ? (
            <g>
              {/* Stone bridge abutments at banks */}
              <rect x="18" y="0" width="64" height="9" fill="#94a3b8" stroke="#475569" strokeWidth="2" />
              <rect x="18" y="91" width="64" height="9" fill="#94a3b8" stroke="#475569" strokeWidth="2" />
              {/* Wooden bridge deck over blue water */}
              <rect x="22" y="4" width="56" height="92" fill="#b45309" stroke="#78350f" strokeWidth="2" />
              {/* Timber side railings */}
              <rect x="20" y="0" width="6" height="100" fill="#92400e" stroke="#451a03" strokeWidth="1.5" />
              <rect x="74" y="0" width="6" height="100" fill="#92400e" stroke="#451a03" strokeWidth="1.5" />
            </g>
          ) : (
            /* Crushed gravel track ballast */
            <rect x="29" y="0" width="42" height="100" fill="#64748b" opacity="0.88" />
          )}

          {/* Powered Golden Aura */}
          {isConnected && (
            <rect x="31" y="0" width="38" height="100" fill="#facc15" opacity="0.28" />
          )}

          {/* 5 Wooden Railroad Sleepers / Ties */}
          {[10, 30, 50, 70, 90].map((ty) => (
            <rect
              key={ty}
              x="25"
              y={ty - 4}
              width="50"
              height="8"
              rx="2"
              fill="#78350f"
              stroke="#451a03"
              strokeWidth="1.5"
            />
          ))}

          {/* Gleaming Twin Rails (x = 38 and x = 62) */}
          <line x1="38" y1="0" x2="38" y2="100" stroke={railOuter} strokeWidth="7" />
          <line x1="62" y1="0" x2="62" y2="100" stroke={railOuter} strokeWidth="7" />
          <line x1="38" y1="0" x2="38" y2="100" stroke={railMain} strokeWidth="4.5" />
          <line x1="62" y1="0" x2="62" y2="100" stroke={railMain} strokeWidth="4.5" />
          <line x1="37.5" y1="0" x2="37.5" y2="100" stroke={railShine} strokeWidth="1.4" />
          <line x1="61.5" y1="0" x2="61.5" y2="100" stroke={railShine} strokeWidth="1.4" />
        </g>
      )}

      {/* 4. 90° Curved Track Piece (0° connects North [y=0] and East [x=100] around corner (100,0)) */}
      {cell.type === 'curve' && (
        <g transform={`rotate(${cell.rotation} 50 50)`}>
          {/* Gravel Ballast Arc */}
          <path
            d="M 50 0 A 50 50 0 0 0 100 50"
            fill="none"
            stroke="#64748b"
            strokeWidth="42"
            opacity="0.88"
          />
          {isConnected && (
            <path
              d="M 50 0 A 50 50 0 0 0 100 50"
              fill="none"
              stroke="#facc15"
              strokeWidth="36"
              opacity="0.28"
            />
          )}

          {/* 5 Radial Wooden Railroad Ties around (100, 0) */}
          {[167, 151, 135, 119, 103].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const x1 = 100 + 26 * Math.cos(rad);
            const y1 = 0 + 26 * Math.sin(rad);
            const x2 = 100 + 74 * Math.cos(rad);
            const y2 = 0 + 74 * Math.sin(rad);
            return (
              <g key={deg}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#451a03"
                  strokeWidth="9.5"
                  strokeLinecap="round"
                />
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#78350f"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {/* Inner & Outer Twin Curved Steel/Gold Rails */}
          <path d="M 62 0 A 38 38 0 0 0 100 38" fill="none" stroke={railOuter} strokeWidth="7" />
          <path d="M 38 0 A 62 62 0 0 0 100 62" fill="none" stroke={railOuter} strokeWidth="7" />
          <path d="M 62 0 A 38 38 0 0 0 100 38" fill="none" stroke={railMain} strokeWidth="4.5" />
          <path d="M 38 0 A 62 62 0 0 0 100 62" fill="none" stroke={railMain} strokeWidth="4.5" />
          <path d="M 62 0 A 38 38 0 0 0 100 38" fill="none" stroke={railShine} strokeWidth="1.4" />
          <path d="M 38 0 A 62 62 0 0 0 100 62" fill="none" stroke={railShine} strokeWidth="1.4" />
        </g>
      )}

      {/* 5. Fixed Red-Roofed Start Train Station */}
      {cell.type === 'start' && (
        <g>
          {/* Outgoing Powered Stub Track */}
          <g transform={`rotate(${cell.rotation} 50 50)`}>
            <rect x="29" y="0" width="42" height="54" fill="#64748b" />
            <rect x="31" y="0" width="38" height="54" fill="#facc15" opacity="0.3" />
            {[10, 26, 42].map((ty) => (
              <rect
                key={ty}
                x="25"
                y={ty - 4}
                width="50"
                height="8"
                rx="2"
                fill="#78350f"
                stroke="#451a03"
                strokeWidth="1.5"
              />
            ))}
            <line x1="38" y1="0" x2="38" y2="52" stroke="#d97706" strokeWidth="7" />
            <line x1="62" y1="0" x2="62" y2="52" stroke="#d97706" strokeWidth="7" />
            <line x1="38" y1="0" x2="38" y2="52" stroke="#fde047" strokeWidth="4.5" />
            <line x1="62" y1="0" x2="62" y2="52" stroke="#fde047" strokeWidth="4.5" />
          </g>

          {/* Red-Roofed Station House */}
          <rect
            x="14"
            y="24"
            width="72"
            height="54"
            rx="10"
            fill="#fef3c7"
            stroke="#78350f"
            strokeWidth="3"
          />
          {/* Shingled Red Station Roof */}
          <rect
            x="10"
            y="18"
            width="80"
            height="42"
            rx="9"
            fill="#dc2626"
            stroke="#7f1d1d"
            strokeWidth="3"
          />
          <line x1="14" y1="39" x2="86" y2="39" stroke="#991b1b" strokeWidth="3" />
          {/* Golden Station Clock */}
          <circle cx="50" cy="39" r="11" fill="#fef9c3" stroke="#b45309" strokeWidth="2.5" />
          <line x1="50" y1="39" x2="50" y2="32" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
          <line x1="50" y1="39" x2="55" y2="39" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
          {/* Upright START Pill */}
          <rect x="18" y="68" width="64" height="22" rx="8" fill="#15803d" stroke="#fff" strokeWidth="2" />
          <text
            x="50"
            y="83"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="13"
            fontWeight="900"
            fontFamily="sans-serif"
          >
            START
          </text>
        </g>
      )}

      {/* 6. Fixed Checkered Finish Flag Depot */}
      {cell.type === 'end' && (
        <g>
          {/* Incoming Stub Track */}
          <g transform={`rotate(${cell.rotation} 50 50)`}>
            <rect x="29" y="0" width="42" height="54" fill="#64748b" />
            {isConnected && (
              <rect x="31" y="0" width="38" height="54" fill="#facc15" opacity="0.32" />
            )}
            {[10, 26, 42].map((ty) => (
              <rect
                key={ty}
                x="25"
                y={ty - 4}
                width="50"
                height="8"
                rx="2"
                fill="#78350f"
                stroke="#451a03"
                strokeWidth="1.5"
              />
            ))}
            <line x1="38" y1="0" x2="38" y2="52" stroke={railOuter} strokeWidth="7" />
            <line x1="62" y1="0" x2="62" y2="52" stroke={railOuter} strokeWidth="7" />
            <line x1="38" y1="0" x2="38" y2="52" stroke={railMain} strokeWidth="4.5" />
            <line x1="62" y1="0" x2="62" y2="52" stroke={railMain} strokeWidth="4.5" />
          </g>

          {/* Checkered Finish Depot Canopy */}
          <rect
            x="12"
            y="20"
            width="76"
            height="46"
            rx="9"
            fill="#1e293b"
            stroke="#facc15"
            strokeWidth="3"
          />
          {/* Checkerboard Racing Banner */}
          {[0, 1, 2, 3, 4, 5].map((colIdx) => (
            <g key={colIdx}>
              <rect
                x={17 + colIdx * 11}
                y={25}
                width="11"
                height="10"
                fill={colIdx % 2 === 0 ? '#ffffff' : '#0f172a'}
              />
              <rect
                x={17 + colIdx * 11}
                y={35}
                width="11"
                height="10"
                fill={colIdx % 2 === 1 ? '#ffffff' : '#0f172a'}
              />
            </g>
          ))}
          {/* Gold Star Badge */}
          <polygon
            points="50,46 53,53 61,53 55,58 57,65 50,61 43,65 45,58 39,53 47,53"
            fill="#fde047"
            stroke="#92400e"
            strokeWidth="1.2"
          />
          {/* Upright FINISH Pill */}
          <rect x="16" y="68" width="68" height="22" rx="8" fill="#b45309" stroke="#fde047" strokeWidth="2" />
          <text
            x="50"
            y="83"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="13"
            fontWeight="900"
            fontFamily="sans-serif"
          >
            FINISH
          </text>
        </g>
      )}

      {/* 7. Subtle Corner Rotate Badge on Rotatable Track Pieces */}
      {rotatable && (
        <g opacity="0.88">
          <circle cx="85" cy="15" r="10" fill="rgba(15, 23, 42, 0.72)" stroke="#e2e8f0" strokeWidth="1.5" />
          <text
            x="85"
            y="19.5"
            textAnchor="middle"
            fill="#f8fafc"
            fontSize="13"
            fontWeight="900"
            fontFamily="sans-serif"
          >
            ↻
          </text>
        </g>
      )}

      {/* 8. Breakpoint Spark / Hint Highlight Ring */}
      {isBreakPoint && !isHinted && rotatable && (
        <rect
          x="3"
          y="3"
          width="94"
          height="94"
          rx="10"
          fill="none"
          stroke="#fb923c"
          strokeWidth="4"
          strokeDasharray="8 6"
        />
      )}

      {isHinted && (
        <rect
          x="3"
          y="3"
          width="94"
          height="94"
          rx="10"
          fill="rgba(34, 197, 94, 0.16)"
          stroke="#fde047"
          strokeWidth="6"
        />
      )}
    </svg>
  );
}

/**
 * Top-Down SVG Red-and-Gold Steam Locomotive with Puffing White Steam Circles!
 * Authored facing East (0°) in a 100×100 viewBox and rotated smoothly along the track.
 */
function SteamLocomotiveSvg({
  headingDeg,
  isDriving,
  puffTick,
}: {
  headingDeg: number;
  isDriving: boolean;
  puffTick: number;
}) {
  const puffOffset = (puffTick % 3) * 6;
  return (
    <svg
      data-testid="steam-locomotive"
      viewBox="0 0 100 100"
      width="100%"
      height="100%"
      aria-hidden="true"
      style={{ display: 'block', overflow: 'visible', pointerEvents: 'none' }}
    >
      <g transform={`rotate(${headingDeg} 50 50)`}>
        {/* Warm Headlight Glow Cone when driving */}
        {isDriving && (
          <polygon
            points="84,42 118,26 118,74 84,58"
            fill="#fef08a"
            opacity="0.45"
          />
        )}

        {/* Side Wheels */}
        <rect x="20" y="22" width="16" height="7" rx="3" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.2" />
        <rect x="44" y="22" width="16" height="7" rx="3" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.2" />
        <rect x="20" y="71" width="16" height="7" rx="3" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.2" />
        <rect x="44" y="71" width="16" height="7" rx="3" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.2" />

        {/* Gold Front Cowcatcher / Pilot */}
        <polygon
          points="76,30 92,50 76,70"
          fill="#facc15"
          stroke="#92400e"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <line x1="78" y1="40" x2="87" y2="50" stroke="#92400e" strokeWidth="2" />
        <line x1="78" y1="60" x2="87" y2="50" stroke="#92400e" strokeWidth="2" />

        {/* Crimson Steam Boiler */}
        <rect
          x="32"
          y="28"
          width="46"
          height="44"
          rx="14"
          fill="#dc2626"
          stroke="#7f1d1d"
          strokeWidth="2.5"
        />
        {/* Boiler Gloss Highlight */}
        <rect x="36" y="33" width="38" height="10" rx="5" fill="#f87171" opacity="0.65" />

        {/* Gleaming Gold Boiler Bands */}
        <rect x="48" y="28" width="5" height="44" fill="#fde047" stroke="#b45309" strokeWidth="1" />
        <rect x="62" y="28" width="5" height="44" fill="#fde047" stroke="#b45309" strokeWidth="1" />

        {/* Engineer Cab (Rear) */}
        <rect
          x="12"
          y="24"
          width="26"
          height="52"
          rx="7"
          fill="#b91c1c"
          stroke="#fde047"
          strokeWidth="2.5"
        />
        <rect x="17" y="29" width="16" height="9" rx="3" fill="#bae6fd" />
        <rect x="17" y="62" width="16" height="9" rx="3" fill="#bae6fd" />

        {/* Brass Steam Dome */}
        <circle cx="55" cy="50" r="6.5" fill="#fde047" stroke="#92400e" strokeWidth="2" />

        {/* Front Smokestack */}
        <circle cx="70" cy="50" r="7.5" fill="#1e293b" stroke="#fde047" strokeWidth="2.5" />
        <circle cx="70" cy="50" r="3.5" fill="#0f172a" />

        {/* Front Brass Headlamp */}
        <circle cx="80" cy="50" r="4" fill="#fef9c3" stroke="#ca8a04" strokeWidth="1.5" />

        {/* Puffing White Steam Circles! */}
        {isDriving ? (
          <g>
            <circle
              cx={68 - puffOffset}
              cy={50 - puffOffset * 0.35}
              r="7.5"
              fill="#ffffff"
              opacity="0.92"
            />
            <circle
              cx={54 - puffOffset * 1.1}
              cy={45 + (puffTick % 2 === 0 ? -3 : 3)}
              r="10"
              fill="#f8fafc"
              opacity="0.82"
            />
            <circle
              cx={38 - puffOffset * 1.2}
              cy={53 + (puffTick % 2 === 0 ? 4 : -4)}
              r="12"
              fill="#ffffff"
              opacity="0.65"
            />
          </g>
        ) : (
          <circle cx="70" cy="46" r="5" fill="#ffffff" opacity="0.75" />
        )}
      </g>
    </svg>
  );
}

export default function TrackBuilder({ profile, theme, onExit, onComplete }: MiniAppProps) {
  const levelStoreKey = `rlw.trackBuilder.${profile.id}`;
  const doneStoreKey = `rlw.trackBuilder.done.${profile.id}`;
  const [levelIndex, setLevelIndex] = useState(() => {
    const saved = getGameLevel(levelStoreKey);
    return Math.max(0, Math.min(TRACK_BUILDER_LEVELS.length - 1, saved));
  });
  const currentLevel = TRACK_BUILDER_LEVELS[levelIndex] || TRACK_BUILDER_LEVELS[0];

  // Persist current level so Rowan always continues where he left off
  useEffect(() => {
    setGameLevel(levelStoreKey, levelIndex);
  }, [levelIndex, levelStoreKey]);

  const [rotations, setRotations] = useState<Rotation[][]>(() =>
    cloneRotations(currentLevel.startRotations)
  );
  const [history, setHistory] = useState<Rotation[][][]>([]);
  const [moveCount, setMoveCount] = useState(0);
  const [hintsUsedThisLevel, setHintsUsedThisLevel] = useState(0);
  const [resetsThisLevel, setResetsThisLevel] = useState(0);

  const [activeHint, setActiveHint] = useState<TrackHint | null>(null);
  const [showWhyBox, setShowWhyBox] = useState(false);
  const [commentary, setCommentary] = useState('');

  // Train victory animation & win state
  const [won, setWon] = useState(false);
  const [trainDriving, setTrainDriving] = useState(false);
  const [showWinOverlay, setShowWinOverlay] = useState(false);
  const [trainStepIdx, setTrainStepIdx] = useState(0);
  const [evaluation, setEvaluation] = useState<TrackSolveEvaluation | null>(null);

  const [showLevelModal, setShowLevelModal] = useState(false);
  const [modalTierFilter, setModalTierFilter] = useState<'All' | TrackDifficulty>('All');
  const [completedLevels, setCompletedLevels] = useState<Set<number>>(() => {
    try {
      const raw = localStorage.getItem(doneStoreKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return new Set(parsed.map(Number));
      }
    } catch {
      // ignore storage errors
    }
    return new Set();
  });
  const [boardPx, setBoardPx] = useState<number>(() => computeBoardPixels());

  const cellBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const trainTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const companionName = theme.helper.name || 'Conductor';
  const playerName = profile.name || 'Rowan';

  const clearTrainTimer = useCallback(() => {
    if (trainTimerRef.current) {
      clearInterval(trainTimerRef.current);
      trainTimerRef.current = null;
    }
  }, []);

  // Responsive board pixel calculation (avoids CSS min() for iOS 9.3.5 Safari compatibility)
  useEffect(() => {
    const onResize = () => setBoardPx(computeBoardPixels());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Greeting on mount
  useEffect(() => {
    stopSpeaking();
    const welcome = isTVMode()
      ? `All aboard Track Builder, ${playerName}! Tap or press OK on the tracks to connect the Start Station to the Finish Flag!`
      : `All aboard Track Builder, ${playerName}! Tap the tracks to spin them and connect Start to Finish!`;
    setCommentary(welcome);
    void speak(welcome);
    return () => {
      stopSpeaking();
      clearTrainTimer();
    };
  }, [playerName, clearTrainTimer]);

  // Hardware Back closes Levels modal first before exiting game
  useBackHandler(
    useCallback(() => {
      if (showLevelModal) {
        setShowLevelModal(false);
        return true;
      }
      return false;
    }, [showLevelModal]),
    showLevelModal
  );

  // Load any level cleanly
  const loadLevel = useCallback(
    (idx: number) => {
      clearTrainTimer();
      const lvl = TRACK_BUILDER_LEVELS[idx] || TRACK_BUILDER_LEVELS[0];
      setLevelIndex(idx);
      setRotations(cloneRotations(lvl.startRotations));
      setHistory([]);
      setMoveCount(0);
      setHintsUsedThisLevel(0);
      setResetsThisLevel(0);
      setActiveHint(null);
      setShowWhyBox(false);
      setWon(false);
      setTrainDriving(false);
      setShowWinOverlay(false);
      setTrainStepIdx(0);
      setEvaluation(null);

      const msg = `${lvl.title} (${lvl.difficulty}). Rotate the rails so the golden track reaches the Finish Depot!`;
      setCommentary(msg);
      void speak(msg);
    },
    [clearTrainTimer]
  );

  // Live grid & path connectivity trace
  const liveGrid = useMemo(
    () => applyRotations(currentLevel, rotations),
    [currentLevel, rotations]
  );

  const pathTrace = useMemo(() => traceTrackPath(liveGrid), [liveGrid]);

  const connectedSet = useMemo(() => {
    const s = new Set<string>();
    for (const [r, c] of pathTrace.connectedCells) {
      s.add(`${r},${c}`);
    }
    return s;
  }, [pathTrace.connectedCells]);

  // Trigger win & cell-by-cell locomotive run when track connects Start -> Finish!
  const triggerVictorySequence = useCallback(
    (finalPath: [number, number][], finalMoves: number) => {
      sfx.chest();
      setWon(true);
      setActiveHint(null);
      setShowWhyBox(false);
      setCompletedLevels((prev) => {
        const next = new Set([...prev, currentLevel.id]);
        try {
          localStorage.setItem(doneStoreKey, JSON.stringify([...next]));
        } catch {
          // ignore
        }
        return next;
      });
      setGameLevel(levelStoreKey, Math.min(TRACK_BUILDER_LEVELS.length - 1, levelIndex + 1));
      awardStars(profile.id, 5);

      // Adaptive Difficulty Evaluation
      const optMoves = Math.max(1, currentLevel.minMoves);
      const manyExtraRotations = finalMoves >= Math.max(optMoves * 2, optMoves + 5);
      const struggling = manyExtraRotations || hintsUsedThisLevel > 0 || resetsThisLevel > 0;
      const mastered =
        !struggling &&
        finalMoves <= optMoves + 2 &&
        hintsUsedThisLevel === 0 &&
        resetsThisLevel === 0;

      let targetIndex = (levelIndex + 1) % TRACK_BUILDER_LEVELS.length;
      let headline = 'All Aboard! Track Connected! 🚂🎉';
      let explanation = `Your steam train rode the golden rails to the Finish Depot in ${finalMoves} rotations!`;
      let buttonLabel = 'Next Track ▶';

      if (struggling) {
        const sameTier = TRACK_BUILDER_LEVELS.map((lvl, idx) => ({ lvl, idx })).filter(
          ({ lvl, idx }) => lvl.difficulty === currentLevel.difficulty && idx !== levelIndex
        );
        const nextUnfinished = sameTier.find(({ lvl }) => !completedLevels.has(lvl.id));
        if (nextUnfinished) {
          targetIndex = nextUnfinished.idx;
        } else if (sameTier.length > 0) {
          targetIndex = sameTier[0].idx;
        } else {
          targetIndex = levelIndex;
        }

        headline = 'Great Effort & Perseverance! 🌟';
        explanation = `Awesome stick-to-it rail building! Let's practice one more ${currentLevel.difficulty} railroad to master these curves!`;
        buttonLabel = 'Practice Similar Track ▶';

        const msg = `Choo-choo! Great effort, ${playerName}! Watch the steam train roll to the Finish Depot! +5 Stars!`;
        setCommentary(msg);
        void speak(msg);
      } else if (mastered) {
        targetIndex = Math.min(TRACK_BUILDER_LEVELS.length - 1, levelIndex + 1);
        headline = 'Master Engineer Unlocked! 🏆';
        explanation = `Super sharp engineering! Connected in just ${finalMoves} rotations (optimal is ${optMoves}) with zero hints!`;
        buttonLabel = 'Next Track ▶';

        const msg = `Choo-choo! Master Engineer ${playerName}! Watch the express locomotive zoom down your golden track! +5 Stars!`;
        setCommentary(msg);
        void speak(msg);
      } else {
        targetIndex = Math.min(TRACK_BUILDER_LEVELS.length - 1, levelIndex + 1);
        const msg = `Choo-choo! Track complete, ${playerName}! Here comes the steam locomotive! +5 Stars!`;
        setCommentary(msg);
        void speak(msg);
      }

      setEvaluation({
        isMastered: mastered,
        isStruggling: struggling,
        recommendedLevelIndex: targetIndex,
        headline,
        explanation,
        buttonLabel,
      });

      // Animate locomotive smoothly cell-by-cell from Start (index 0) to Finish (last index)
      setTrainDriving(true);
      setTrainStepIdx(0);
      clearTrainTimer();

      let step = 0;
      const maxStep = Math.max(1, finalPath.length - 1);
      trainTimerRef.current = setInterval(() => {
        step += 1;
        if (step <= maxStep) {
          setTrainStepIdx(step);
          sfx.tap();
        } else {
          clearTrainTimer();
          setTrainDriving(false);
          setShowWinOverlay(true);
          sfx.good();
        }
      }, 175);
    },
    [
      currentLevel,
      levelIndex,
      hintsUsedThisLevel,
      resetsThisLevel,
      completedLevels,
      profile.id,
      playerName,
      clearTrainTimer,
    ]
  );

  // Apply a rotation update to cell (r, c)
  const applyCellRotation = useCallback(
    (r: number, c: number, newRot: Rotation) => {
      if (won || trainDriving) return;
      const cell = liveGrid[r]?.[c];
      if (!cell || !isTileRotatable(cell)) return;

      sfx.tap();
      setHistory((prev) => [...prev, cloneRotations(rotations)]);

      const updatedRotations = cloneRotations(rotations);
      updatedRotations[r][c] = newRot;
      const nextMoves = moveCount + 1;

      setRotations(updatedRotations);
      setMoveCount(nextMoves);
      setActiveHint(null);
      setShowWhyBox(false);

      const nextGrid = applyRotations(currentLevel, updatedRotations);
      const nextTrace = traceTrackPath(nextGrid);

      if (nextTrace.isComplete) {
        triggerVictorySequence(nextTrace.connectedCells, nextMoves);
      } else if (nextTrace.connectedCells.length > pathTrace.connectedCells.length) {
        sfx.good();
        setCommentary(
          `✨ Golden rails powered ${nextTrace.connectedCells.length} tiles! Keep connecting toward the Finish Flag!`
        );
      }
    },
    [
      won,
      trainDriving,
      liveGrid,
      rotations,
      moveCount,
      currentLevel,
      pathTrace.connectedCells.length,
      triggerVictorySequence,
    ]
  );

  const handleTileClick = useCallback(
    (cell: TrackCell) => {
      if (won || trainDriving || !isTileRotatable(cell)) return;
      const nextRot = rotateTileClockwise(cell);
      applyCellRotation(cell.row, cell.col, nextRot);
    },
    [won, trainDriving, applyCellRotation]
  );

  // Difficulty pill switcher
  const handleSelectDifficulty = useCallback(
    (tier: TrackDifficulty) => {
      const tierLevels = TRACK_BUILDER_LEVELS.map((lvl, idx) => ({ lvl, idx })).filter(
        ({ lvl }) => lvl.difficulty === tier
      );
      if (tierLevels.length === 0) return;
      const nextUnfinished = tierLevels.find(({ lvl }) => !completedLevels.has(lvl.id));
      const targetIdx = nextUnfinished ? nextUnfinished.idx : tierLevels[0].idx;
      sfx.tap();
      loadLevel(targetIdx);
    },
    [completedLevels, loadLevel]
  );

  // Hint button: highlights first unaligned path tile & focuses it for TV D-pad!
  const handleAskHint = useCallback(() => {
    if (won || trainDriving) return;
    sfx.star();
    setHintsUsedThisLevel((c) => c + 1);

    const hint = getTrackHint(currentLevel, rotations);
    if (!hint) return;

    setActiveHint(hint);
    setShowWhyBox(false);
    setCommentary(`💡 ${hint.hintText}`);
    void speak(hint.hintText);

    const refKey = `${hint.row},${hint.col}`;
    requestAnimationFrame(() => {
      cellBtnRefs.current[refKey]?.focus();
    });
  }, [won, trainDriving, currentLevel, rotations]);

  // "Why?" explanation button
  const handleAskWhy = useCallback(() => {
    if (won || trainDriving) return;
    sfx.star();

    const hint = activeHint ?? getTrackHint(currentLevel, rotations);
    if (!hint) return;

    if (!activeHint) {
      setHintsUsedThisLevel((c) => c + 1);
      setActiveHint(hint);
    }
    setShowWhyBox(true);
    setCommentary(`❓ ${hint.whyText}`);
    void speak(hint.whyText);

    const refKey = `${hint.row},${hint.col}`;
    requestAnimationFrame(() => {
      cellBtnRefs.current[refKey]?.focus();
    });
  }, [won, trainDriving, activeHint, currentLevel, rotations]);

  // "Fix 1 Tile" helper: rotates the hinted (or first broken) tile into place!
  const handleFixOneTile = useCallback(() => {
    if (won || trainDriving) return;
    const hint = activeHint ?? getTrackHint(currentLevel, rotations);
    if (!hint) return;

    setHintsUsedThisLevel((c) => c + 1);
    applyCellRotation(hint.row, hint.col, hint.targetRotation);
  }, [won, trainDriving, activeHint, currentLevel, rotations, applyCellRotation]);

  // Undo last rotation
  const handleUndo = useCallback(() => {
    if (history.length === 0 || won || trainDriving) return;
    sfx.soft();
    const prevRot = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setRotations(prevRot);
    setMoveCount((m) => Math.max(0, m - 1));
    setActiveHint(null);
    setShowWhyBox(false);
  }, [history, won, trainDriving]);

  // Reset level
  const handleReset = useCallback(() => {
    if (trainDriving) return;
    clearTrainTimer();
    sfx.soft();
    setResetsThisLevel((c) => c + 1);
    setRotations(cloneRotations(currentLevel.startRotations));
    setHistory([]);
    setMoveCount(0);
    setActiveHint(null);
    setShowWhyBox(false);
    setWon(false);
    setShowWinOverlay(false);
    setTrainStepIdx(0);
    const msg = 'Track reset! Ready to build a fresh railway!';
    setCommentary(msg);
    void speak(msg);
  }, [trainDriving, clearTrainTimer, currentLevel.startRotations]);

  // Compute Steam Locomotive cell coordinate & heading angle
  const locomotiveState = useMemo(() => {
    const path = pathTrace.connectedCells;
    if (path.length === 0) return null;

    const clampedIdx = won
      ? Math.min(trainStepIdx, path.length - 1)
      : 0;

    const [r, c] = path[clampedIdx];
    let heading = 0;

    if (clampedIdx < path.length - 1) {
      heading = headingDegreesBetween(path[clampedIdx], path[clampedIdx + 1]);
    } else if (clampedIdx > 0) {
      heading = headingDegreesBetween(path[clampedIdx - 1], path[clampedIdx]);
    } else {
      const startCell = liveGrid[r]?.[c];
      heading = startCell ? portToHeadingDegrees(startCell.rotation) : 0;
    }

    return { row: r, col: c, heading };
  }, [pathTrace.connectedCells, won, trainStepIdx, liveGrid]);

  const gridSize = currentLevel.size;

  return (
    <div
      className={`screen track-builder-screen theme-${theme.id}`}
      style={{ maxWidth: '980px', margin: '0 auto', width: '100%', padding: '6px 12px' }}
    >
      {/* Top Navigation Header */}
      <header className="topbar" style={{ width: '100%', marginBottom: '6px' }}>
        <button className="back" onClick={onExit} aria-label="Back to Island">
          ⬅
        </button>

        <div style={{ flex: 1, textAlign: 'left' }}>
          <h2
            style={{
              margin: 0,
              fontSize: '21px',
              fontWeight: 800,
              color: '#fff',
              textShadow: '0 2px 4px rgba(0,0,0,0.4)',
            }}
          >
            🚂 Track Builder
          </h2>
          <span style={{ fontSize: '13px', opacity: 0.92, color: '#fef08a' }}>
            {currentLevel.title} · {currentLevel.difficulty} ({gridSize}×{gridSize})
          </span>
        </div>

        <div className="row align-center gap-8">
          <button
            type="button"
            className="chip-btn"
            style={{ padding: '6px 14px', fontSize: '13px' }}
            onClick={() => {
              sfx.tap();
              setModalTierFilter('All');
              setShowLevelModal(true);
            }}
          >
            📋 Levels ({levelIndex + 1}/{TRACK_BUILDER_LEVELS.length})
          </button>
          <span
            className="badge-pill"
            style={{
              background: 'rgba(0,0,0,0.35)',
              color: '#fff',
              fontSize: '15px',
              padding: '4px 14px',
              borderRadius: '20px',
              fontWeight: 800,
            }}
          >
            ⭐ {profile.stars || 0}
          </span>
        </div>
      </header>

      {/* 1-Tap Difficulty Tier Pills */}
      <div
        className="row justify-center align-center gap-8"
        style={{ flexWrap: 'wrap', margin: '0 auto 8px', width: '100%', maxWidth: '780px' }}
        role="group"
        aria-label="Difficulty levels"
      >
        {TRACK_DIFFICULTIES.map((tier) => {
          const tierLevels = TRACK_BUILDER_LEVELS.filter((lvl) => lvl.difficulty === tier.key);
          const doneCount = tierLevels.filter((lvl) => completedLevels.has(lvl.id)).length;
          const isActive = currentLevel.difficulty === tier.key;
          return (
            <button
              key={tier.key}
              type="button"
              className="chip-btn"
              onClick={() => handleSelectDifficulty(tier.key)}
              aria-pressed={isActive}
              aria-label={`${tier.badge} ${tier.label}`}
              style={{
                padding: '4px 13px',
                fontSize: '13px',
                fontWeight: 800,
                borderRadius: '20px',
                background: isActive ? tier.color : 'rgba(15, 23, 42, 0.58)',
                color: isActive ? '#0f172a' : '#f8fafc',
                border: isActive ? '2px solid #ffffff' : `2px solid ${tier.color}`,
                boxShadow: isActive ? '0 4px 12px rgba(0, 0, 0, 0.3)' : 'none',
                minHeight: '32px',
              }}
            >
              {tier.badge} {tier.label}{' '}
              <span style={{ opacity: isActive ? 0.85 : 0.75, fontSize: '11px' }}>
                ({doneCount}/{tierLevels.length})
              </span>
            </button>
          );
        })}
      </div>

      {/* Companion Dialogue + Hint / Why? / Fix 1 Tile Bar */}
      <div
        style={{
          width: '100%',
          maxWidth: '760px',
          padding: '10px 16px',
          margin: '0 auto 10px',
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          background: 'rgba(255, 255, 255, 0.96)',
          borderRadius: '20px',
          border: '3px solid #f59e0b',
          boxShadow: '0 6px 18px rgba(0,0,0,0.24)',
          color: '#0f172a',
        }}
      >
        <HelperAvatar theme={theme} size={48} mood={won ? 'cheer' : 'talking'} />

        <div style={{ flex: 1, minWidth: '210px', textAlign: 'left' }}>
          <div className="row align-center gap-8" style={{ flexWrap: 'wrap' }}>
            <b style={{ fontSize: '15px', color: '#b45309' }}>{companionName}</b>
            <span
              className="badge-pill"
              style={{
                fontSize: '11px',
                fontWeight: 700,
                background: '#fef3c7',
                color: '#92400e',
                border: '1px solid #fde68a',
              }}
            >
              Rotations: {moveCount}
            </span>
            <span
              className="badge-pill"
              style={{
                fontSize: '11px',
                fontWeight: 700,
                background: won ? '#dcfce7' : '#fffbeb',
                color: won ? '#166534' : '#b45309',
                border: won ? '1px solid #86efac' : '1px solid #fde68a',
              }}
            >
              {won
                ? '🚂 All Aboard!'
                : `⚡ Powered: ${pathTrace.connectedCells.length}/${currentLevel.solutionPath.length}`}
            </span>
          </div>

          <p style={{ margin: '3px 0 0', fontSize: '14px', fontWeight: 600, color: '#1e293b' }}>
            {commentary}
          </p>

          {showWhyBox && activeHint && (
            <div
              data-testid="why-explanation-box"
              style={{
                marginTop: '6px',
                padding: '6px 10px',
                background: '#eff6ff',
                borderLeft: '4px solid #3b82f6',
                borderRadius: '10px',
                fontSize: '13px',
                color: '#1e40af',
                fontWeight: 600,
                lineHeight: 1.35,
              }}
            >
              ❓ <b>Why?</b> {activeHint.whyText}
            </div>
          )}
        </div>

        {/* Help Action Buttons */}
        <div className="row gap-6" style={{ flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn"
            style={{ padding: '6px 11px', fontSize: '13px', borderRadius: '15px' }}
            onClick={handleAskHint}
            disabled={won || trainDriving}
          >
            💡 Hint
          </button>
          <button
            type="button"
            className="btn"
            style={{
              padding: '6px 11px',
              fontSize: '13px',
              borderRadius: '15px',
              background: showWhyBox ? '#dbeafe' : undefined,
              borderColor: showWhyBox ? '#93c5fd' : undefined,
            }}
            onClick={handleAskWhy}
            disabled={won || trainDriving}
          >
            ❓ Why?
          </button>
          <button
            type="button"
            className="btn primary"
            style={{ padding: '6px 11px', fontSize: '13px', borderRadius: '15px' }}
            onClick={handleFixOneTile}
            disabled={won || trainDriving}
          >
            ▶ Fix 1 Tile
          </button>
        </div>
      </div>

      {/* Wooden Toy Train Table Grid Board (Absolute % cells for iOS 9.3.5 Safari + TV focus) */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '10px',
        }}
      >
        <div
          id="track-builder-board"
          style={{
            position: 'relative',
            width: `${boardPx}px`,
            height: `${boardPx}px`,
            background: '#4bbd5c',
            borderRadius: '20px',
            border: '7px solid #78350f',
            boxShadow:
              '0 0 0 3px #b45309, inset 0 3px 10px rgba(0,0,0,0.35), 0 12px 26px rgba(0,0,0,0.38)',
            overflow: 'visible',
          }}
        >
          {liveGrid.map((rowCells) =>
            rowCells.map((cell) => {
              const r = cell.row;
              const c = cell.col;
              const key = `${r},${c}`;
              const rotatable = isTileRotatable(cell);
              const isConnected = connectedSet.has(key);
              const isHinted = activeHint?.row === r && activeHint?.col === c;
              const isBreakPoint =
                pathTrace.breakPoint?.row === r && pathTrace.breakPoint?.col === c;

              const cellStyle: CSSProperties = {
                position: 'absolute',
                top: `${(r / gridSize) * 100}%`,
                left: `${(c / gridSize) * 100}%`,
                width: `${(1 / gridSize) * 100}%`,
                height: `${(1 / gridSize) * 100}%`,
                padding: '2px',
                boxSizing: 'border-box',
              };

              if (rotatable) {
                return (
                  <div key={key} style={cellStyle}>
                    <button
                      ref={(el) => {
                        cellBtnRefs.current[key] = el;
                      }}
                      type="button"
                      className={`option-tile track-cell-btn ${isConnected ? 'powered' : ''} ${
                        isHinted ? 'hinted' : ''
                      }`}
                      aria-label={`Row ${r + 1} Column ${c + 1} ${cell.type} track ${cell.rotation} degrees${
                        isConnected ? ', connected' : ''
                      }${isHinted ? ', hinted' : ''}`}
                      onClick={() => handleTileClick(cell)}
                      disabled={won || trainDriving}
                      style={{
                        width: '100%',
                        height: '100%',
                        padding: 0,
                        margin: 0,
                        borderRadius: '10px',
                        border: isHinted
                          ? '3px solid #fde047'
                          : isConnected
                          ? '2px solid #f59e0b'
                          : '2px solid rgba(15, 23, 42, 0.25)',
                        background: 'transparent',
                        overflow: 'hidden',
                        cursor: won ? 'default' : 'pointer',
                        display: 'block',
                        boxShadow: isConnected
                          ? '0 0 10px rgba(250, 204, 21, 0.55)'
                          : '0 2px 4px rgba(0,0,0,0.18)',
                      }}
                    >
                      <TrackTileSvg
                        cell={cell}
                        isConnected={isConnected}
                        isHinted={isHinted}
                        isBreakPoint={isBreakPoint}
                      />
                    </button>
                  </div>
                );
              }

              return (
                <div
                  key={key}
                  style={{
                    ...cellStyle,
                    pointerEvents: 'none',
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      borderRadius: '10px',
                      overflow: 'hidden',
                      border:
                        cell.type === 'start' || cell.type === 'end'
                          ? '2px solid #fde047'
                          : '1px solid rgba(15, 23, 42, 0.12)',
                    }}
                  >
                    <TrackTileSvg
                      cell={cell}
                      isConnected={isConnected}
                      isHinted={false}
                      isBreakPoint={isBreakPoint}
                    />
                  </div>
                </div>
              );
            })
          )}

          {/* Animated Top-Down SVG Steam Locomotive Layer */}
          {locomotiveState && (
            <div
              data-testid="locomotive-wrapper"
              style={{
                position: 'absolute',
                left: `${(locomotiveState.col / gridSize) * 100}%`,
                top: `${(locomotiveState.row / gridSize) * 100}%`,
                width: `${(1 / gridSize) * 100}%`,
                height: `${(1 / gridSize) * 100}%`,
                transition: trainDriving ? 'left 0.17s linear, top 0.17s linear' : 'none',
                WebkitTransition: trainDriving ? 'left 0.17s linear, top 0.17s linear' : 'none',
                zIndex: 35,
                pointerEvents: 'none',
                opacity: won ? 1 : 0.9,
                transform: won ? 'scale(1.04)' : 'scale(0.68)',
                WebkitTransform: won ? 'scale(1.04)' : 'scale(0.68)',
              }}
            >
              <SteamLocomotiveSvg
                headingDeg={locomotiveState.heading}
                isDriving={trainDriving || won}
                puffTick={trainStepIdx}
              />
            </div>
          )}
        </div>
      </div>

      {/* Bottom Action Controls: Undo, Reset, Levels */}
      <div className="row justify-center gap-10" style={{ flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn"
          style={{ padding: '8px 18px', fontSize: '15px', borderRadius: '20px' }}
          onClick={handleUndo}
          disabled={history.length === 0 || won || trainDriving}
        >
          ↩ Undo
        </button>
        <button
          type="button"
          className="btn"
          style={{ padding: '8px 18px', fontSize: '15px', borderRadius: '20px' }}
          onClick={handleReset}
          disabled={trainDriving}
        >
          ↺ Reset
        </button>
        <button
          type="button"
          className="btn"
          style={{ padding: '8px 18px', fontSize: '15px', borderRadius: '20px' }}
          onClick={() => {
            sfx.tap();
            setShowLevelModal(true);
          }}
        >
          🗂️ Choose Level
        </button>
      </div>

      {/* CELEBRATION WIN OVERLAY (Opens once Steam Locomotive arrives at Finish Depot!) */}
      {showWinOverlay && won && (
        <div className="overlay" style={{ zIndex: 100 }}>
          <Confetti />
          <div
            className="card"
            style={{
              maxWidth: '480px',
              padding: '26px',
              textAlign: 'center',
              background: 'linear-gradient(145deg, #ffffff, #fef3c7)',
              borderRadius: '30px',
              border: evaluation?.isStruggling ? '5px solid #38bdf8' : '5px solid #facc15',
              boxShadow: '0 20px 40px rgba(0,0,0,0.42)',
              color: '#0f172a',
            }}
          >
            <div style={{ fontSize: '52px', marginBottom: '6px' }}>
              {evaluation?.isMastered ? '🏆🚂💨' : evaluation?.isStruggling ? '🌟🚂🛤️' : '🚂💨🏁'}
            </div>
            <h1 style={{ fontSize: '25px', margin: '0 0 8px', color: '#b45309' }}>
              {evaluation?.headline || 'All Aboard! Track Connected!'}
            </h1>
            <p style={{ fontSize: '15px', margin: '0 0 14px', color: '#334155' }}>
              {evaluation?.explanation ||
                `Your steam train chugged all the way to the Finish Depot in ${moveCount} rotations!`}
            </p>

            {evaluation?.isStruggling && (
              <div
                style={{
                  background: '#e0f2fe',
                  border: '2px solid #38bdf8',
                  borderRadius: '16px',
                  padding: '8px 14px',
                  marginBottom: '14px',
                  fontSize: '13px',
                  color: '#0369a1',
                  fontWeight: 700,
                }}
              >
                🔄 <b>Adaptive Practice:</b> Recommending a peer <b>{currentLevel.difficulty}</b>{' '}
                track to build confidence!
              </div>
            )}

            {evaluation?.isMastered && (
              <div
                style={{
                  background: '#fef08a',
                  border: '2px solid #eab308',
                  borderRadius: '16px',
                  padding: '8px 14px',
                  marginBottom: '14px',
                  fontSize: '13px',
                  color: '#854d0e',
                  fontWeight: 700,
                }}
              >
                ⭐ <b>Clean Mastery:</b> Optimal railway engineering! Ready to advance!
              </div>
            )}

            <div
              style={{
                display: 'inline-block',
                background: '#fef08a',
                color: '#854d0e',
                fontWeight: 800,
                padding: '6px 16px',
                borderRadius: '20px',
                marginBottom: '18px',
              }}
            >
              ⭐ +5 Stars Earned! ⭐
            </div>

            <div className="row justify-center gap-10" style={{ flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn primary big"
                data-autofocus
                style={{ padding: '12px 24px', fontSize: '17px', borderRadius: '24px' }}
                onClick={() =>
                  loadLevel(
                    evaluation
                      ? evaluation.recommendedLevelIndex
                      : (levelIndex + 1) % TRACK_BUILDER_LEVELS.length
                  )
                }
              >
                {evaluation?.buttonLabel || 'Next Track ▶'}
              </button>
              <button
                type="button"
                className="btn"
                style={{ padding: '12px 18px', fontSize: '15px', borderRadius: '24px' }}
                onClick={() => loadLevel(levelIndex)}
              >
                ↺ Replay
              </button>
              <button
                type="button"
                className="btn"
                style={{ padding: '12px 18px', fontSize: '15px', borderRadius: '24px' }}
                onClick={() => {
                  setShowWinOverlay(false);
                  setShowLevelModal(true);
                }}
              >
                📋 Levels
              </button>
              <button
                type="button"
                className="btn"
                style={{ padding: '12px 18px', fontSize: '15px', borderRadius: '24px' }}
                onClick={() => (onComplete ? onComplete({ correct: 1, total: 1 }) : onExit())}
              >
                🗺️ Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 24-LEVEL SELECTOR MODAL */}
      {showLevelModal && (
        <div
          className="overlay"
          style={{ zIndex: 90 }}
          onClick={() => setShowLevelModal(false)}
        >
          <div
            className="card"
            style={{
              maxWidth: '560px',
              maxHeight: '84vh',
              overflowY: 'auto',
              padding: '22px',
              borderRadius: '26px',
              background: '#1e293b',
              color: '#f8fafc',
              border: '3px solid #64748b',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="row justify-between align-center"
              style={{ width: '100%', marginBottom: '12px' }}
            >
              <h2 style={{ margin: 0, fontSize: '21px', color: '#facc15' }}>
                📋 Choose a Railroad Level ({TRACK_BUILDER_LEVELS.length} Levels)
              </h2>
              <button
                type="button"
                className="btn mini"
                onClick={() => setShowLevelModal(false)}
                style={{ padding: '4px 10px', fontSize: '16px' }}
              >
                ✕
              </button>
            </div>

            {/* Tier Filter Tabs */}
            <div
              className="row justify-center gap-6"
              style={{ flexWrap: 'wrap', width: '100%', marginBottom: '14px' }}
            >
              <button
                type="button"
                className="chip-btn"
                onClick={() => setModalTierFilter('All')}
                style={{
                  padding: '5px 12px',
                  fontSize: '12px',
                  fontWeight: 800,
                  borderRadius: '16px',
                  minHeight: '32px',
                  background: modalTierFilter === 'All' ? '#facc15' : '#334155',
                  color: modalTierFilter === 'All' ? '#0f172a' : '#e2e8f0',
                  border:
                    modalTierFilter === 'All'
                      ? '2px solid #fff'
                      : '1px solid rgba(255,255,255,0.2)',
                }}
              >
                All ({TRACK_BUILDER_LEVELS.length})
              </button>
              {TRACK_DIFFICULTIES.map((tier) => {
                const active = modalTierFilter === tier.key;
                const count = TRACK_BUILDER_LEVELS.filter((l) => l.difficulty === tier.key).length;
                return (
                  <button
                    key={tier.key}
                    type="button"
                    className="chip-btn"
                    onClick={() => setModalTierFilter(tier.key)}
                    style={{
                      padding: '5px 12px',
                      fontSize: '12px',
                      fontWeight: 800,
                      borderRadius: '16px',
                      minHeight: '32px',
                      background: active ? tier.color : '#334155',
                      color: active ? '#0f172a' : '#e2e8f0',
                      border: active ? '2px solid #fff' : `1px solid ${tier.color}`,
                    }}
                  >
                    {tier.badge} {tier.label} ({count})
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
              {TRACK_DIFFICULTIES.filter(
                (t) => modalTierFilter === 'All' || modalTierFilter === t.key
              ).map((tier) => {
                const tierLevels = TRACK_BUILDER_LEVELS.filter(
                  (lvl) => lvl.difficulty === tier.key
                );
                if (tierLevels.length === 0) return null;

                return (
                  <div key={tier.key} style={{ textAlign: 'left' }}>
                    <div
                      style={{
                        fontSize: '13px',
                        fontWeight: 800,
                        color: tier.color,
                        marginBottom: '8px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.7px',
                      }}
                    >
                      {tier.badge} {tier.label} ({tier.range})
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '8px',
                      }}
                    >
                      {tierLevels.map((lvl) => {
                        const isDone = completedLevels.has(lvl.id);
                        const isCurrent = currentLevel.id === lvl.id;
                        return (
                          <button
                            key={lvl.id}
                            type="button"
                            className="btn"
                            aria-label={`Level #${lvl.id}, ${lvl.size}x${lvl.size}`}
                            onClick={() => {
                              const idx = TRACK_BUILDER_LEVELS.findIndex(
                                (item) => item.id === lvl.id
                              );
                              loadLevel(idx);
                              setShowLevelModal(false);
                            }}
                            style={{
                              width: '102px',
                              padding: '8px 6px',
                              borderRadius: '15px',
                              fontSize: '13px',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              background: isCurrent ? '#facc15' : isDone ? '#1e3a5f' : '#334155',
                              color: isCurrent ? '#1e293b' : '#f8fafc',
                              border: isCurrent
                                ? '2px solid #fff'
                                : '1px solid rgba(255,255,255,0.2)',
                            }}
                          >
                            <span style={{ fontWeight: 800 }}>#{lvl.id}</span>
                            <span style={{ fontSize: '11px', opacity: 0.85 }}>
                              {lvl.size}×{lvl.size} · {lvl.rotatableCount} pcs
                            </span>
                            {isDone && <span style={{ fontSize: '11px' }}>⭐ Done</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
