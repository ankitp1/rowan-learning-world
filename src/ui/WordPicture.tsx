import type { ReactElement } from 'react';
import { isLegacyDevice } from '../core/legacyDevice';

/**
 * iOS 9.3.5 only supports Unicode 8.0 / Emoji 1.0 (2015).
 * Words in `words.json` that use Unicode 9.0–14.0 emojis (bat, fox, duck, log, kite, etc.)
 * render as blank boxes on iOS 9.3.5.
 *
 * On legacy devices (`isLegacyDevice()`), this component renders crisp, colorful inline SVG
 * illustrations for every post-iOS-9 emoji so 100% of pictures are clearly visible.
 * Modern devices render the native emoji directly with zero overhead.
 */

const LEGACY_SVG_MAP: Record<string, () => ReactElement> = {
  // 🦇 bat
  '🦇': () => (
    <g>
      <path d="M8 52 Q24 22 44 40 Q52 28 60 40 Q80 22 96 52 Q80 48 72 62 Q62 50 52 66 Q42 50 32 62 Q24 48 8 52 Z" fill="#312e81" stroke="#1e1b4b" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="43,36 46,24 50,35" fill="#312e81" />
      <polygon points="61,36 58,24 54,35" fill="#312e81" />
      <circle cx="46" cy="44" r="3" fill="#fde047" />
      <circle cx="58" cy="44" r="3" fill="#fde047" />
    </g>
  ),
  // 🥫 can
  '🥫': () => (
    <g>
      <rect x="24" y="20" width="52" height="64" rx="8" fill="#ef4444" stroke="#991b1b" strokeWidth="3" />
      <ellipse cx="50" cy="20" rx="26" ry="8" fill="#cbd5e1" stroke="#64748b" strokeWidth="2.5" />
      <ellipse cx="50" cy="84" rx="26" ry="7" fill="#dc2626" stroke="#991b1b" strokeWidth="2.5" />
      <rect x="26" y="38" width="48" height="24" fill="#fef08a" />
      <circle cx="50" cy="50" r="8" fill="#ef4444" />
    </g>
  ),
  // 🧢 cap
  '🧢': () => (
    <g>
      <path d="M18 62 C18 32 34 22 52 22 C70 22 80 34 80 62 Z" fill="#2563eb" stroke="#1e3a8a" strokeWidth="3" />
      <path d="M46 58 L92 64 C94 70 86 76 70 76 L20 70 Z" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="50" cy="21" r="4" fill="#facc15" />
    </g>
  ),
  // 🧒 kid
  '🧒': () => (
    <g>
      <circle cx="50" cy="54" r="30" fill="#fed7aa" stroke="#9a3412" strokeWidth="3" />
      <path d="M20 50 C20 22 80 22 80 50 C70 36 30 36 20 50 Z" fill="#78350f" />
      <circle cx="38" cy="54" r="4" fill="#1e293b" />
      <circle cx="62" cy="54" r="4" fill="#1e293b" />
      <path d="M38 68 Q50 78 62 68" fill="none" stroke="#9a3412" strokeWidth="3.5" strokeLinecap="round" />
    </g>
  ),
  // 🦊 fox
  '🦊': () => (
    <g>
      <polygon points="16,16 38,34 20,48" fill="#ea580c" stroke="#9a3412" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="84,16 62,34 80,48" fill="#ea580c" stroke="#9a3412" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="16,42 84,42 50,86" fill="#f97316" stroke="#9a3412" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="22,52 50,84 38,54" fill="#fff7ed" />
      <polygon points="78,52 50,84 62,54" fill="#fff7ed" />
      <circle cx="38" cy="52" r="4" fill="#1e293b" />
      <circle cx="62" cy="52" r="4" fill="#1e293b" />
      <circle cx="50" cy="78" r="5" fill="#1e293b" />
    </g>
  ),
  // 🪵 log
  '🪵': () => (
    <g>
      <path d="M18 36 L76 36 C86 36 86 72 76 72 L18 72 Z" fill="#92400e" stroke="#451a03" strokeWidth="3" />
      <ellipse cx="22" cy="54" rx="12" ry="18" fill="#fde68a" stroke="#78350f" strokeWidth="3" />
      <ellipse cx="22" cy="54" rx="5" ry="8" fill="none" stroke="#b45309" strokeWidth="2" />
      <path d="M40 46 H72 M44 60 H68" stroke="#451a03" strokeWidth="2.5" strokeLinecap="round" />
    </g>
  ),
  // 🥅 net
  '🥅': () => (
    <g>
      <rect x="14" y="24" width="72" height="54" rx="6" fill="rgba(255,255,255,0.25)" stroke="#ef4444" strokeWidth="5" />
      <path d="M28 24 V78 M42 24 V78 M56 24 V78 M70 24 V78 M14 38 H86 M14 52 H86 M14 66 H86" stroke="#e2e8f0" strokeWidth="2" />
    </g>
  ),
  // 🦵 leg
  '🦵': () => (
    <g>
      <path d="M36 14 L56 14 L52 56 L66 78 C70 84 64 90 54 90 L38 90 C32 90 30 84 34 78 L38 56 Z" fill="#fdba74" stroke="#9a3412" strokeWidth="3" strokeLinejoin="round" />
      <path d="M34 80 H66 V90 H34 Z" fill="#3b82f6" stroke="#1e3a8a" strokeWidth="2.5" />
    </g>
  ),
  // 🩺 vet (stethoscope)
  '🩺': () => (
    <g>
      <path d="M26 18 V44 C26 62 56 62 56 44 V18" fill="none" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
      <path d="M41 58 V74 C41 86 72 86 72 72 V58" fill="none" stroke="#0284c7" strokeWidth="5" strokeLinecap="round" />
      <circle cx="72" cy="54" r="10" fill="#e2e8f0" stroke="#0f172a" strokeWidth="3" />
      <circle cx="26" cy="18" r="5" fill="#ef4444" />
      <circle cx="56" cy="18" r="5" fill="#ef4444" />
    </g>
  ),
  // 🥤 cup
  '🥤': () => (
    <g>
      <line x1="56" y1="8" x2="50" y2="32" stroke="#facc15" strokeWidth="6" strokeLinecap="round" />
      <polygon points="24,28 76,28 68,88 32,88" fill="#ef4444" stroke="#991b1b" strokeWidth="3" strokeLinejoin="round" />
      <rect x="20" y="22" width="60" height="10" rx="5" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2.5" />
      <rect x="29" y="48" width="42" height="16" fill="#ffffff" opacity="0.85" />
    </g>
  ),
  // 🥜 nut (peanut)
  '🥜': () => (
    <g>
      <path d="M36 22 C24 22 20 38 30 48 C22 58 24 82 44 82 C64 82 74 66 64 52 C74 40 68 18 48 18 C42 18 38 20 36 22 Z" fill="#d97706" stroke="#78350f" strokeWidth="3" />
      <circle cx="42" cy="36" r="2.5" fill="#78350f" />
      <circle cx="54" cy="40" r="2.5" fill="#78350f" />
      <circle cx="44" cy="64" r="2.5" fill="#78350f" />
      <circle cx="54" cy="68" r="2.5" fill="#78350f" />
    </g>
  ),
  // 🪓 chop (axe)
  '🪓': () => (
    <g>
      <rect x="44" y="18" width="12" height="72" rx="5" fill="#b45309" stroke="#451a03" strokeWidth="3" />
      <path d="M44 22 L78 14 C84 26 84 42 78 52 L44 44 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="3" strokeLinejoin="round" />
    </g>
  ),
  // 🧰 chest (treasure/tool box)
  '🧰': () => (
    <g>
      <path d="M36 26 V18 H64 V26" fill="none" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
      <rect x="14" y="26" width="72" height="56" rx="10" fill="#dc2626" stroke="#7f1d1d" strokeWidth="3" />
      <line x1="14" y1="48" x2="86" y2="48" stroke="#7f1d1d" strokeWidth="3" />
      <rect x="43" y="42" width="14" height="14" rx="3" fill="#facc15" stroke="#854d0e" strokeWidth="2.5" />
    </g>
  ),
  // 🦋 moth / butterfly
  '🦋': () => (
    <g>
      <ellipse cx="30" cy="40" rx="20" ry="18" fill="#38bdf8" stroke="#0369a1" strokeWidth="3" />
      <ellipse cx="70" cy="40" rx="20" ry="18" fill="#38bdf8" stroke="#0369a1" strokeWidth="3" />
      <ellipse cx="34" cy="66" rx="14" ry="14" fill="#818cf8" stroke="#3730a3" strokeWidth="3" />
      <ellipse cx="66" cy="66" rx="14" ry="14" fill="#818cf8" stroke="#3730a3" strokeWidth="3" />
      <rect x="46" y="24" width="8" height="52" rx="4" fill="#1e293b" />
    </g>
  ),
  // 🦆 duck
  '🦆': () => (
    <g>
      <ellipse cx="52" cy="66" rx="30" ry="18" fill="#fef08a" stroke="#ca8a04" strokeWidth="3" />
      <circle cx="36" cy="36" r="16" fill="#16a34a" stroke="#14532d" strokeWidth="3" />
      <polygon points="20,34 6,40 22,44" fill="#f97316" stroke="#9a3412" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="32" cy="32" r="3" fill="#ffffff" />
      <circle cx="31" cy="32" r="1.5" fill="#0f172a" />
    </g>
  ),
  // 🧦 sock
  '🧦': () => (
    <g>
      <path d="M34 14 H62 V54 L76 68 C82 74 78 86 66 86 H44 C36 86 34 78 34 70 Z" fill="#f43f5e" stroke="#9f1239" strokeWidth="3" strokeLinejoin="round" />
      <rect x="34" y="14" width="28" height="12" fill="#fde047" stroke="#9f1239" strokeWidth="2.5" />
    </g>
  ),
  // 🪨 rock
  '🪨': () => (
    <g>
      <polygon points="16,74 24,38 52,24 80,40 88,74 66,84 30,84" fill="#94a3b8" stroke="#475569" strokeWidth="3.5" strokeLinejoin="round" />
      <polygon points="24,38 52,24 58,52 28,58" fill="#cbd5e1" opacity="0.65" />
    </g>
  ),
  // 🧱 brick
  '🧱': () => (
    <g>
      <rect x="14" y="22" width="72" height="56" rx="6" fill="#dc2626" stroke="#7f1d1d" strokeWidth="3" />
      <line x1="14" y1="40" x2="86" y2="40" stroke="#fef2f2" strokeWidth="3" />
      <line x1="14" y1="58" x2="86" y2="58" stroke="#fef2f2" strokeWidth="3" />
      <line x1="50" y1="22" x2="50" y2="40" stroke="#fef2f2" strokeWidth="3" />
      <line x1="34" y1="40" x2="34" y2="58" stroke="#fef2f2" strokeWidth="3" />
      <line x1="66" y1="40" x2="66" y2="58" stroke="#fef2f2" strokeWidth="3" />
      <line x1="50" y1="58" x2="50" y2="78" stroke="#fef2f2" strokeWidth="3" />
    </g>
  ),
  // 🥁 drum
  '🥁': () => (
    <g>
      <line x1="20" y1="14" x2="48" y2="34" stroke="#fde68a" strokeWidth="5" strokeLinecap="round" />
      <line x1="80" y1="14" x2="52" y2="34" stroke="#fde68a" strokeWidth="5" strokeLinecap="round" />
      <rect x="18" y="34" width="64" height="46" rx="8" fill="#ef4444" stroke="#991b1b" strokeWidth="3" />
      <ellipse cx="50" cy="34" rx="32" ry="10" fill="#f8fafc" stroke="#94a3b8" strokeWidth="3" />
      <path d="M24 44 L36 74 L50 44 L64 74 L76 44" fill="none" stroke="#fde047" strokeWidth="3" />
    </g>
  ),
  // 🛑 stop
  '🛑': () => (
    <g>
      <polygon points="32,12 68,12 88,32 88,68 68,88 32,88 12,68 12,32" fill="#dc2626" stroke="#ffffff" strokeWidth="4" strokeLinejoin="round" />
      <text x="50" y="58" textAnchor="middle" fill="#ffffff" fontSize="24" fontWeight="900" fontFamily="sans-serif">STOP</text>
    </g>
  ),
  // 🛷 sled
  '🛷': () => (
    <g>
      <path d="M16 44 H82 L76 56 H16 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="3" />
      <path d="M12 72 H76 C86 72 90 62 84 54" fill="none" stroke="#cbd5e1" strokeWidth="5" strokeLinecap="round" />
      <line x1="28" y1="56" x2="28" y2="72" stroke="#94a3b8" strokeWidth="4" />
      <line x1="64" y1="56" x2="64" y2="72" stroke="#94a3b8" strokeWidth="4" />
    </g>
  ),
  // 🪺 nest
  '🪺': () => (
    <g>
      <ellipse cx="40" cy="46" rx="10" ry="13" fill="#bae6fd" stroke="#0284c7" strokeWidth="2.5" />
      <ellipse cx="58" cy="46" rx="10" ry="13" fill="#bae6fd" stroke="#0284c7" strokeWidth="2.5" />
      <path d="M14 52 C14 78 86 78 86 52 C70 60 30 60 14 52 Z" fill="#92400e" stroke="#451a03" strokeWidth="3" />
      <path d="M22 62 Q50 70 78 62" fill="none" stroke="#d97706" strokeWidth="3" />
    </g>
  ),
  // 🥛 milk
  '🥛': () => (
    <g>
      <polygon points="24,18 76,18 68,86 32,86" fill="#e0f2fe" stroke="#0284c7" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="27,32 73,32 67,84 33,84" fill="#ffffff" />
    </g>
  ),
  // 🪁 kite
  '🪁': () => (
    <g>
      <polygon points="50,10 80,44 50,76 20,44" fill="#f43f5e" stroke="#9f1239" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="50,10 80,44 50,44" fill="#facc15" />
      <polygon points="50,44 20,44 50,76" fill="#38bdf8" />
      <path d="M50 76 Q62 84 52 94" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  // 🦴 bone
  '🦴': () => (
    <g>
      <rect x="26" y="40" width="48" height="20" fill="#ffffff" stroke="#94a3b8" strokeWidth="3" />
      <circle cx="24" cy="38" r="11" fill="#ffffff" stroke="#94a3b8" strokeWidth="3" />
      <circle cx="24" cy="62" r="11" fill="#ffffff" stroke="#94a3b8" strokeWidth="3" />
      <circle cx="76" cy="38" r="11" fill="#ffffff" stroke="#94a3b8" strokeWidth="3" />
      <circle cx="76" cy="62" r="11" fill="#ffffff" stroke="#94a3b8" strokeWidth="3" />
      <rect x="25" y="42" width="50" height="16" fill="#ffffff" />
    </g>
  ),
  // 🧊 cube (ice cube)
  '🧊': () => (
    <g>
      <polygon points="50,14 84,32 84,68 50,86 16,68 16,32" fill="#7dd3fc" stroke="#0284c7" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="50,14 84,32 50,50 16,32" fill="#e0f2fe" />
      <line x1="50" y1="50" x2="50" y2="86" stroke="#0284c7" strokeWidth="2.5" />
    </g>
  ),
  // 🪿 goose
  '🪿': () => (
    <g>
      <ellipse cx="56" cy="68" rx="28" ry="18" fill="#ffffff" stroke="#94a3b8" strokeWidth="3" />
      <path d="M36 64 C30 46 30 28 38 22 C44 18 50 22 48 30 C44 40 46 54 50 62" fill="#ffffff" stroke="#94a3b8" strokeWidth="3" />
      <polygon points="34,24 18,28 34,32" fill="#f97316" stroke="#c2410c" strokeWidth="2" />
      <circle cx="40" cy="25" r="2.5" fill="#0f172a" />
    </g>
  ),
  // 🦉 owl
  '🦉': () => (
    <g>
      <ellipse cx="50" cy="56" rx="30" ry="32" fill="#a855f7" stroke="#6b21a8" strokeWidth="3" />
      <circle cx="38" cy="48" r="11" fill="#ffffff" stroke="#6b21a8" strokeWidth="2.5" />
      <circle cx="62" cy="48" r="11" fill="#ffffff" stroke="#6b21a8" strokeWidth="2.5" />
      <circle cx="38" cy="48" r="5" fill="#1e293b" />
      <circle cx="62" cy="48" r="5" fill="#1e293b" />
      <polygon points="44,58 56,58 50,68" fill="#f59e0b" />
    </g>
  ),
  // 🦶 foot
  '🦶': () => (
    <g>
      <path d="M34 22 C34 12 64 12 64 30 C64 50 58 64 58 76 C58 86 40 88 36 78 C32 66 34 42 34 22 Z" fill="#fdba74" stroke="#9a3412" strokeWidth="3" />
      <circle cx="36" cy="18" r="6" fill="#fdba74" stroke="#9a3412" strokeWidth="2" />
      <circle cx="48" cy="15" r="5" fill="#fdba74" stroke="#9a3412" strokeWidth="2" />
      <circle cx="58" cy="18" r="4.5" fill="#fdba74" stroke="#9a3412" strokeWidth="2" />
    </g>
  ),
  // 🦷 tooth
  '🦷': () => (
    <g>
      <path d="M24 36 C24 18 42 18 50 26 C58 18 76 18 76 36 C76 54 68 84 60 84 C54 84 54 66 50 66 C46 66 46 84 40 84 C32 84 24 54 24 36 Z" fill="#ffffff" stroke="#94a3b8" strokeWidth="3.5" strokeLinejoin="round" />
    </g>
  ),
  // 🦌 deer
  '🦌': () => (
    <g>
      <path d="M32 34 L22 14 M26 22 L16 20 M68 34 L78 14 M74 22 L84 20" stroke="#78350f" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="50" cy="56" rx="22" ry="26" fill="#b45309" stroke="#78350f" strokeWidth="3" />
      <circle cx="41" cy="50" r="3.5" fill="#1e293b" />
      <circle cx="59" cy="50" r="3.5" fill="#1e293b" />
      <ellipse cx="50" cy="68" rx="7" ry="5" fill="#1e293b" />
    </g>
  ),
};

export function WordPicture({
  emoji,
  size = 112,
  label,
}: {
  emoji?: string;
  size?: number;
  label?: string;
}) {
  if (!emoji) return null;

  if (isLegacyDevice() && LEGACY_SVG_MAP[emoji]) {
    const Art = LEGACY_SVG_MAP[emoji];
    return (
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        role="img"
        aria-label={label || 'picture'}
        style={{ display: 'inline-block', verticalAlign: 'middle' }}
      >
        <Art />
      </svg>
    );
  }

  return <>{emoji}</>;
}
