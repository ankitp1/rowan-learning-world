export type Dir = 'N' | 'E' | 'S' | 'W';

export const DIRS: Dir[] = ['N', 'E', 'S', 'W'];
export const STEP: Record<Dir, [number, number]> = {
  N: [0, -1],
  E: [1, 0],
  S: [0, 1],
  W: [-1, 0],
};

export type QuestTier =
  | 'Advanced'
  | 'Master'
  | 'Grandmaster'
  | 'Mythic'
  | 'Titan'
  | 'Cosmic'
  | 'Immortal'
  | 'Prismatic'
  | 'Eclipse'
  | 'Celestial';

export interface QuestWorldTheme {
  tier: QuestTier;
  worldName: string;
  badge: string;
  accent: string;
  wallFill: string;
  wallStroke: string;
  floorA: string;
  floorB: string;
  bgTint: string;
  mechanicsLabel: string;
}

export const QUEST_WORLDS: QuestWorldTheme[] = [
  {
    tier: 'Advanced',
    worldName: 'Frost Palace',
    badge: '❄️',
    accent: '#38bdf8',
    wallFill: '#1e4a7a',
    wallStroke: '#4ea1e8',
    floorA: '#0d1f36',
    floorB: '#112742',
    bgTint: '#081526',
    mechanicsLabel: '11×11–13×13 Ice, Switches & Jewel Keys',
  },
  {
    tier: 'Master',
    worldName: 'Star Citadel',
    badge: '🌌',
    accent: '#c084fc',
    wallFill: '#3b1d6b',
    wallStroke: '#9333ea',
    floorA: '#130b29',
    floorB: '#1a1036',
    bgTint: '#0b061a',
    mechanicsLabel: '11×11–13×13 Multi-Color Keys & Twin Portals',
  },
  {
    tier: 'Grandmaster',
    worldName: 'Dragon Peak',
    badge: '🐉',
    accent: '#f97316',
    wallFill: '#7c2d12',
    wallStroke: '#ea580c',
    floorA: '#1c0f0a',
    floorB: '#26140d',
    bgTint: '#120905',
    mechanicsLabel: '13×13 & 15×15 3–4 Key Dragon Labyrinths',
  },
  {
    tier: 'Mythic',
    worldName: 'Mythic Labyrinth',
    badge: '👑',
    accent: '#eab308',
    wallFill: '#422006',
    wallStroke: '#ca8a04',
    floorA: '#161108',
    floorB: '#1f180b',
    bgTint: '#0d0a04',
    mechanicsLabel: '15×15 4-Key & Twin Portal Gauntlets',
  },
  {
    tier: 'Titan',
    worldName: 'Atlantis Depths',
    badge: '🌊',
    accent: '#06b6d4',
    wallFill: '#0e4f66',
    wallStroke: '#22d3ee',
    floorA: '#081f29',
    floorB: '#0c2a38',
    bgTint: '#04131a',
    mechanicsLabel: '15×15 Deep Ocean 4-Key & Switch Vaults',
  },
  {
    tier: 'Cosmic',
    worldName: 'Nebula Vault',
    badge: '☄️',
    accent: '#ec4899',
    wallFill: '#5b1848',
    wallStroke: '#f472b6',
    floorA: '#1a0918',
    floorB: '#260e23',
    bgTint: '#10050f',
    mechanicsLabel: '17×17 Giant Cosmic 4–5 Key Labyrinths',
  },
  {
    tier: 'Immortal',
    worldName: 'Olympus Summit',
    badge: '⚡',
    accent: '#fde047',
    wallFill: '#3f3f0a',
    wallStroke: '#facc15',
    floorA: '#171709',
    floorB: '#21210e',
    bgTint: '#0e0e04',
    mechanicsLabel: '17×17 Olympus 5-Key & Sky-Ice Gauntlets',
  },
  {
    tier: 'Prismatic',
    worldName: 'Rainbow Prism',
    badge: '💎',
    accent: '#34d399',
    wallFill: '#065f46',
    wallStroke: '#34d399',
    floorA: '#071f1a',
    floorB: '#0c2b24',
    bgTint: '#041410',
    mechanicsLabel: '17×17 5–6 Rainbow Gemstone Key Vaults',
  },
  {
    tier: 'Eclipse',
    worldName: 'Shadow Fortress',
    badge: '🌙',
    accent: '#a78bfa',
    wallFill: '#312e81',
    wallStroke: '#818cf8',
    floorA: '#0f1026',
    floorB: '#161836',
    bgTint: '#090a1a',
    mechanicsLabel: '17×17–19×19 Triple-Portal & 6-Key Fortresses',
  },
  {
    tier: 'Celestial',
    worldName: 'Supernova Crown',
    badge: '🌟',
    accent: '#fb923c',
    wallFill: '#6b2138',
    wallStroke: '#fb7185',
    floorA: '#1c0c14',
    floorB: '#28111c',
    bgTint: '#12070c',
    mechanicsLabel: '19×19 Ultimate 6-Key Mega-Labyrinths',
  },
];

export interface KeyDefinition {
  bit: number;
  keyChar: string;
  gateChar: string;
  name: string;
  shortName: string;
  gateName: string;
  color: string;
  rim: string;
  gemAccent: string;
}

/**
 * 8 Vivid Named Treasure Keys & Matching Gates!
 * Gold, Ruby, Sapphire, Silver, Orange, Emerald, Amethyst, and Pearl Pink!
 */
export const KEY_DEFS: KeyDefinition[] = [
  {
    bit: 1,
    keyChar: 'k',
    gateChar: 'G',
    name: 'Gold Key',
    shortName: 'Gold',
    gateName: 'Gold Gate',
    color: '#facc15',
    rim: '#854d0e',
    gemAccent: '#fef9c3',
  },
  {
    bit: 2,
    keyChar: 'r',
    gateChar: 'R',
    name: 'Ruby Key',
    shortName: 'Ruby',
    gateName: 'Ruby Gate',
    color: '#fb7185',
    rim: '#881337',
    gemAccent: '#ffe4e6',
  },
  {
    bit: 4,
    keyChar: 'b',
    gateChar: 'B',
    name: 'Sapphire Key',
    shortName: 'Sapphire',
    gateName: 'Sapphire Gate',
    color: '#38bdf8',
    rim: '#1e3a8a',
    gemAccent: '#e0f2fe',
  },
  {
    bit: 8,
    keyChar: 's',
    gateChar: 'V',
    name: 'Silver Key',
    shortName: 'Silver',
    gateName: 'Silver Gate',
    color: '#e2e8f0',
    rim: '#334155',
    gemAccent: '#ffffff',
  },
  {
    bit: 16,
    keyChar: 'o',
    gateChar: 'O',
    name: 'Orange Key',
    shortName: 'Orange',
    gateName: 'Orange Gate',
    color: '#fb923c',
    rim: '#7c2d12',
    gemAccent: '#ffedd5',
  },
  {
    bit: 32,
    keyChar: 'e',
    gateChar: 'M',
    name: 'Emerald Key',
    shortName: 'Emerald',
    gateName: 'Emerald Gate',
    color: '#34d399',
    rim: '#064e3b',
    gemAccent: '#d1fae5',
  },
  {
    bit: 64,
    keyChar: 'a',
    gateChar: 'A',
    name: 'Amethyst Key',
    shortName: 'Amethyst',
    gateName: 'Amethyst Gate',
    color: '#c084fc',
    rim: '#4c1d95',
    gemAccent: '#f3e8ff',
  },
  {
    bit: 128,
    keyChar: 'p',
    gateChar: 'P',
    name: 'Pearl Pink Key',
    shortName: 'Pearl Pink',
    gateName: 'Pearl Pink Gate',
    color: '#f472b6',
    rim: '#831843',
    gemAccent: '#fce7f3',
  },
];

export const KEY_BY_CHAR: Record<string, KeyDefinition> = {};
export const GATE_BY_CHAR: Record<string, KeyDefinition> = {};
export const KEY_BIT: Record<string, number> = {};
export const GATE_BIT: Record<string, number> = {};
export const KEY_NAME: Record<number, string> = {};

for (let i = 0; i < KEY_DEFS.length; i++) {
  const kd = KEY_DEFS[i];
  KEY_BY_CHAR[kd.keyChar] = kd;
  GATE_BY_CHAR[kd.gateChar] = kd;
  KEY_BIT[kd.keyChar] = kd.bit;
  GATE_BIT[kd.gateChar] = kd.bit;
  KEY_NAME[kd.bit] = kd.name;
}

export const PORTAL_META: Record<string, { name: string; fill: string; ring: string; dash: string }> = {
  '1': { name: 'Purple Portal', fill: '#581c87', ring: '#d8b4fe', dash: '#c084fc' },
  '2': { name: 'Cyan Portal', fill: '#164e63', ring: '#67e8f9', dash: '#22d3ee' },
  '3': { name: 'Solar Gold Portal', fill: '#78350f', ring: '#fde68a', dash: '#fbbf24' },
};

export interface QuestLevel {
  id: string;
  number: number; // 1..100 (or 101+ for endless)
  tier: QuestTier;
  title: string;
  challengeTag: string;
  tip: string;
  grid: string[];
  /** Optional: true if generated procedurally via "New Random Maze" */
  isEndless?: boolean;
}

export interface QuestState {
  x: number;
  y: number;
  /** Bitmask across all 8 named keys: 1=Gold, 2=Ruby, 4=Sapphire, 8=Silver, 16=Orange, 32=Emerald, 64=Amethyst, 128=Pearl Pink */
  keys: number;
  /** True when floor switch has been toggled ON */
  bridgeOn: boolean;
  /** Collected bonus gem positions "x,y" */
  gems: string[];
  moves: number;
  won: boolean;
}

export interface StepResult {
  moved: boolean;
  state: QuestState;
  /** Ordered cells visited during this move (len > 1 for ice slide or portal warp) */
  trail: { x: number; y: number }[];
  event?:
    | 'key'
    | 'unlock'
    | 'portal'
    | 'switch'
    | 'gem'
    | 'ice'
    | 'boost'
    | 'win'
    | 'blocked-wall'
    | 'blocked-gate'
    | 'blocked-arrow'
    | 'blocked-chasm';
  message?: string;
}

export const ARROW_DIR: Record<string, Dir> = { '>': 'E', '<': 'W', '^': 'N', v: 'S' };

/**
 * 100 advanced & epic mazes across 10 progressive worlds (early tutorial levels removed for Rowan!).
 * Legend:
 *  # Wall        . Floor       S Start       E Exit Castle
 *  k/G Gold      r/R Ruby      b/B Sapphire  s/V Silver
 *  o/O Orange    e/M Emerald   a/A Amethyst  p/P Pearl Pink
 *  1 Purple Portal   2 Cyan Portal   3 Solar Gold Portal   * Bonus Gem
 *  > < ^ v One-Way Turbo Arrows (enter only in arrow direction)
 *  w Floor Switch (toggles bridgeOn)
 *  = Blue Bridge (open when bridgeOn=true)
 *  - Orange Bridge (open when bridgeOn=false)
 *  ~ Slippery Ice (slides until wall or non-ice tile)
 */
export const QUEST_LEVELS: QuestLevel[] = [
  // =========================================================================
  // WORLD 1: FROST PALACE (Advanced, Levels 1-10)
  // =========================================================================
  {
    id: 'adv-1',
    number: 1,
    tier: 'Advanced',
    title: 'Silver Rink Vault',
    challengeTag: '❄️⚪ Silver & Ruby Keys',
    tip: 'Slide across the frozen palace rink to snag the Silver Key and Ruby Key!',
    grid: [
      '###########',
      '#S.~~~~~#s#',
      '##.#~~~##.#',
      '#r.#~~~#..#',
      '#.##~~~##.#',
      '#R*~~~~~..#',
      '####.###.##',
      '#E.V......#',
      '###########',
    ],
  },
  {
    id: 'adv-2',
    number: 2,
    tier: 'Advanced',
    title: 'Orange Glacier Warp',
    challengeTag: '❄️🟠🌀 Orange + Portal',
    tip: 'Glide across the glacier, warp into the courtyard, and grab the Orange Key!',
    grid: [
      '###########',
      '#S.~~~~1#.#',
      '##.######.#',
      '#..#1..~.o#',
      '#.##.##~#.#',
      '#.*..#E~#.#',
      '####.#O##.#',
      '#....~.~..#',
      '###########',
    ],
  },
  {
    id: 'adv-3',
    number: 3,
    tier: 'Advanced',
    title: 'Emerald Frost Bridge',
    challengeTag: '❄️🟢🔘 Switch + Emerald',
    tip: 'Slide to the switch to raise the frost bridge, then grab the Emerald Key!',
    grid: [
      '###########',
      '#S.~~~.w#*#',
      '##.###.##.#',
      '#..#e=....#',
      '#.##.###.##',
      '#..~~~~~..#',
      '##.###.#.##',
      '#*.....#ME#',
      '###########',
    ],
  },
  {
    id: 'adv-4',
    number: 4,
    tier: 'Advanced',
    title: 'Amethyst Volcano Trial',
    challengeTag: '🟣🟠🔘➡️ Switch + Boost',
    tip: 'Flip the bridge switch, grab the Amethyst and Orange keys, and ride the turbo lane!',
    grid: [
      '###########',
      '#S..-..w..#',
      '###.##.#.##',
      '#a..#..#..#',
      '#.###.###.#',
      '#...>...#o#',
      '###.###.#=#',
      '#E#A#*....#',
      '#O###.#####',
      '#.........#',
      '###########',
    ],
  },
  {
    id: 'adv-5',
    number: 5,
    tier: 'Advanced',
    title: 'Frost Palace Mashup',
    challengeTag: '❄️🔵🔴🌀 All Mechanics',
    tip: 'Combine ice slides, portals, boost arrows, switches, Sapphire, and Ruby keys!',
    grid: [
      '###########',
      '#S.~~~1#w.#',
      '##.#####.##',
      '#b.#1..#..#',
      '##.#.##=#.#',
      '#..>...#r.#',
      '#.####.#.##',
      '#.*..#E#..#',
      '####.#R##.#',
      '#....B....#',
      '###########',
    ],
  },
  // Levels 6-10 in Frost Palace (13×13 curated specs pushed below in tier order!)

  // =========================================================================
  // WORLD 2: STAR CITADEL (Master, Levels 11-20)
  // =========================================================================
  {
    id: 'mas-1',
    number: 11,
    tier: 'Master',
    title: 'Jewel Triad Vault',
    challengeTag: '🟡🔴🔵 Gold, Ruby & Sapphire',
    tip: 'Unlock the Gold Gate to reach the Ruby Key, then find the Sapphire Key!',
    grid: [
      '###########',
      '#S..#r..#E#',
      '###.#G###B#',
      '#k......#.#',
      '#.#####.#.#',
      '#.*...#R#.#',
      '#.###.#b#.#',
      '#.....#...#',
      '###########',
    ],
  },
  {
    id: 'mas-2',
    number: 12,
    tier: 'Master',
    title: 'Silver & Pearl Portals',
    challengeTag: '⚪🩷🌀🌀 Twin Warps',
    tip: 'Chain both purple and cyan portals to collect the Silver and Pearl Pink keys!',
    grid: [
      '###########',
      '#S..#s..#2#',
      '###.###.#.#',
      '#1..#2#.#.#',
      '###.#.#.#.#',
      '#*..#1#p#.#',
      '#.###V###.#',
      '#.....#P.E#',
      '###########',
    ],
  },
  {
    id: 'mas-3',
    number: 13,
    tier: 'Master',
    title: 'Orange & Emerald Bridges',
    challengeTag: '🟠🟢🔘🌉 Flip-Flop Bridges',
    tip: 'Cross the orange bridge, hit the switch, and collect the Orange and Emerald keys!',
    grid: [
      '###########',
      '#S..-..w.*#',
      '###.##.####',
      '#o..#..#e.#',
      '#.###=###.#',
      '#...#.#...#',
      '###.#.#.###',
      '#E.M#O....#',
      '###########',
    ],
  },
  {
    id: 'mas-4',
    number: 14,
    tier: 'Master',
    title: 'Comet Amethyst Track',
    challengeTag: '❄️🟣⚪🌀 Ice + Portals',
    tip: 'Glide along the comet ice tracks and warp to the Amethyst and Silver keys!',
    grid: [
      '###########',
      '#S.~~~.1#*#',
      '##.###.####',
      '#..#1.~~.a#',
      '#.##.###.##',
      '#..~~.~~..#',
      '##.#~~~#.##',
      '#s.#.A.#.E#',
      '##.#.###V##',
      '#.........#',
      '###########',
    ],
  },
  {
    id: 'mas-5',
    number: 15,
    tier: 'Master',
    title: 'Nebula One-Way Loop',
    challengeTag: '➡️🟠🔘 Boost + Switch',
    tip: 'Use the one-way boost arrows to loop around after grabbing the Orange Key!',
    grid: [
      '###########',
      '#S..>...w.#',
      '###.###.#.#',
      '#o..#...v.#',
      '#.###.###.#',
      '#.#*..#...#',
      '#.#.###=###',
      '#...<..O.E#',
      '###########',
    ],
  },
  {
    id: 'mas-6',
    number: 16,
    tier: 'Master',
    title: 'Orbit Control Room',
    challengeTag: '🔘🌀🟢🔴 Emerald & Ruby',
    tip: 'Warp into the bridge control room, flip the switch, and race for Emerald & Ruby!',
    grid: [
      '#############',
      '#S..#1.w.#e*#',
      '###.#####.###',
      '#1..#.......#',
      '#.###=#####.#',
      '#*..#...#r..#',
      '#.###.#.###.#',
      '#.....#M#R.E#',
      '#.#####.#.###',
      '#...........#',
      '#############',
    ],
  },
  {
    id: 'mas-7',
    number: 17,
    tier: 'Master',
    title: 'Meteor Silver Slide',
    challengeTag: '❄️➡️⚪ Ice + Boost',
    tip: 'Combine slippery ice slides with one-way turbo arrows to snag the Silver Key!',
    grid: [
      '#############',
      '#S.~~~.>..s.#',
      '##.###.##.#.#',
      '#..#...#v.#.#',
      '#.##.###.##.#',
      '#.*..~~~....#',
      '####.###.##.#',
      '#E.V.....<..#',
      '#############',
    ],
  },
  {
    id: 'mas-8',
    number: 18,
    tier: 'Master',
    title: 'Four-Jewel Warp Spire',
    challengeTag: '🟡🔴🔵🟣 4 Colored Keys!',
    tip: 'Use both portals to collect Gold, Ruby, Sapphire, and Amethyst keys!',
    grid: [
      '#############',
      '#S..#k..#2.*#',
      '###.#.#.#.###',
      '#1..#2..#r..#',
      '#.###.#.###.#',
      '#a..1.b.#G..#',
      '#.###.###.###',
      '#.......#RBAE',
      '#.#######.###',
      '#...........#',
      '#############',
    ],
  },
  {
    id: 'mas-9',
    number: 19,
    tier: 'Master',
    title: 'Galactic Pearl Fortress',
    challengeTag: '❄️🔘🌀🩷🟠 Pearl & Orange',
    tip: 'Slide across the frozen moat, warp to the switch, and unlock Pearl Pink & Orange gates!',
    grid: [
      '#############',
      '#S.~~~.1#w.*#',
      '##.#####.####',
      '#..#1..#....#',
      '#.##.###=##.#',
      '#p.#..~~..#o#',
      '##.####.###.#',
      '#.*...#P#O.E#',
      '#.#####.###.#',
      '#...........#',
      '#############',
    ],
  },
  {
    id: 'mas-10',
    number: 20,
    tier: 'Master',
    title: 'Star Citadel Finale',
    challengeTag: '⚪🟠🟢🔵 4-Key Citadel',
    tip: 'Silver, Orange, Emerald, and Sapphire keys plus portals, switches, arrows & ice!',
    grid: [
      '#############',
      '#S.~~~1#w..*#',
      '##.#####.####',
      '#s.#1..b....#',
      '##.#.###=##.#',
      '#..>...#o.#e#',
      '#.####.###.##',
      '#.*...VO.MBE#',
      '#.#####.#####',
      '#...........#',
      '#############',
    ],
  },
];

export function worldForTier(tier: QuestTier): QuestWorldTheme {
  return QUEST_WORLDS.find((w) => w.tier === tier) || QUEST_WORLDS[0];
}

export function tileAt(level: QuestLevel, x: number, y: number): string {
  if (y < 0 || y >= level.grid.length) return '#';
  const row = level.grid[y];
  if (x < 0 || x >= row.length) return '#';
  return row[x];
}

export function findTile(level: QuestLevel, ch: string): { x: number; y: number } | null {
  for (let y = 0; y < level.grid.length; y++) {
    const row = level.grid[y];
    for (let x = 0; x < row.length; x++) {
      if (row[x] === ch) return { x, y };
    }
  }
  return null;
}

export function findPortalPartner(
  level: QuestLevel,
  ch: string,
  fromX: number,
  fromY: number
): { x: number; y: number } | null {
  for (let y = 0; y < level.grid.length; y++) {
    const row = level.grid[y];
    for (let x = 0; x < row.length; x++) {
      if (row[x] === ch && (x !== fromX || y !== fromY)) {
        return { x, y };
      }
    }
  }
  return null;
}

export function countGems(level: QuestLevel): number {
  let n = 0;
  for (let y = 0; y < level.grid.length; y++) {
    for (let x = 0; x < level.grid[y].length; x++) {
      if (level.grid[y][x] === '*') n++;
    }
  }
  return n;
}

/** Returns all KeyDefinitions present (as either key or gate) on this level. */
export function keysInLevel(level: QuestLevel): KeyDefinition[] {
  const present: KeyDefinition[] = [];
  for (let i = 0; i < KEY_DEFS.length; i++) {
    const kd = KEY_DEFS[i];
    let found = false;
    for (let y = 0; y < level.grid.length; y++) {
      const row = level.grid[y];
      if (row.indexOf(kd.keyChar) !== -1 || row.indexOf(kd.gateChar) !== -1) {
        found = true;
        break;
      }
    }
    if (found) present.push(kd);
  }
  return present;
}

export function initialQuestState(level: QuestLevel): QuestState {
  const start = findTile(level, 'S') || { x: 1, y: 1 };
  return {
    x: start.x,
    y: start.y,
    keys: 0,
    bridgeOn: false,
    gems: [],
    moves: 0,
    won: false,
  };
}

/** Check if a player can step from (fromX, fromY) into (nx, ny) moving in direction `dir`. */
function canEnter(
  level: QuestLevel,
  nx: number,
  ny: number,
  dir: Dir,
  keys: number,
  bridgeOn: boolean
):
  | { ok: true }
  | {
      ok: false;
      reason: 'blocked-wall' | 'blocked-gate' | 'blocked-arrow' | 'blocked-chasm';
      message: string;
    } {
  const t = tileAt(level, nx, ny);
  if (t === '#') return { ok: false, reason: 'blocked-wall', message: '' };
  if (GATE_BIT[t]) {
    const bit = GATE_BIT[t];
    if ((keys & bit) === 0) {
      return {
        ok: false,
        reason: 'blocked-gate',
        message: `Locked! Grab the ${KEY_NAME[bit]} first!`,
      };
    }
  }
  if (ARROW_DIR[t] && ARROW_DIR[t] !== dir) {
    return {
      ok: false,
      reason: 'blocked-arrow',
      message: 'One-way turbo arrow! You can only enter the way it points.',
    };
  }
  if (t === '=' && !bridgeOn) {
    return {
      ok: false,
      reason: 'blocked-chasm',
      message: 'Bridge is down! Step on the glowing switch first.',
    };
  }
  if (t === '-' && bridgeOn) {
    return {
      ok: false,
      reason: 'blocked-chasm',
      message: 'That orange bridge lowered! Toggle the switch to raise it.',
    };
  }
  return { ok: true };
}

/**
 * Execute one player move in `dir`. Handles all 8 named keys & gates, switches,
 * portals (1, 2, 3), one-way arrows, bonus gems, and slippery ice slides.
 */
export function stepQuest(level: QuestLevel, state: QuestState, dir: Dir): StepResult {
  if (state.won) return { moved: false, state, trail: [] };

  const [dx, dy] = STEP[dir];
  const nx = state.x + dx;
  const ny = state.y + dy;

  const check = canEnter(level, nx, ny, dir, state.keys, state.bridgeOn);
  if (!check.ok) {
    return {
      moved: false,
      state,
      trail: [],
      event: check.reason,
      message: check.message,
    };
  }

  let cx = nx;
  let cy = ny;
  let keys = state.keys;
  let bridgeOn = state.bridgeOn;
  const gems = state.gems.slice();
  let event: StepResult['event'];
  let message: string | undefined;
  const trail: { x: number; y: number }[] = [{ x: cx, y: cy }];

  const applyTileEffects = (tx: number, ty: number) => {
    const ch = tileAt(level, tx, ty);
    if (KEY_BIT[ch] && (keys & KEY_BIT[ch]) === 0) {
      keys = keys | KEY_BIT[ch];
      event = 'key';
      message = `Got the ${KEY_NAME[KEY_BIT[ch]]}!`;
    } else if (GATE_BIT[ch]) {
      const gd = GATE_BY_CHAR[ch];
      event = event || 'unlock';
      message = message || `Unlocked the ${gd ? gd.gateName : 'Gate'}!`;
    } else if (ch === 'w') {
      bridgeOn = !bridgeOn;
      event = 'switch';
      message = bridgeOn ? 'Switch ON! Blue bridges raised!' : 'Switch OFF! Orange bridges raised!';
    } else if (ch === '*') {
      const gk = `${tx},${ty}`;
      if (gems.indexOf(gk) === -1) {
        gems.push(gk);
        event = event || 'gem';
        message = message || 'Bonus Gem collected!';
      }
    } else if (ARROW_DIR[ch]) {
      event = event || 'boost';
    }
  };

  applyTileEffects(cx, cy);

  // Slippery ice sliding: keep moving straight while standing on '~'
  if (tileAt(level, cx, cy) === '~') {
    event = event || 'ice';
    let guard = 0;
    while (tileAt(level, cx, cy) === '~' && guard++ < 30) {
      const sx = cx + dx;
      const sy = cy + dy;
      const nextCheck = canEnter(level, sx, sy, dir, keys, bridgeOn);
      if (!nextCheck.ok) break;
      cx = sx;
      cy = sy;
      trail.push({ x: cx, y: cy });
      applyTileEffects(cx, cy);
      const landed = tileAt(level, cx, cy);
      if (landed === 'E' || PORTAL_META[landed]) break;
    }
  }

  // Magic Portal warp (if landed on '1', '2', or '3')
  const landedTile = tileAt(level, cx, cy);
  if (PORTAL_META[landedTile]) {
    const partner = findPortalPartner(level, landedTile, cx, cy);
    if (partner) {
      cx = partner.x;
      cy = partner.y;
      trail.push({ x: cx, y: cy });
      event = 'portal';
      message = `Whoosh! Warped through the ${PORTAL_META[landedTile].name}!`;
    }
  }

  const won = tileAt(level, cx, cy) === 'E';
  if (won) {
    event = 'win';
    message = 'You reached the Castle!';
  }

  return {
    moved: true,
    state: {
      x: cx,
      y: cy,
      keys,
      bridgeOn,
      gems,
      moves: state.moves + 1,
      won,
    },
    trail,
    event,
    message,
  };
}

export interface SolutionStep {
  dir: Dir;
  x: number;
  y: number;
  trail: { x: number; y: number }[];
}

/**
 * Fast integer-encoded State-Space BFS solver over (x, y, keys, bridgeOn).
 * Supports up to 31×31 boards and all 8 colored key bits cleanly!
 */
export function solveQuest(level: QuestLevel, startState?: QuestState): SolutionStep[] | null {
  const init = startState || initialQuestState(level);
  if (init.won) return [];

  const encode = (s: QuestState): number =>
    (((s.y << 5) | s.x) * 512 + s.keys) * 2 + (s.bridgeOn ? 1 : 0);

  const visited = new Set<number>([encode(init)]);

  interface Node {
    state: QuestState;
    parent: Node | null;
    step: SolutionStep | null;
  }

  const queue: Node[] = [{ state: init, parent: null, step: null }];
  let head = 0;
  let guard = 0;
  const maxStates = 120000;

  while (head < queue.length && guard++ < maxStates) {
    const cur = queue[head++];
    for (let i = 0; i < DIRS.length; i++) {
      const dir = DIRS[i];
      const res = stepQuest(level, cur.state, dir);
      if (!res.moved) continue;
      const key = encode(res.state);
      if (visited.has(key)) continue;
      visited.add(key);
      const nextNode: Node = {
        state: res.state,
        parent: cur,
        step: { dir, x: res.state.x, y: res.state.y, trail: res.trail },
      };
      if (res.state.won) {
        const steps: SolutionStep[] = [];
        let p: Node | null = nextNode;
        while (p && p.step) {
          steps.push(p.step);
          p = p.parent;
        }
        return steps.reverse();
      }
      queue.push(nextNode);
    }
  }
  return null;
}

const KEY_PALETTES: number[][] = [
  [0, 3, 4, 1, 2, 5], // Gold, Silver, Orange, Ruby, Sapphire, Emerald
  [1, 2, 4, 6, 3, 7], // Ruby, Sapphire, Orange, Amethyst, Silver, Pearl Pink
  [3, 5, 0, 7, 1, 2], // Silver, Emerald, Gold, Pearl Pink, Ruby, Sapphire
  [4, 2, 6, 0, 5, 3], // Orange, Sapphire, Amethyst, Gold, Emerald, Silver
  [5, 7, 1, 3, 4, 6], // Emerald, Pearl Pink, Ruby, Silver, Orange, Amethyst
  [6, 0, 3, 2, 7, 4], // Amethyst, Gold, Silver, Sapphire, Pearl Pink, Orange
  [7, 4, 5, 1, 0, 2], // Pearl Pink, Orange, Emerald, Ruby, Gold, Sapphire
  [2, 3, 1, 5, 6, 0], // Sapphire, Silver, Ruby, Emerald, Amethyst, Gold
];

interface HardMazeSpec {
  id: string;
  number: number;
  tier: QuestTier;
  title: string;
  challengeTag: string;
  tip: string;
  size: 13 | 15 | 17 | 19;
  seed: number;
  keysCount: 2 | 3 | 4 | 5 | 6;
  paletteIdx: number;
  portalsCount: 1 | 2 | 3;
  hasSwitch: boolean;
  iceCount: number;
}

const HARD_MAZE_SPECS: HardMazeSpec[] = [
  // World 1 (Advanced — Frost Palace, Levels 6-10, 13×13!)
  { id: 'adv-6', number: 6, tier: 'Advanced', title: 'Silver Frost Courtyard', challengeTag: '❄️⚪🟠 13×13 Silver+Orange', tip: 'Glide through the 13×13 frost halls to collect Silver and Orange keys!', size: 13, seed: 4101, keysCount: 2, paletteIdx: 0, portalsCount: 1, hasSwitch: false, iceCount: 5 },
  { id: 'adv-7', number: 7, tier: 'Advanced', title: 'Emerald Icicle Gate', challengeTag: '❄️🟢🩷🔘 13×13 Switch', tip: 'Hit the frost switch and hunt down the Emerald and Pearl Pink keys!', size: 13, seed: 4209, keysCount: 2, paletteIdx: 4, portalsCount: 1, hasSwitch: true, iceCount: 6 },
  { id: 'adv-8', number: 8, tier: 'Advanced', title: 'Amethyst Glacier Ring', challengeTag: '❄️🟣🔵⚪ 13×13 3-Key', tip: 'Three colorful keys hide in the frozen ring — Amethyst, Gold, and Silver!', size: 13, seed: 4317, keysCount: 3, paletteIdx: 5, portalsCount: 2, hasSwitch: false, iceCount: 6 },
  { id: 'adv-9', number: 9, tier: 'Advanced', title: 'Snowstorm Drawbridge', challengeTag: '❄️🟠🔵🟣🔘 13×13 Bridge', tip: 'Raise the drawbridge and gather Orange, Sapphire, and Amethyst keys!', size: 13, seed: 4425, keysCount: 3, paletteIdx: 3, portalsCount: 2, hasSwitch: true, iceCount: 7 },
  { id: 'adv-10', number: 10, tier: 'Advanced', title: 'Frost King Treasury', challengeTag: '❄️👑 13×13 World 1 Boss', tip: 'Unlock Silver, Emerald, and Gold gates to conquer Frost Palace!', size: 13, seed: 4533, keysCount: 3, paletteIdx: 2, portalsCount: 2, hasSwitch: true, iceCount: 8 },

  // World 3: Dragon Peak (Grandmaster, Levels 21-30)
  { id: 'w6-1', number: 21, tier: 'Grandmaster', title: 'Dragon Gatehouse', challengeTag: '🐉🔴🔵🟠 13×13 3-Key', tip: 'Explore the dragon corridors for Ruby, Sapphire, and Orange keys!', size: 13, seed: 6101, keysCount: 3, paletteIdx: 1, portalsCount: 1, hasSwitch: false, iceCount: 2 },
  { id: 'w6-2', number: 22, tier: 'Grandmaster', title: 'Silver Ember Bridges', challengeTag: '🐉⚪🟡🟠🔘 13×13 Switch', tip: 'Flip the magma switch and find Gold, Silver, and Orange keys!', size: 13, seed: 6209, keysCount: 3, paletteIdx: 0, portalsCount: 1, hasSwitch: true, iceCount: 2 },
  { id: 'w6-3', number: 23, tier: 'Grandmaster', title: 'Wyvern Jewel Warps', challengeTag: '🐉🌀🌀🟢🩷🔴 13×13 Warp', tip: 'Chain purple and cyan portals for Emerald, Pearl Pink, and Ruby keys!', size: 13, seed: 6317, keysCount: 3, paletteIdx: 4, portalsCount: 2, hasSwitch: false, iceCount: 3 },
  { id: 'w6-4', number: 24, tier: 'Grandmaster', title: 'Obsidian 4-Key Vault', challengeTag: '🐉🔑×4 13×13 Four Keys', tip: 'Unlock Orange, Sapphire, Amethyst, and Gold gates deep in the vault!', size: 13, seed: 6425, keysCount: 4, paletteIdx: 3, portalsCount: 2, hasSwitch: false, iceCount: 3 },
  { id: 'w6-5', number: 25, tier: 'Grandmaster', title: 'Frostfire Silver Ridge', challengeTag: '🐉❄️🔘⚪🟢 13×13 Ridge', tip: 'Slide past the icy ridge, hit the switch, and claim 3 shimmering keys!', size: 13, seed: 6533, keysCount: 3, paletteIdx: 2, portalsCount: 2, hasSwitch: true, iceCount: 5 },
  { id: 'w6-6', number: 26, tier: 'Grandmaster', title: 'Twin Spire Cavern', challengeTag: '🐉🌀🔑×4 15×15 Spire', tip: 'Welcome to 15×15! Use both portals to hunt down 4 colorful keys!', size: 15, seed: 6641, keysCount: 4, paletteIdx: 5, portalsCount: 2, hasSwitch: false, iceCount: 4 },
  { id: 'w6-7', number: 27, tier: 'Grandmaster', title: 'Tangerine Lava Crossing', challengeTag: '🐉🟠🩷🟢🔘 15×15 Crossing', tip: 'Find the hidden switch to raise the castle bridge and grab 4 jewel keys!', size: 15, seed: 6749, keysCount: 4, paletteIdx: 6, portalsCount: 2, hasSwitch: true, iceCount: 4 },
  { id: 'w6-8', number: 28, tier: 'Grandmaster', title: 'Cinder Glacier Vault', challengeTag: '🐉❄️🔵⚪🔴🟢 15×15 Ice', tip: 'Navigate the 15×15 glacier maze for Sapphire, Silver, Ruby, and Emerald!', size: 15, seed: 6857, keysCount: 4, paletteIdx: 7, portalsCount: 2, hasSwitch: true, iceCount: 7 },
  { id: 'w6-9', number: 29, tier: 'Grandmaster', title: 'Drake 4-Gate Citadel', challengeTag: '🐉🔑×4🔘 15×15 Citadel', tip: 'Four jewel gates AND a switch bridge guard the Dragon Citadel!', size: 15, seed: 6965, keysCount: 4, paletteIdx: 0, portalsCount: 2, hasSwitch: true, iceCount: 5 },
  { id: 'w6-10', number: 30, tier: 'Grandmaster', title: 'Dragon King Keep', challengeTag: '🐉👑 15×15 Boss Maze', tip: 'Conquer Dragon Peak by unlocking Ruby, Sapphire, Orange, and Amethyst!', size: 15, seed: 7073, keysCount: 4, paletteIdx: 1, portalsCount: 2, hasSwitch: true, iceCount: 6 },

  // World 4: Mythic Labyrinth (Mythic, Levels 31-40, 15×15 4-Key Gauntlets)
  { id: 'w7-1', number: 31, tier: 'Mythic', title: 'Hall of Silver Echoes', challengeTag: '👑⚪🟢🟡🩷 15×15 4-Key', tip: 'Hunt Silver, Emerald, Gold, and Pearl Pink keys in the Hall of Echoes!', size: 15, seed: 8103, keysCount: 4, paletteIdx: 2, portalsCount: 2, hasSwitch: false, iceCount: 4 },
  { id: 'w7-2', number: 32, tier: 'Mythic', title: 'Starlight Switches', challengeTag: '👑🔘🌀🌀 15×15 Switches', tip: 'Warp across chambers to toggle the mythic bridge and grab 4 keys!', size: 15, seed: 8211, keysCount: 4, paletteIdx: 3, portalsCount: 2, hasSwitch: true, iceCount: 5 },
  { id: 'w7-3', number: 33, tier: 'Mythic', title: 'Amethyst Mirror', challengeTag: '👑❄️🟣🟡⚪🔵 15×15 Mirror', tip: 'Slippery crystal corridors paired with twin portals and 4 jewel locks!', size: 15, seed: 8319, keysCount: 4, paletteIdx: 5, portalsCount: 2, hasSwitch: false, iceCount: 8 },
  { id: 'w7-4', number: 34, tier: 'Mythic', title: 'Golden Catacombs', challengeTag: '👑🔑×4🔘 15×15 Vault', tip: 'Deep in the catacombs: 4 treasure keys, 2 portal pairs, and a drawbridge!', size: 15, seed: 8427, keysCount: 4, paletteIdx: 0, portalsCount: 2, hasSwitch: true, iceCount: 5 },
  { id: 'w7-5', number: 35, tier: 'Mythic', title: 'Phoenix Orange Passage', challengeTag: '👑🟠🩷🟢🔴 15×15 Trial', tip: 'Master both ice slides and lava bridges for Pearl Pink, Orange & Emerald!', size: 15, seed: 8535, keysCount: 4, paletteIdx: 6, portalsCount: 2, hasSwitch: true, iceCount: 7 },
  { id: 'w7-6', number: 36, tier: 'Mythic', title: 'Aether Jewel Nexus', challengeTag: '👑🌀🌀🔑×4 15×15 Nexus', tip: 'Use the twin warp nexus to reach 4 locked jewel vaults!', size: 15, seed: 8643, keysCount: 4, paletteIdx: 4, portalsCount: 2, hasSwitch: true, iceCount: 6 },
  { id: 'w7-7', number: 37, tier: 'Mythic', title: 'Titan Bridge Vault', challengeTag: '👑🔘🔑×4 15×15 Titan', tip: 'Every colorful key is tucked in a different wing of the labyrinth!', size: 15, seed: 8751, keysCount: 4, paletteIdx: 7, portalsCount: 2, hasSwitch: true, iceCount: 5 },
  { id: 'w7-8', number: 38, tier: 'Mythic', title: 'Glacier Jewel Crown', challengeTag: '👑❄️❄️🔑×4 15×15 Ice', tip: 'Watch your footing on the frozen mythic floors while gathering 4 keys!', size: 15, seed: 8859, keysCount: 4, paletteIdx: 1, portalsCount: 2, hasSwitch: true, iceCount: 9 },
  { id: 'w7-9', number: 39, tier: 'Mythic', title: 'Five-Key Mythic Trial', challengeTag: '👑🔑×5 15×15 Five Keys!', tip: 'First 5-Key Challenge! Collect Gold, Silver, Orange, Ruby & Sapphire!', size: 15, seed: 8967, keysCount: 5, paletteIdx: 0, portalsCount: 2, hasSwitch: true, iceCount: 7 },
  { id: 'w7-10', number: 40, tier: 'Mythic', title: 'Rowan’s Mythic Crown', challengeTag: '👑🏆 5-Key Mythic Boss', tip: 'Conquer 5 jewel gates, twin portals, ice, and switch in the Mythic Finale!', size: 15, seed: 9075, keysCount: 5, paletteIdx: 2, portalsCount: 2, hasSwitch: true, iceCount: 8 },

  // World 5: Atlantis Depths (Titan, Levels 41-50, 15×15 Deep Ocean 4-5 Key Vaults)
  { id: 'w8-1', number: 41, tier: 'Titan', title: 'Sunken Pearl Archway', challengeTag: '🌊🩷🟠🟢🔴 15×15 Ocean', tip: 'Dive into Atlantis! Hunt Pearl Pink, Orange, Emerald, and Ruby keys!', size: 15, seed: 10103, keysCount: 4, paletteIdx: 6, portalsCount: 2, hasSwitch: false, iceCount: 5 },
  { id: 'w8-2', number: 42, tier: 'Titan', title: 'Coral Switchboard', challengeTag: '🌊🔘🌀🌀🔑×4 15×15 Coral', tip: 'Flip the ocean switch to raise the coral bridge across the abyss!', size: 15, seed: 10211, keysCount: 4, paletteIdx: 7, portalsCount: 2, hasSwitch: true, iceCount: 5 },
  { id: 'w8-3', number: 43, tier: 'Titan', title: 'Abyssal Whirlpool', challengeTag: '🌊🌀❄️🔑×4 15×15 Vortex', tip: 'Warp through twin ocean portals and glide across slick reef currents!', size: 15, seed: 10319, keysCount: 4, paletteIdx: 3, portalsCount: 2, hasSwitch: false, iceCount: 8 },
  { id: 'w8-4', number: 44, tier: 'Titan', title: 'Trident 5-Key Treasury', challengeTag: '🌊🔑×5🔘 15×15 5-Key', tip: 'Five shimmering ocean keys guard Poseidon’s inner treasury!', size: 15, seed: 10427, keysCount: 5, paletteIdx: 4, portalsCount: 2, hasSwitch: true, iceCount: 6 },
  { id: 'w8-5', number: 45, tier: 'Titan', title: 'Kraken Silver Trench', challengeTag: '🌊❄️🔘⚪🟢 15×15 Trench', tip: 'Watch out for slippery trench currents on your way to all 4 keys!', size: 15, seed: 10535, keysCount: 4, paletteIdx: 2, portalsCount: 2, hasSwitch: true, iceCount: 9 },
  { id: 'w8-6', number: 46, tier: 'Titan', title: 'Amethyst Reef Sanctum', challengeTag: '🌊🟣🟡⚪🔵🩷 15×15 5-Key', tip: 'Use both sea portals to unlock 5 colorful pearl & jewel chambers!', size: 15, seed: 10643, keysCount: 5, paletteIdx: 5, portalsCount: 2, hasSwitch: true, iceCount: 6 },
  { id: 'w8-7', number: 47, tier: 'Titan', title: 'Tidal Five-Gate Lock', challengeTag: '🌊🔘🔑×5 15×15 Lock', tip: 'Trigger the tidal switch and gather all 5 keys before the exit!', size: 15, seed: 10751, keysCount: 5, paletteIdx: 1, portalsCount: 2, hasSwitch: true, iceCount: 7 },
  { id: 'w8-8', number: 48, tier: 'Titan', title: 'Glacial Reef', challengeTag: '🌊❄️❄️🌀🔑×4 15×15 Frost', tip: 'A frozen underwater reef — plan every ice slide carefully!', size: 15, seed: 10859, keysCount: 4, paletteIdx: 0, portalsCount: 2, hasSwitch: true, iceCount: 10 },
  { id: 'w8-9', number: 49, tier: 'Titan', title: 'Leviathan 5-Key Gate', challengeTag: '🌊🔑×5🔘❄️ 15×15 Gate', tip: 'Five jewel gates, twin portals, ice, and a drawbridge guard Leviathan!', size: 15, seed: 10967, keysCount: 5, paletteIdx: 7, portalsCount: 2, hasSwitch: true, iceCount: 8 },
  { id: 'w8-10', number: 50, tier: 'Titan', title: 'Atlantis Throne', challengeTag: '🌊👑 World 5 Boss', tip: 'Claim all 5 ocean jewel keys to unlock the giant 17×17 Cosmic Worlds!', size: 15, seed: 11075, keysCount: 5, paletteIdx: 6, portalsCount: 2, hasSwitch: true, iceCount: 9 },

  // World 6: Nebula Vault (Cosmic, Levels 51-60, 17×17 5-Key Labyrinths!)
  { id: 'w9-1', number: 51, tier: 'Cosmic', title: 'Starport Five-Key Entry', challengeTag: '☄️🔑×4 17×17 Cosmic', tip: 'Welcome to 17×17 Giant Mazes! Hunt 4 colorful keys across cosmic halls!', size: 17, seed: 12101, keysCount: 4, paletteIdx: 0, portalsCount: 2, hasSwitch: false, iceCount: 5 },
  { id: 'w9-2', number: 52, tier: 'Cosmic', title: 'Comet Orange Bridge', challengeTag: '☄️🔘🟠🔵🟣 17×17 Bridge', tip: 'Find the starlight switch in this huge 17×17 maze and grab 4 keys!', size: 17, seed: 12209, keysCount: 4, paletteIdx: 3, portalsCount: 2, hasSwitch: true, iceCount: 6 },
  { id: 'w9-3', number: 53, tier: 'Cosmic', title: 'Wormhole Jewel Crossing', challengeTag: '☄️🌀🌀🔑×5 17×17 5-Key', tip: 'Chain twin wormhole portals to gather 5 gleaming gemstone keys!', size: 17, seed: 12317, keysCount: 5, paletteIdx: 1, portalsCount: 2, hasSwitch: false, iceCount: 7 },
  { id: 'w9-4', number: 54, tier: 'Cosmic', title: 'Supernova 5-Key Vault', challengeTag: '☄️🔑×5🔘 17×17 Vault', tip: 'Five colored keys plus a cosmic switch hidden across 17×17 corridors!', size: 17, seed: 12425, keysCount: 5, paletteIdx: 2, portalsCount: 2, hasSwitch: true, iceCount: 7 },
  { id: 'w9-5', number: 55, tier: 'Cosmic', title: 'Zero-G Silver Ring', challengeTag: '☄️❄️❄️🔑×4 17×17 Ice', tip: 'Glide across icy asteroid rings while hunting down 4 shiny keys!', size: 17, seed: 12533, keysCount: 4, paletteIdx: 5, portalsCount: 2, hasSwitch: true, iceCount: 10 },
  { id: 'w9-6', number: 56, tier: 'Cosmic', title: 'Pulsar 5-Jewel Chambers', challengeTag: '☄️🌀🔘🔑×5 17×17 Pulsar', tip: 'Explore every quadrant of the Pulsar Chambers for all 5 keys!', size: 17, seed: 12641, keysCount: 5, paletteIdx: 4, portalsCount: 2, hasSwitch: true, iceCount: 8 },
  { id: 'w9-7', number: 57, tier: 'Cosmic', title: 'Meteor Labyrinth', challengeTag: '☄️🔑×5❄️ 17×17 Meteor', tip: 'Massive 17×17 branching routes — use portals to cut across fast!', size: 17, seed: 12749, keysCount: 5, paletteIdx: 6, portalsCount: 2, hasSwitch: true, iceCount: 9 },
  { id: 'w9-8', number: 58, tier: 'Cosmic', title: 'Eclipse Ice Mirror', challengeTag: '☄️❄️🌀🔑×5 17×17 Mirror', tip: 'Slippery cosmic ice meets twin wormholes and 5 color-coded gates!', size: 17, seed: 12857, keysCount: 5, paletteIdx: 7, portalsCount: 2, hasSwitch: true, iceCount: 11 },
  { id: 'w9-9', number: 59, tier: 'Cosmic', title: 'Quasar Triple-Warp', challengeTag: '☄️🌀×3🔑×5 17×17 Quasar', tip: 'Three portal pairs — Purple, Cyan, and Solar Gold — plus 5 jewel keys!', size: 17, seed: 12965, keysCount: 5, paletteIdx: 0, portalsCount: 3, hasSwitch: true, iceCount: 9 },
  { id: 'w9-10', number: 60, tier: 'Cosmic', title: 'Nebula Core Boss', challengeTag: '☄️👑 17×17 Cosmic Boss', tip: 'Conquer all 5 gates and 3 portal pairs to reach Olympus Summit!', size: 17, seed: 13073, keysCount: 5, paletteIdx: 3, portalsCount: 3, hasSwitch: true, iceCount: 10 },

  // World 7: Olympus Summit (Immortal, Levels 61-70, 17×17 5-Key Gauntlets)
  { id: 'w10-1', number: 61, tier: 'Immortal', title: 'Cloud 5-Jewel Gate', challengeTag: '⚡🔑×5 17×17 Olympus', tip: 'Ascend Olympus Summit! Five legendary colored keys await in the clouds!', size: 17, seed: 14103, keysCount: 5, paletteIdx: 2, portalsCount: 2, hasSwitch: true, iceCount: 8 },
  { id: 'w10-2', number: 62, tier: 'Immortal', title: 'Thunderbolt Hall', challengeTag: '⚡🔘🌀×3🔑×5 17×17 Hall', tip: 'Flip the thunder switch and ride all 3 lightning portal pairs!', size: 17, seed: 14211, keysCount: 5, paletteIdx: 5, portalsCount: 3, hasSwitch: true, iceCount: 8 },
  { id: 'w10-3', number: 63, tier: 'Immortal', title: 'Sun Chariot Maze', challengeTag: '⚡❄️🌀🔑×5 17×17 Chariot', tip: 'Master slippery sky-ice and 5 jewel locks across 17×17 corridors!', size: 17, seed: 14319, keysCount: 5, paletteIdx: 0, portalsCount: 2, hasSwitch: true, iceCount: 11 },
  { id: 'w10-4', number: 64, tier: 'Immortal', title: 'Aegis Silver Vault', challengeTag: '⚡🔑×5🔘 17×17 Aegis', tip: 'Every wing of the Aegis Vault hides a crucial colored key or switch!', size: 17, seed: 14427, keysCount: 5, paletteIdx: 7, portalsCount: 3, hasSwitch: true, iceCount: 9 },
  { id: 'w10-5', number: 65, tier: 'Immortal', title: 'Pegasus Sky Bridge', challengeTag: '⚡🔘❄️🔑×5 17×17 Bridge', tip: 'Raise the sky bridge and glide over frost-lined halls for 5 keys!', size: 17, seed: 14535, keysCount: 5, paletteIdx: 1, portalsCount: 2, hasSwitch: true, iceCount: 10 },
  { id: 'w10-6', number: 66, tier: 'Immortal', title: 'Golden Pantheon', challengeTag: '⚡🌀×3🔑×5 17×17 Pantheon', tip: 'Navigate the grandest triple-portal labyrinth on Olympus!', size: 17, seed: 14643, keysCount: 5, paletteIdx: 6, portalsCount: 3, hasSwitch: true, iceCount: 9 },
  { id: 'w10-7', number: 67, tier: 'Immortal', title: 'Stormfront Spire', challengeTag: '⚡❄️🔘🔑×5 17×17 Spire', tip: 'Ice, portals, switch, and 5 color gates — stay sharp!', size: 17, seed: 14751, keysCount: 5, paletteIdx: 4, portalsCount: 3, hasSwitch: true, iceCount: 12 },
  { id: 'w10-8', number: 68, tier: 'Immortal', title: 'Titan’s 6-Key Keep', challengeTag: '⚡🔑×6 17×17 Six Keys!', tip: 'First 6-Key Gauntlet! Unlock 6 different colored gates before the Castle!', size: 17, seed: 14859, keysCount: 6, paletteIdx: 0, portalsCount: 3, hasSwitch: true, iceCount: 10 },
  { id: 'w10-9', number: 69, tier: 'Immortal', title: 'Hall of Legends', challengeTag: '⚡🌌🔑×6 17×17 6-Key', tip: 'Six gleaming keys scattered across Olympus — trace every branch!', size: 17, seed: 14967, keysCount: 6, paletteIdx: 3, portalsCount: 3, hasSwitch: true, iceCount: 11 },
  { id: 'w10-10', number: 70, tier: 'Immortal', title: 'Olympus Crown', challengeTag: '⚡🏆 World 7 Boss', tip: 'Conquer Olympus with 6 keys to unlock the Rainbow Prism Realm!', size: 17, seed: 15075, keysCount: 6, paletteIdx: 1, portalsCount: 3, hasSwitch: true, iceCount: 11 },

  // World 8: Rainbow Prism (Prismatic, Levels 71-80, 17×17 6-Key Rainbow Vaults!)
  { id: 'w11-1', number: 71, tier: 'Prismatic', title: 'Prism Entrance', challengeTag: '💎🔑×5 17×17 Rainbow', tip: 'Welcome to Rainbow Prism! Five jewel keys shimmer across crystal halls!', size: 17, seed: 16103, keysCount: 5, paletteIdx: 4, portalsCount: 3, hasSwitch: false, iceCount: 7 },
  { id: 'w11-2', number: 72, tier: 'Prismatic', title: 'Six-Gem Kaleidoscope', challengeTag: '💎🔑×6🌀×3 17×17 6-Key', tip: 'Gold, Silver, Orange, Ruby, Sapphire, and Emerald keys in one prism!', size: 17, seed: 16211, keysCount: 6, paletteIdx: 0, portalsCount: 3, hasSwitch: true, iceCount: 8 },
  { id: 'w11-3', number: 73, tier: 'Prismatic', title: 'Ruby & Pearl Spectrum', challengeTag: '💎🔴🩷🟠🟣 17×17 6-Key', tip: 'Ride all 3 portal colors to gather Ruby, Sapphire, Orange, Amethyst, Silver & Pearl Pink!', size: 17, seed: 16319, keysCount: 6, paletteIdx: 1, portalsCount: 3, hasSwitch: false, iceCount: 9 },
  { id: 'w11-4', number: 74, tier: 'Prismatic', title: 'Emerald Lightbridge', challengeTag: '💎🟢🔘🔑×6 17×17 Bridge', tip: 'Flip the prism switch to connect the crystal lightbridge!', size: 17, seed: 16427, keysCount: 6, paletteIdx: 2, portalsCount: 3, hasSwitch: true, iceCount: 9 },
  { id: 'w11-5', number: 75, tier: 'Prismatic', title: 'Sunstone Refraction', challengeTag: '💎🟠❄️🔑×6 17×17 Ice', tip: 'Slide across refractive diamond floors to snag all 6 keys!', size: 17, seed: 16535, keysCount: 6, paletteIdx: 3, portalsCount: 3, hasSwitch: true, iceCount: 11 },
  { id: 'w11-6', number: 76, tier: 'Prismatic', title: 'Amethyst Geode', challengeTag: '💎🟣🌀×3🔑×6 17×17 Geode', tip: 'Deep inside the giant geode: 6 jewel locks and 3 portal pairs!', size: 17, seed: 16643, keysCount: 6, paletteIdx: 5, portalsCount: 3, hasSwitch: true, iceCount: 9 },
  { id: 'w11-7', number: 77, tier: 'Prismatic', title: 'Silver Diamond Hall', challengeTag: '💎⚪🔘🔑×6 17×17 Hall', tip: 'Check your Key Bag to see which rainbow keys remain!', size: 17, seed: 16751, keysCount: 6, paletteIdx: 7, portalsCount: 3, hasSwitch: true, iceCount: 10 },
  { id: 'w11-8', number: 78, tier: 'Prismatic', title: 'Crystal Cascade', challengeTag: '💎❄️❄️🔑×6 17×17 Cascade', tip: 'Twelve slippery crystal tiles + 6 jewel keys — plan your slides!', size: 17, seed: 16859, keysCount: 6, paletteIdx: 6, portalsCount: 3, hasSwitch: true, iceCount: 12 },
  { id: 'w11-9', number: 79, tier: 'Prismatic', title: 'Spectrum Sanctum', challengeTag: '💎🌀×3🔘🔑×6 17×17 Sanctum', tip: 'One step from the Prism Boss — unlock all 6 rainbow gates!', size: 17, seed: 16967, keysCount: 6, paletteIdx: 4, portalsCount: 3, hasSwitch: true, iceCount: 11 },
  { id: 'w11-10', number: 80, tier: 'Prismatic', title: 'Prism King Treasury', challengeTag: '💎👑 World 8 Boss', tip: 'Claim the Rainbow Prism Crown to enter the 19×19 Shadow Fortress!', size: 17, seed: 17075, keysCount: 6, paletteIdx: 0, portalsCount: 3, hasSwitch: true, iceCount: 12 },

  // World 9: Shadow Fortress (Eclipse, Levels 81-90, 17×17 & 19×19 Mega-Fortresses!)
  { id: 'w12-1', number: 81, tier: 'Eclipse', title: 'Moonlit Gatehouse', challengeTag: '🌙🔑×6 17×17 Eclipse', tip: 'Enter the Moonlit Gatehouse — 6 glowing keys illuminate the dark halls!', size: 17, seed: 18103, keysCount: 6, paletteIdx: 5, portalsCount: 3, hasSwitch: true, iceCount: 9 },
  { id: 'w12-2', number: 82, tier: 'Eclipse', title: 'Midnight Drawbridge', challengeTag: '🌙🔘🌀×3🔑×6 17×17 Bridge', tip: 'Toggle the midnight switch and warp across 3 portal pairs!', size: 17, seed: 18211, keysCount: 6, paletteIdx: 2, portalsCount: 3, hasSwitch: true, iceCount: 10 },
  { id: 'w12-3', number: 83, tier: 'Eclipse', title: 'Starlight Courtyard', challengeTag: '🌙🔑×6 19×19 Mega Maze!', tip: 'Welcome to 19×19 Mega-Labyrinths! Six keys hide across giant corridors!', size: 19, seed: 18319, keysCount: 6, paletteIdx: 1, portalsCount: 3, hasSwitch: false, iceCount: 10 },
  { id: 'w12-4', number: 84, tier: 'Eclipse', title: 'Shadow Silver Keep', challengeTag: '🌙⚪🟣🔑×6 19×19 Keep', tip: 'Trace the 19×19 fortress wings to collect Silver, Amethyst & 4 more keys!', size: 19, seed: 18427, keysCount: 6, paletteIdx: 7, portalsCount: 3, hasSwitch: true, iceCount: 10 },
  { id: 'w12-5', number: 85, tier: 'Eclipse', title: 'Lunar Frost Moat', challengeTag: '🌙❄️❄️🔑×6 19×19 Frost', tip: 'Glide across the frozen lunar moat and ride the Solar Gold portal!', size: 19, seed: 18535, keysCount: 6, paletteIdx: 3, portalsCount: 3, hasSwitch: true, iceCount: 13 },
  { id: 'w12-6', number: 86, tier: 'Eclipse', title: 'Phantom Catacombs', challengeTag: '🌙🌀×3🔘🔑×6 19×19 Vault', tip: 'Use all 3 portal pairs to shortcut across the giant 19×19 catacombs!', size: 19, seed: 18643, keysCount: 6, paletteIdx: 6, portalsCount: 3, hasSwitch: true, iceCount: 11 },
  { id: 'w12-7', number: 87, tier: 'Eclipse', title: 'Twilight Spire', challengeTag: '🌙🔑×6❄️ 19×19 Spire', tip: 'Six jewel gates guard the Twilight Castle in the far southeast corner!', size: 19, seed: 18751, keysCount: 6, paletteIdx: 4, portalsCount: 3, hasSwitch: true, iceCount: 12 },
  { id: 'w12-8', number: 88, tier: 'Eclipse', title: 'Obsidian Eclipse', challengeTag: '🌙🔘❄️🔑×6 19×19 Eclipse', tip: 'Flip the lunar switch and gather every key before the final corridor!', size: 19, seed: 18859, keysCount: 6, paletteIdx: 0, portalsCount: 3, hasSwitch: true, iceCount: 14 },
  { id: 'w12-9', number: 89, tier: 'Eclipse', title: 'Astral Bastion', challengeTag: '🌙🌀×3🔑×6 19×19 Bastion', tip: 'Master the 19×19 Astral Bastion — one level from the Shadow Boss!', size: 19, seed: 18967, keysCount: 6, paletteIdx: 5, portalsCount: 3, hasSwitch: true, iceCount: 13 },
  { id: 'w12-10', number: 90, tier: 'Eclipse', title: 'Eclipse Overlord Keep', challengeTag: '🌙👑 World 9 Boss', tip: 'Conquer the 19×19 Shadow Fortress to unlock Supernova Crown!', size: 19, seed: 19075, keysCount: 6, paletteIdx: 1, portalsCount: 3, hasSwitch: true, iceCount: 14 },

  // World 10: Supernova Crown (Celestial, Levels 91-100, 19×19 Grand Finale Mega-Labyrinths!)
  { id: 'w13-1', number: 91, tier: 'Celestial', title: 'Solaris Gateway', challengeTag: '🌟🔑×6 19×19 Celestial', tip: 'Welcome to Supernova Crown — the 10 final mega-mazes of Maze Quest!', size: 19, seed: 20103, keysCount: 6, paletteIdx: 3, portalsCount: 3, hasSwitch: true, iceCount: 12 },
  { id: 'w13-2', number: 92, tier: 'Celestial', title: 'Starfire Promenade', challengeTag: '🌟🌀×3🔘🔑×6 19×19 Fire', tip: 'Six jewel keys, triple portals, and a starfire bridge!', size: 19, seed: 20211, keysCount: 6, paletteIdx: 6, portalsCount: 3, hasSwitch: true, iceCount: 12 },
  { id: 'w13-3', number: 93, tier: 'Celestial', title: 'Diamond Nova Ring', challengeTag: '🌟❄️❄️🔑×6 19×19 Nova', tip: 'Skate across celestial ice corridors and warp across the ring!', size: 19, seed: 20319, keysCount: 6, paletteIdx: 2, portalsCount: 3, hasSwitch: true, iceCount: 15 },
  { id: 'w13-4', number: 94, tier: 'Celestial', title: 'Hyperion Treasury', challengeTag: '🌟🔑×6🔘 19×19 Treasury', tip: 'Unlock Gold, Silver, Orange, Ruby, Sapphire, and Emerald gates!', size: 19, seed: 20427, keysCount: 6, paletteIdx: 0, portalsCount: 3, hasSwitch: true, iceCount: 13 },
  { id: 'w13-5', number: 95, tier: 'Celestial', title: 'Aurora Skyway', challengeTag: '🌟🌀×3❄️🔑×6 19×19 Skyway', tip: 'Halfway through Supernova Crown — follow the rainbow keys!', size: 19, seed: 20535, keysCount: 6, paletteIdx: 4, portalsCount: 3, hasSwitch: true, iceCount: 14 },
  { id: 'w13-6', number: 96, tier: 'Celestial', title: 'Galactic Throne Room', challengeTag: '🌟🔘🔑×6 19×19 Throne', tip: 'Find the hidden switch and all 6 keys in this massive 19×19 palace!', size: 19, seed: 20643, keysCount: 6, paletteIdx: 7, portalsCount: 3, hasSwitch: true, iceCount: 13 },
  { id: 'w13-7', number: 97, tier: 'Celestial', title: 'Comet Crown Citadel', challengeTag: '🌟❄️🌀×3🔑×6 19×19 Comet', tip: 'Sixteen icy tiles + 3 portal pairs + 6 gates — superstar routing!', size: 19, seed: 20751, keysCount: 6, paletteIdx: 5, portalsCount: 3, hasSwitch: true, iceCount: 16 },
  { id: 'w13-8', number: 98, tier: 'Celestial', title: 'Infinity Nexus', challengeTag: '🌟🌀×3🔘🔑×6 19×19 Nexus', tip: 'Only 2 mazes remain after the Infinity Nexus!', size: 19, seed: 20859, keysCount: 6, paletteIdx: 1, portalsCount: 3, hasSwitch: true, iceCount: 15 },
  { id: 'w13-9', number: 99, tier: 'Celestial', title: 'Supernova Gauntlet', challengeTag: '🌟🌌🔑×6 19×19 Level 99!', tip: 'Level 99! Gather all 6 legendary keys to unlock Level 100!', size: 19, seed: 20967, keysCount: 6, paletteIdx: 6, portalsCount: 3, hasSwitch: true, iceCount: 16 },
  { id: 'w13-10', number: 100, tier: 'Celestial', title: 'Rowan’s Supernova Crown!', challengeTag: '🌟👑🏆 LEVEL 100 FINALE!', tip: 'LEVEL 100 GRAND FINALE! Six rainbow keys, 3 portal pairs, ice & switch!', size: 19, seed: 21075, keysCount: 6, paletteIdx: 0, portalsCount: 3, hasSwitch: true, iceCount: 16 },
];

/** Generate a fresh, verified-solvable endless challenge maze for any tier using varied colored keys! */
export function generateEndlessQuest(tier: QuestTier, seed: number): QuestLevel {
  const sizeMap: Record<QuestTier, number> = {
    Advanced: 13,
    Master: 13,
    Grandmaster: 15,
    Mythic: 15,
    Titan: 15,
    Cosmic: 17,
    Immortal: 17,
    Prismatic: 17,
    Eclipse: 19,
    Celestial: 19,
  };
  const keysMap: Record<QuestTier, 3 | 4 | 5 | 6> = {
    Advanced: 3,
    Master: 3,
    Grandmaster: 4,
    Mythic: 4,
    Titan: 4,
    Cosmic: 5,
    Immortal: 5,
    Prismatic: 6,
    Eclipse: 6,
    Celestial: 6,
  };

  const spec: HardMazeSpec = {
    id: `endless-${tier}-${seed >>> 0}`,
    number: 101,
    tier,
    title: `${worldForTier(tier).worldName} Bonus`,
    challengeTag: `🎲 ${keysMap[tier]}-Key Bonus Maze`,
    tip: 'A freshly generated multi-key labyrinth — collect every colored key and reach the Castle!',
    size: sizeMap[tier] as 13 | 15 | 17 | 19,
    seed: seed >>> 0,
    keysCount: keysMap[tier],
    paletteIdx: Math.abs(seed) % KEY_PALETTES.length,
    portalsCount: sizeMap[tier] >= 17 ? 3 : 2,
    hasSwitch: true,
    iceCount: sizeMap[tier] >= 17 ? 8 : 5,
  };

  const built = buildCuratedHardMaze(spec);
  return { ...built, isEndless: true };
}

function buildCuratedHardMaze(spec: HardMazeSpec): QuestLevel {
  const N = spec.size;
  const palette = KEY_PALETTES[spec.paletteIdx % KEY_PALETTES.length];
  const chosenDefs = palette.slice(0, spec.keysCount).map((idx) => KEY_DEFS[idx]);

  for (let attempt = 0; attempt < 40; attempt++) {
    let t = (spec.seed + attempt * 997) >>> 0;
    const rng = () => {
      t += 0x6d2b79f5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };

    const g: string[][] = Array.from({ length: N }, () => Array<string>(N).fill('#'));
    const vis: boolean[][] = Array.from({ length: N }, () => Array<boolean>(N).fill(false));
    const stack: [number, number][] = [[1, 1]];
    g[1][1] = '.';
    vis[1][1] = true;

    while (stack.length > 0) {
      const [cx, cy] = stack[stack.length - 1];
      const opts: [number, number, number, number][] = [];
      const deltas: [number, number][] = [
        [0, -2],
        [2, 0],
        [0, 2],
        [-2, 0],
      ];
      for (let i = 0; i < deltas.length; i++) {
        const nx = cx + deltas[i][0];
        const ny = cy + deltas[i][1];
        if (nx > 0 && ny > 0 && nx < N - 1 && ny < N - 1 && !vis[ny][nx]) {
          opts.push([nx, ny, cx + deltas[i][0] / 2, cy + deltas[i][1] / 2]);
        }
      }
      if (!opts.length) {
        stack.pop();
        continue;
      }
      const pick = opts[Math.floor(rng() * opts.length)];
      g[pick[3]][pick[2]] = '.';
      g[pick[1]][pick[0]] = '.';
      vis[pick[1]][pick[0]] = true;
      stack.push([pick[0], pick[1]]);
    }

    // Add strategic loops for rich multi-key routing choices
    const extraLoops = N >= 17 ? 5 : 3;
    for (let k = 0; k < extraLoops; k++) {
      const rx = 2 + Math.floor(rng() * (N - 4));
      const ry = 2 + Math.floor(rng() * (N - 4));
      if (g[ry][rx] === '#') {
        if (
          (g[ry][rx - 1] === '.' && g[ry][rx + 1] === '.') ||
          (g[ry - 1][rx] === '.' && g[ry + 1][rx] === '.')
        ) {
          g[ry][rx] = '.';
        }
      }
    }

    g[1][1] = 'S';
    g[N - 2][N - 2] = 'E';

    // Find shortest path from S to E on the bare maze so we can place gates along the approach to E!
    const bareLevel: QuestLevel = {
      id: spec.id,
      number: spec.number,
      tier: spec.tier,
      title: spec.title,
      challengeTag: spec.challengeTag,
      tip: spec.tip,
      grid: g.map((r) => r.join('')),
    };
    const baseSol = solveQuest(bareLevel);
    if (!baseSol || baseSol.length < 14) continue;

    // Collect candidate open cells away from S and E
    const openCells: { x: number; y: number }[] = [];
    for (let y = 1; y < N - 1; y++) {
      for (let x = 1; x < N - 1; x++) {
        if (g[y][x] === '.' && x + y > 3 && !(x === N - 2 && y === N - 2)) {
          openCells.push({ x, y });
        }
      }
    }

    // Place gates near the end of the solution path (before E) so keys exist earlier in open branches!
    const reserved = new Set<string>(['1,1', `${N - 2},${N - 2}`]);
    const placedDefs: KeyDefinition[] = [];

    for (let gi = 0; gi < chosenDefs.length; gi++) {
      const stepIdx = Math.max(2, baseSol.length - 2 - gi);
      const cell = baseSol[stepIdx];
      const ck = `${cell.x},${cell.y}`;
      if (g[cell.y][cell.x] === '.' && !reserved.has(ck)) {
        g[cell.y][cell.x] = chosenDefs[gi].gateChar;
        reserved.add(ck);
        placedDefs.push(chosenDefs[gi]);
        const oi = openCells.findIndex((p) => p.x === cell.x && p.y === cell.y);
        if (oi >= 0) openCells.splice(oi, 1);
      }
    }

    if (placedDefs.length < chosenDefs.length) continue;

    if (spec.hasSwitch) {
      const swGateIdx = Math.max(2, baseSol.length - 2 - chosenDefs.length);
      const cell = baseSol[swGateIdx];
      const ck = `${cell.x},${cell.y}`;
      if (g[cell.y][cell.x] === '.' && !reserved.has(ck)) {
        g[cell.y][cell.x] = '=';
        reserved.add(ck);
      }
    }

    // Flood-fill from S without crossing placed gates or closed bridge so keys & switch are always reachable!
    const reachable = new Set<string>(['1,1']);
    const bfsQ: [number, number][] = [[1, 1]];
    let bHead = 0;
    while (bHead < bfsQ.length) {
      const [bx, by] = bfsQ[bHead++];
      for (let di = 0; di < DIRS.length; di++) {
        const [ddx, ddy] = STEP[DIRS[di]];
        const nx = bx + ddx;
        const ny = by + ddy;
        const nk = `${nx},${ny}`;
        if (nx <= 0 || ny <= 0 || nx >= N - 1 || ny >= N - 1 || reachable.has(nk)) continue;
        const ch = g[ny][nx];
        if (ch === '#' || GATE_BIT[ch] || ch === '=' || ch === 'E') continue;
        reachable.add(nk);
        bfsQ.push([nx, ny]);
      }
    }

    const safeOpen = openCells.filter((p) => reachable.has(`${p.x},${p.y}`));
    if (safeOpen.length < placedDefs.length + (spec.hasSwitch ? 1 : 0) + spec.portalsCount * 2 + 2) {
      continue;
    }
    const takeSafe = () => {
      if (!safeOpen.length) return null;
      const idx = Math.floor(rng() * safeOpen.length);
      return safeOpen.splice(idx, 1)[0];
    };

    if (spec.hasSwitch) {
      const sw = takeSafe();
      if (sw) g[sw.y][sw.x] = 'w';
    }

    for (let ki = 0; ki < placedDefs.length; ki++) {
      const spot = takeSafe();
      if (spot) g[spot.y][spot.x] = placedDefs[ki].keyChar;
    }

    const portalSyms = ['1', '2', '3'];
    for (let pi = 0; pi < spec.portalsCount; pi++) {
      const p1 = takeSafe();
      const p2 = takeSafe();
      const sym = portalSyms[pi];
      if (p1 && p2) {
        g[p1.y][p1.x] = sym;
        g[p2.y][p2.x] = sym;
      }
    }

    for (let ii = 0; ii < spec.iceCount; ii++) {
      const ice = takeSafe();
      if (ice) g[ice.y][ice.x] = '~';
    }

    // 3 Bonus Gems
    for (let gi = 0; gi < 3; gi++) {
      const gem = takeSafe();
      if (gem) g[gem.y][gem.x] = '*';
    }

    const candidate: QuestLevel = {
      id: spec.id,
      number: spec.number,
      tier: spec.tier,
      title: spec.title,
      challengeTag: spec.challengeTag,
      tip: spec.tip,
      grid: g.map((r) => r.join('')),
    };

    const sol = solveQuest(candidate);
    if (sol && sol.length >= 16) {
      return candidate;
    }
  }

  return QUEST_LEVELS[0];
}

// Assemble all 100 levels in exact order 1..100!
const generatedHardLevels = HARD_MAZE_SPECS.map(buildCuratedHardMaze);
QUEST_LEVELS.push(...generatedHardLevels);
QUEST_LEVELS.sort((a, b) => a.number - b.number);
