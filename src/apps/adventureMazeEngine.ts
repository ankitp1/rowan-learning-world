export type Dir = 'N' | 'E' | 'S' | 'W';

export const DIRS: Dir[] = ['N', 'E', 'S', 'W'];
export const STEP: Record<Dir, [number, number]> = {
  N: [0, -1],
  E: [1, 0],
  S: [0, 1],
  W: [-1, 0],
};

export type QuestTier =
  | 'Junior'
  | 'Beginner'
  | 'Intermediate'
  | 'Advanced'
  | 'Master'
  | 'Grandmaster'
  | 'Mythic'
  | 'Titan'
  | 'Cosmic'
  | 'Immortal';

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
    tier: 'Junior',
    worldName: 'Emerald Forest',
    badge: '🌿',
    accent: '#4ade80',
    wallFill: '#1b5e3a',
    wallStroke: '#2e8b57',
    floorA: '#0f2d22',
    floorB: '#123628',
    bgTint: '#091f17',
    mechanicsLabel: 'Keys, Gates & First Portal',
  },
  {
    tier: 'Beginner',
    worldName: 'Turbo Canyon',
    badge: '🏜️',
    accent: '#fbbf24',
    wallFill: '#8c3b1b',
    wallStroke: '#c96231',
    floorA: '#2c1912',
    floorB: '#351f16',
    bgTint: '#1d0f0a',
    mechanicsLabel: 'One-Way Boosts & Twin Portals',
  },
  {
    tier: 'Intermediate',
    worldName: 'Magma Bridge',
    badge: '🌋',
    accent: '#fb7185',
    wallFill: '#3b2438',
    wallStroke: '#703d69',
    floorA: '#1d1221',
    floorB: '#25172b',
    bgTint: '#140b18',
    mechanicsLabel: 'Color Switches & Lava Bridges',
  },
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
    mechanicsLabel: 'Slippery Ice & Grand Mashups',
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
    mechanicsLabel: 'Triple Keys, Twin Portals & Master Trials',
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
    mechanicsLabel: '13×13 & 15×15 Multi-Key Labyrinths',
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
    mechanicsLabel: '15×15 Ultimate 3-Key & Portal Gauntlets',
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
    mechanicsLabel: '15×15 Deep Ocean 3-Key & Portal Vaults',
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
    mechanicsLabel: '17×17 Giant Cosmic Labyrinths',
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
    mechanicsLabel: '17×17 Ultimate Immortal Gauntlets',
  },
];

export interface QuestLevel {
  id: string;
  number: number; // 1..20 (or 99+ for endless)
  tier: QuestTier;
  title: string;
  challengeTag: string;
  tip: string;
  grid: string[];
  /** Optional: true if generated procedurally via "New Maze" */
  isEndless?: boolean;
}

export interface QuestState {
  x: number;
  y: number;
  /** Bitmask: 1=Gold(k/G), 2=Ruby(r/R), 4=Sapphire(b/B) */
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

export const KEY_BIT: Record<string, number> = { k: 1, r: 2, b: 4 };
export const GATE_BIT: Record<string, number> = { G: 1, R: 2, B: 4 };
export const KEY_NAME: Record<number, string> = { 1: 'Gold Key', 2: 'Ruby Key', 4: 'Sapphire Key' };
export const ARROW_DIR: Record<string, Dir> = { '>': 'E', '<': 'W', '^': 'N', v: 'S' };

/**
 * 20 hand-crafted adventure mazes across 4 progressive worlds.
 * Legend:
 *  # Wall        . Floor       S Start       E Exit Castle
 *  k Gold Key    G Gold Gate   r Ruby Key    R Ruby Gate   b Sapphire Key  B Sapphire Gate
 *  1 Portal A    2 Portal B    * Bonus Gem
 *  > < ^ v One-Way Turbo Arrows (enter only in arrow direction)
 *  w Floor Switch (toggles bridgeOn)
 *  = Bridge (open when bridgeOn=true)
 *  - Inverse Bridge (open when bridgeOn=false)
 *  ~ Slippery Ice (slides until wall or non-ice tile)
 */
export const QUEST_LEVELS: QuestLevel[] = [
  // =========================================================================
  // WORLD 1: EMERALD FOREST (Junior, Levels 1-5)
  // =========================================================================
  {
    id: 'w1-1',
    number: 1,
    tier: 'Junior',
    title: 'The Golden Gate',
    challengeTag: '🔑 Key & Gate',
    tip: 'Find the Gold Key first, then unlock the Gold Gate!',
    grid: [
      '#######',
      '#S..#k#',
      '###.#.#',
      '#*....#',
      '#.###.#',
      '#....GE',
      '#######',
    ],
  },
  {
    id: 'w1-2',
    number: 2,
    tier: 'Junior',
    title: 'Garden Alcoves',
    challengeTag: '🔑 Key + Gems',
    tip: 'Explore the garden corners for sparkling gems and the key!',
    grid: [
      '#######',
      '#S#*.k#',
      '#.#.###',
      '#...#E#',
      '###.#G#',
      '#*....#',
      '#######',
    ],
  },
  {
    id: 'w1-3',
    number: 3,
    tier: 'Junior',
    title: 'Twin Keys',
    challengeTag: '🔑 Gold → Ruby',
    tip: 'Use the Gold Key to reach the Ruby Key, then unlock the Castle!',
    grid: [
      '#########',
      '#S..#r#E#',
      '###.#G#R#',
      '#k..#.#.#',
      '#.###.#.#',
      '#.*.....#',
      '#.#####.#',
      '#....*..#',
      '#########',
    ],
  },
  {
    id: 'w1-4',
    number: 4,
    tier: 'Junior',
    title: 'Magic Warp',
    challengeTag: '🌀 Magic Portal',
    tip: 'Step onto the glowing purple portal to warp across the wall!',
    grid: [
      '#########',
      '#S..#k.*#',
      '###.#.###',
      '#1..#..1#',
      '#.###.###',
      '#*....#E#',
      '#.###.#G#',
      '#.......#',
      '#########',
    ],
  },
  {
    id: 'w1-5',
    number: 5,
    tier: 'Junior',
    title: 'Forest Guardian',
    challengeTag: '🔑🌀 Keys + Portal',
    tip: 'Warp into the hidden grove to grab the keys!',
    grid: [
      '#########',
      '#S..#k#E#',
      '###.#.#R#',
      '#1..#.#.#',
      '#.###G#.#',
      '#*..#...#',
      '#.#####.#',
      '#...#1r.#',
      '#########',
    ],
  },

  // =========================================================================
  // WORLD 2: TURBO CANYON (Beginner, Levels 6-10)
  // =========================================================================
  {
    id: 'w2-1',
    number: 6,
    tier: 'Beginner',
    title: 'Turbo Boost',
    challengeTag: '➡️ One-Way Arrows',
    tip: 'Turbo arrows only let you go the way they point!',
    grid: [
      '#########',
      '#S..>...#',
      '###.###.#',
      '#k..#E#v#',
      '#.###G#.#',
      '#.#*..#.#',
      '#.#.###.#',
      '#...<...#',
      '#########',
    ],
  },
  {
    id: 'w2-2',
    number: 7,
    tier: 'Beginner',
    title: 'Look Before You Leap',
    challengeTag: '➡️🔑 Arrow Detour',
    tip: 'Grab the Gold Key before taking the one-way chute!',
    grid: [
      '#########',
      '#S..#k.*#',
      '#.###.###',
      '#...v...#',
      '###.###.#',
      '#E#.....#',
      '#G###.###',
      '#...<..*#',
      '#########',
    ],
  },
  {
    id: 'w2-3',
    number: 8,
    tier: 'Beginner',
    title: 'Twin Portals',
    challengeTag: '🌀🌀 Dual Warps',
    tip: 'Purple portals connect to purple, and cyan portals connect to cyan!',
    grid: [
      '###########',
      '#S..#k..#2#',
      '###.###.#.#',
      '#1..#2..#.#',
      '#####.###.#',
      '#*..1...#.#',
      '#.#####.#.#',
      '#......G#E#',
      '#.#######.#',
      '#.........#',
      '###########',
    ],
  },
  {
    id: 'w2-4',
    number: 9,
    tier: 'Beginner',
    title: 'Canyon Vault',
    challengeTag: '🔑➡️ Twin Keys + Boost',
    tip: 'Use the one-way boost arrows to loop back with both keys!',
    grid: [
      '###########',
      '#S..>...#k#',
      '###.###.#.#',
      '#r..#E#v#.#',
      '#G###R#.#.#',
      '#.#*..#...#',
      '#.#.#####.#',
      '#...<....*#',
      '###########',
    ],
  },
  {
    id: 'w2-5',
    number: 10,
    tier: 'Beginner',
    title: 'Canyon Express',
    challengeTag: '🌀➡️🔑 Full Canyon',
    tip: 'Combine portals, turbo arrows, and keys to escape the canyon!',
    grid: [
      '###########',
      '#S.#k.#2.*#',
      '#..#.#.###.',
      '##v#.#.#E##',
      '#1.#G#.#R##',
      '####.#.#..#',
      '#*..1#r#..#',
      '#.####.##^#',
      '#2........#',
      '###########',
    ],
  },

  // =========================================================================
  // WORLD 3: MAGMA BRIDGE (Intermediate, Levels 11-15)
  // =========================================================================
  {
    id: 'w3-1',
    number: 11,
    tier: 'Intermediate',
    title: 'Raise the Bridge',
    challengeTag: '🔘 Floor Switch',
    tip: 'Step on the glowing Floor Switch to raise the bridge over the lava!',
    grid: [
      '###########',
      '#S..#w..*.#',
      '###.#.###.#',
      '#.........#',
      '#.#####=###',
      '#*......#E#',
      '#.#####.#=#',
      '#.........#',
      '###########',
    ],
  },
  {
    id: 'w3-2',
    number: 12,
    tier: 'Intermediate',
    title: 'Flip-Flop Crossing',
    challengeTag: '🔘🌉 Two-Way Bridges',
    tip: 'Cross the orange bridge first, hit the switch, then cross the blue bridge!',
    grid: [
      '###########',
      '#S..-..#w*#',
      '###.##.#.##',
      '#...#..#..#',
      '#.#.#.##.##',
      '#.#....#..#',
      '#.######=##',
      '#*.......E#',
      '###########',
    ],
  },
  {
    id: 'w3-3',
    number: 13,
    tier: 'Intermediate',
    title: 'Lava Key Vault',
    challengeTag: '🔘🔑 Switch + Key',
    tip: 'Raise the bridge to grab the Gold Key, then unlock the Castle!',
    grid: [
      '###########',
      '#S..#w..#k#',
      '###.###.#=#',
      '#...#...#.#',
      '#.###.###.#',
      '#.*.......#',
      '#.#####.###',
      '#.....#G.E#',
      '###########',
    ],
  },
  {
    id: 'w3-4',
    number: 14,
    tier: 'Intermediate',
    title: 'Portal Switcheroo',
    challengeTag: '🌀🔘 Warp to Switch',
    tip: 'Warp into the control room to hit the switch, then warp back!',
    grid: [
      '###########',
      '#S..#1.w.*#',
      '###.#######',
      '#1..#..=..#',
      '#.###.###.#',
      '#*..#E#...#',
      '#.###G###.#',
      '#.....#k..#',
      '#.#####.#.#',
      '#.........#',
      '###########',
    ],
  },
  {
    id: 'w3-5',
    number: 15,
    tier: 'Intermediate',
    title: 'Volcano Fortress',
    challengeTag: '🔘🔑➡️ Fortress Trial',
    tip: 'Master switches, keys, and one-way arrows to conquer the volcano!',
    grid: [
      '###########',
      '#S..-..w..#',
      '###.##.#.##',
      '#k..#..#..#',
      '#.###.###.#',
      '#...>...#r#',
      '###.###.#=#',
      '#E#G#*....#',
      '#R###.#####',
      '#.........#',
      '###########',
    ],
  },

  // =========================================================================
  // WORLD 4: FROST PALACE (Advanced, Levels 16-20)
  // =========================================================================
  {
    id: 'w4-1',
    number: 16,
    tier: 'Advanced',
    title: 'Slippery Slide',
    challengeTag: '❄️ Slippery Ice',
    tip: 'Ice tiles make you slide straight until you hit a wall or regular ground!',
    grid: [
      '###########',
      '#S.~~.~~~*#',
      '###.#~#.###',
      '#...#~#...#',
      '#.###~###.#',
      '#..~~.~~..#',
      '###.#~#.###',
      '#*..#~...E#',
      '###########',
    ],
  },
  {
    id: 'w4-2',
    number: 17,
    tier: 'Advanced',
    title: 'Ice Rink Key',
    challengeTag: '❄️🔑 Slide for Key',
    tip: 'Slide across the frozen rink to snag the Gold Key!',
    grid: [
      '###########',
      '#S.~~~~~#k#',
      '##.#~~~##.#',
      '#..#~~~#..#',
      '#.##~~~##.#',
      '#.*~~~~~..#',
      '####.###.##',
      '#E.G......#',
      '###########',
    ],
  },
  {
    id: 'w4-3',
    number: 18,
    tier: 'Advanced',
    title: 'Frozen Portal',
    challengeTag: '❄️🌀 Ice + Warp',
    tip: 'Glide across the glacier and warp into the frost courtyard!',
    grid: [
      '###########',
      '#S.~~~~1#.#',
      '##.######.#',
      '#..#1..~.k#',
      '#.##.##~#.#',
      '#.*..#E~#.#',
      '####.#G##.#',
      '#....~.~..#',
      '###########',
    ],
  },
  {
    id: 'w4-4',
    number: 19,
    tier: 'Advanced',
    title: 'Glacier Switch',
    challengeTag: '❄️🔘 Ice + Bridge',
    tip: 'Slide to the switch to raise the frost bridge, then grab the key!',
    grid: [
      '###########',
      '#S.~~~.w#*#',
      '##.###.##.#',
      '#..#k=....#',
      '#.##.###.##',
      '#..~~~~~..#',
      '##.###.#.##',
      '#*.....#GE#',
      '###########',
    ],
  },
  {
    id: 'w4-5',
    number: 20,
    tier: 'Advanced',
    title: 'Grand Maze Champion',
    challengeTag: '👑 All Challenges',
    tip: 'Keys, portals, boost arrows, switches, and ice — you can beat them all!',
    grid: [
      '###########',
      '#S.~~~1#w.#',
      '##.#####.##',
      '#k.#1..#..#',
      '##.#.##=#.#',
      '#..>...#r.#',
      '#.####.#.##',
      '#.*..#E#..#',
      '####.#R##.#',
      '#....G....#',
      '###########',
    ],
  },

  // =========================================================================
  // WORLD 5: STAR CITADEL (Master, Levels 21-30)
  // =========================================================================
  {
    id: 'w5-1',
    number: 21,
    tier: 'Master',
    title: 'Sapphire Vault',
    challengeTag: '🔑🔑🔑 Triple Keys',
    tip: 'Collect Gold, Ruby, and the brand-new Sapphire Key in order!',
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
    id: 'w5-2',
    number: 22,
    tier: 'Master',
    title: 'Starlight Portals',
    challengeTag: '🌀🌀🔑 Twin Warps',
    tip: 'Chain both purple and cyan portals to unlock the triple gates!',
    grid: [
      '###########',
      '#S..#k..#2#',
      '###.###.#.#',
      '#1..#2#.#.#',
      '###.#.#.#.#',
      '#*..#1#r#.#',
      '#.###G###.#',
      '#.....#R.E#',
      '###########',
    ],
  },
  {
    id: 'w5-3',
    number: 23,
    tier: 'Master',
    title: 'Cosmic Switchback',
    challengeTag: '🔘🌉🔑 Dual Bridges',
    tip: 'Cross the orange bridge, flip the switch, grab the key, and cross the blue bridge!',
    grid: [
      '###########',
      '#S..-..w.*#',
      '###.##.####',
      '#k..#..#..#',
      '#.###=###.#',
      '#...#.#...#',
      '###.#.#.###',
      '#E.G#.....#',
      '###########',
    ],
  },
  {
    id: 'w5-4',
    number: 24,
    tier: 'Master',
    title: 'Comet Iceway',
    challengeTag: '❄️🔑🌀 Ice + Portals',
    tip: 'Glide along the comet ice tracks and warp to the keys!',
    grid: [
      '###########',
      '#S.~~~.1#*#',
      '##.###.####',
      '#..#1.~~.k#',
      '#.##.###.##',
      '#..~~.~~..#',
      '##.#~~~#.##',
      '#r.#.G.#.E#',
      '##.#.###R##',
      '#.........#',
      '###########',
    ],
  },
  {
    id: 'w5-5',
    number: 25,
    tier: 'Master',
    title: 'Nebula One-Way',
    challengeTag: '➡️🔑🔘 Boost + Switch',
    tip: 'Use the one-way boost arrows to loop around after hitting the switch!',
    grid: [
      '###########',
      '#S..>...w.#',
      '###.###.#.#',
      '#k..#...v.#',
      '#.###.###.#',
      '#.#*..#...#',
      '#.#.###=###',
      '#...<..G.E#',
      '###########',
    ],
  },
  {
    id: 'w5-6',
    number: 26,
    tier: 'Master',
    title: 'Orbit Bridges',
    challengeTag: '🔘🌀🔑 Portal Switch',
    tip: 'Warp into the bridge control room, flip the switch, and race for the Ruby Key!',
    grid: [
      '#############',
      '#S..#1.w.#k*#',
      '###.#####.###',
      '#1..#.......#',
      '#.###=#####.#',
      '#*..#...#r..#',
      '#.###.#.###.#',
      '#.....#G#R.E#',
      '#.#####.#.###',
      '#...........#',
      '#############',
    ],
  },
  {
    id: 'w5-7',
    number: 27,
    tier: 'Master',
    title: 'Meteor Slide',
    challengeTag: '❄️➡️🔑 Ice + Boost',
    tip: 'Combine slippery ice slides with one-way turbo arrows!',
    grid: [
      '#############',
      '#S.~~~.>..k.#',
      '##.###.##.#.#',
      '#..#...#v.#.#',
      '#.##.###.##.#',
      '#.*..~~~....#',
      '####.###.##.#',
      '#E.G.....<..#',
      '#############',
    ],
  },
  {
    id: 'w5-8',
    number: 28,
    tier: 'Master',
    title: 'Triple Warp Spire',
    challengeTag: '🌀🌀🔑🔑🔑 Spire',
    tip: 'Use both portals to collect all 3 keys — Gold, Ruby, and Sapphire!',
    grid: [
      '#############',
      '#S..#k..#2.*#',
      '###.#.#.#.###',
      '#1..#2..#r..#',
      '#.###.#.###.#',
      '#*..1.b.#G..#',
      '#.###.###.###',
      '#.......#RBE#',
      '#.#######.###',
      '#...........#',
      '#############',
    ],
  },
  {
    id: 'w5-9',
    number: 29,
    tier: 'Master',
    title: 'Galactic Fortress',
    challengeTag: '❄️🔘🌀🔑 Fortress',
    tip: 'Slide across the frozen moat, warp to the switch, and unlock the twin gates!',
    grid: [
      '#############',
      '#S.~~~.1#w.*#',
      '##.#####.###.',
      '#..#1..#....#',
      '#.##.###=##.#',
      '#k.#..~~..#r#',
      '##.####.###.#',
      '#.*...#G#R.E#',
      '#.#####.###.#',
      '#...........#',
      '#############',
    ],
  },
  {
    id: 'w5-10',
    number: 30,
    tier: 'Master',
    title: 'Cosmic Grandmaster',
    challengeTag: '👑🌌 Ultimate Maze',
    tip: 'Every challenge in one grand finale — Gold, Ruby & Sapphire keys, portals, switches, arrows, and ice!',
    grid: [
      '#############',
      '#S.~~~1#w..*#',
      '##.#####.####',
      '#k.#1.......#',
      '##.#.###=##.#',
      '#..>...#r.#b#',
      '#.####.###.##',
      '#.*....GR.BE#',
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
): { ok: true } | { ok: false; reason: 'blocked-wall' | 'blocked-gate' | 'blocked-arrow' | 'blocked-chasm'; message: string } {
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
 * Execute one player move in `dir`. Handles keys, gates, switches, portals,
 * one-way arrows, bonus gems, and slippery ice slides.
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
  let gems = state.gems.slice();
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
      event = event || 'unlock';
      message = message || `Unlocked the ${KEY_NAME[GATE_BIT[ch]].replace('Key', 'Gate')}!`;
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
      if (landed === 'E' || landed === '1' || landed === '2') break;
    }
  }

  // Magic Portal warp (if landed on '1' or '2')
  const landedTile = tileAt(level, cx, cy);
  if (landedTile === '1' || landedTile === '2') {
    const partner = findPortalPartner(level, landedTile, cx, cy);
    if (partner) {
      cx = partner.x;
      cy = partner.y;
      trail.push({ x: cx, y: cy });
      event = 'portal';
      message = landedTile === '1' ? 'Whoosh! Warped through the Purple Portal!' : 'Whoosh! Warped through the Cyan Portal!';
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
 * State-space BFS solver over (x, y, keys, bridgeOn).
 * Finds the exact shortest sequence of moves to reach the Castle ('E')
 * from any current state! Powers both unit-test verification and the 💡 Hint trail.
 */
export function solveQuest(level: QuestLevel, startState?: QuestState): SolutionStep[] | null {
  const init = startState || initialQuestState(level);
  if (init.won) return [];

  const encode = (s: QuestState) => `${s.x},${s.y},${s.keys},${s.bridgeOn ? 1 : 0}`;
  const startKey = encode(init);
  const visited = new Set<string>([startKey]);

  interface Node {
    state: QuestState;
    parent: Node | null;
    step: SolutionStep | null;
  }

  const queue: Node[] = [{ state: init, parent: null, step: null }];
  let head = 0;
  let guard = 0;

  while (head < queue.length && guard++ < 25000) {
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

/** Generate a fresh, verified-solvable endless challenge maze for any tier. */
export function generateEndlessQuest(tier: QuestTier, seed: number): QuestLevel {
  // Deterministic PRNG (mulberry32)
  let t = seed >>> 0;
  const rng = () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };

  const sizeMap: Record<QuestTier, number> = {
    Junior: 9,
    Beginner: 11,
    Intermediate: 11,
    Advanced: 13,
    Master: 13,
    Grandmaster: 15,
    Mythic: 15,
    Titan: 15,
    Cosmic: 17,
    Immortal: 17,
  };
  const N = sizeMap[tier];

  for (let attempt = 0; attempt < 25; attempt++) {
    // Carve a classic odd-grid perfect maze
    const g: string[][] = Array.from({ length: N }, () => Array<string>(N).fill('#'));
    const visited: boolean[][] = Array.from({ length: N }, () => Array<boolean>(N).fill(false));
    const stack: [number, number][] = [[1, 1]];
    g[1][1] = '.';
    visited[1][1] = true;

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
        if (nx > 0 && ny > 0 && nx < N - 1 && ny < N - 1 && !visited[ny][nx]) {
          opts.push([nx, ny, cx + deltas[i][0] / 2, cy + deltas[i][1] / 2]);
        }
      }
      if (opts.length === 0) {
        stack.pop();
        continue;
      }
      const pick = opts[Math.floor(rng() * opts.length)];
      g[pick[3]][pick[2]] = '.';
      g[pick[1]][pick[0]] = '.';
      visited[pick[1]][pick[0]] = true;
      stack.push([pick[0], pick[1]]);
    }

    // Open 2 extra loops so puzzles have fun routing choices
    for (let k = 0; k < 2; k++) {
      const rx = 2 + Math.floor(rng() * (N - 4));
      const ry = 2 + Math.floor(rng() * (N - 4));
      if (g[ry][rx] === '#') {
        const horiz = g[ry][rx - 1] === '.' && g[ry][rx + 1] === '.';
        const vert = g[ry - 1][rx] === '.' && g[ry + 1][rx] === '.';
        if (horiz || vert) g[ry][rx] = '.';
      }
    }

    g[1][1] = 'S';
    g[N - 2][N - 2] = 'E';

    // Collect open candidate cells (excluding start/exit)
    const openCells: { x: number; y: number }[] = [];
    for (let y = 1; y < N - 1; y++) {
      for (let x = 1; x < N - 1; x++) {
        if (g[y][x] === '.' && !(x === 1 && y === 1) && !(x === N - 2 && y === N - 2)) {
          openCells.push({ x, y });
        }
      }
    }
    const takeRandom = () => {
      if (openCells.length === 0) return null;
      const idx = Math.floor(rng() * openCells.length);
      return openCells.splice(idx, 1)[0];
    };

    // Place a Gold Gate adjacent to exit (or near it) and a Gold Key elsewhere
    const exitAdj = [
      { x: N - 3, y: N - 2 },
      { x: N - 2, y: N - 3 },
    ].filter((p) => g[p.y][p.x] === '.');
    if (exitAdj.length === 1) {
      g[exitAdj[0].y][exitAdj[0].x] = 'G';
      const keySpot = takeRandom();
      if (keySpot) g[keySpot.y][keySpot.x] = 'k';
    }

    // Add tier-specific challenge mechanics
    let challengeTag = '🔑 Random Key Quest';
    if (tier === 'Beginner' || tier === 'Intermediate' || tier === 'Advanced') {
      const p1 = takeRandom();
      const p2 = takeRandom();
      if (p1 && p2) {
        g[p1.y][p1.x] = '1';
        g[p2.y][p2.x] = '1';
        challengeTag = '🔑🌀 Portal + Key Quest';
      }
    }
    if (tier === 'Intermediate' || tier === 'Advanced') {
      const sw = takeRandom();
      if (sw) g[sw.y][sw.x] = 'w';
      challengeTag = '🔑🌀🔘 Switch + Portal Quest';
    }
    if (tier === 'Advanced') {
      for (let i = 0; i < 4; i++) {
        const ice = takeRandom();
        if (ice) g[ice.y][ice.x] = '~';
      }
      challengeTag = '❄️🔑🌀 Frost Mashup';
    }

    // Add 2 bonus gems
    for (let i = 0; i < 2; i++) {
      const gem = takeRandom();
      if (gem) g[gem.y][gem.x] = '*';
    }

    const candidate: QuestLevel = {
      id: `endless-${tier}-${seed}-${attempt}`,
      number: 99,
      tier,
      title: `${worldForTier(tier).worldName} Bonus`,
      challengeTag,
      tip: 'A freshly generated challenge maze — find the key and reach the castle!',
      grid: g.map((row) => row.join('')),
      isEndless: true,
    };

    const sol = solveQuest(candidate);
    if (sol && sol.length >= 6) {
      return candidate;
    }
  }

  // Fallback to a curated level of the same tier (guaranteed solvable)
  return QUEST_LEVELS.find((l) => l.tier === tier) || QUEST_LEVELS[0];
}

interface HardMazeSpec {
  id: string;
  number: number;
  tier: 'Grandmaster' | 'Mythic' | 'Titan' | 'Cosmic' | 'Immortal';
  title: string;
  challengeTag: string;
  tip: string;
  size: 13 | 15 | 17;
  seed: number;
  keysCount: 1 | 2 | 3;
  portalsCount: 1 | 2;
  hasSwitch: boolean;
  iceCount: number;
}

const HARD_MAZE_SPECS: HardMazeSpec[] = [
  // World 6: Dragon Peak (Grandmaster, Levels 31-40)
  { id: 'w6-1', number: 31, tier: 'Grandmaster', title: 'Dragon Gatehouse', challengeTag: '🐉🔑🔑 13×13 Twin Keys', tip: 'Explore the deep dragon corridors to find both Gold and Ruby keys!', size: 13, seed: 6101, keysCount: 2, portalsCount: 1, hasSwitch: false, iceCount: 0 },
  { id: 'w6-2', number: 32, tier: 'Grandmaster', title: 'Ember Bridges', challengeTag: '🐉🔘🔑 13×13 Switch', tip: 'Flip the magma switch to raise the dragon bridge before heading to the castle!', size: 13, seed: 6209, keysCount: 2, portalsCount: 1, hasSwitch: true, iceCount: 0 },
  { id: 'w6-3', number: 33, tier: 'Grandmaster', title: 'Wyvern Warps', challengeTag: '🐉🌀🌀 13×13 Dual Warp', tip: 'Chain both purple and cyan portals across the dragon cliffs!', size: 13, seed: 6317, keysCount: 2, portalsCount: 2, hasSwitch: false, iceCount: 2 },
  { id: 'w6-4', number: 34, tier: 'Grandmaster', title: 'Obsidian Vault', challengeTag: '🐉🔑🔑🔑 13×13 3-Key', tip: 'Unlock Gold, Ruby, and Sapphire gates deep inside the vault!', size: 13, seed: 6425, keysCount: 3, portalsCount: 1, hasSwitch: false, iceCount: 2 },
  { id: 'w6-5', number: 35, tier: 'Grandmaster', title: 'Frostfire Ridge', challengeTag: '🐉❄️🔘 13×13 Ice+Switch', tip: 'Slide past the icy ridge, hit the switch, and claim the dragon keys!', size: 13, seed: 6533, keysCount: 2, portalsCount: 1, hasSwitch: true, iceCount: 5 },
  { id: 'w6-6', number: 36, tier: 'Grandmaster', title: 'Twin Spire Cavern', challengeTag: '🐉🌀🔑🔑🔑 15×15 Spire', tip: 'Welcome to 15×15! Use both portals to hunt down all 3 keys!', size: 15, seed: 6641, keysCount: 3, portalsCount: 2, hasSwitch: false, iceCount: 3 },
  { id: 'w6-7', number: 37, tier: 'Grandmaster', title: 'Lava Crossing', challengeTag: '🐉🔘🌀 15×15 Crossing', tip: 'Find the hidden switch in the far corner to raise the castle bridge!', size: 15, seed: 6749, keysCount: 2, portalsCount: 2, hasSwitch: true, iceCount: 3 },
  { id: 'w6-8', number: 38, tier: 'Grandmaster', title: 'Cinder Glacier', challengeTag: '🐉❄️🔑🔑 15×15 Ice', tip: 'Navigate the wide 15×15 glacier maze using ice slides and portals!', size: 15, seed: 6857, keysCount: 2, portalsCount: 2, hasSwitch: true, iceCount: 7 },
  { id: 'w6-9', number: 39, tier: 'Grandmaster', title: 'Drake Citadel', challengeTag: '🐉🔑🔑🔑🔘 15×15 Citadel', tip: 'Three keys AND a switch bridge stand between you and the castle!', size: 15, seed: 6965, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 4 },
  { id: 'w6-10', number: 40, tier: 'Grandmaster', title: 'Dragon King Keep', challengeTag: '🐉👑 15×15 Boss Maze', tip: 'Conquer Dragon Peak with every skill you have learned!', size: 15, seed: 7073, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 6 },

  // World 7: Mythic Labyrinth (Mythic, Levels 41-50)
  { id: 'w7-1', number: 41, tier: 'Mythic', title: 'Hall of Echoes', challengeTag: '👑🔑🔑🔑 15×15 Mythic', tip: 'A giant 15×15 mythic labyrinth — grab all 3 keys and trace your path!', size: 15, seed: 8103, keysCount: 3, portalsCount: 2, hasSwitch: false, iceCount: 4 },
  { id: 'w7-2', number: 42, tier: 'Mythic', title: 'Starlight Switches', challengeTag: '👑🔘🌀🌀 15×15 Switches', tip: 'Warp across chambers to toggle the mythic bridge and grab every key!', size: 15, seed: 8211, keysCount: 2, portalsCount: 2, hasSwitch: true, iceCount: 5 },
  { id: 'w7-3', number: 43, tier: 'Mythic', title: 'Crystal Mirror', challengeTag: '👑❄️🌀🔑 15×15 Mirror', tip: 'Slippery crystal corridors paired with twin portals!', size: 15, seed: 8319, keysCount: 3, portalsCount: 2, hasSwitch: false, iceCount: 8 },
  { id: 'w7-4', number: 44, tier: 'Mythic', title: 'Golden Catacombs', challengeTag: '👑🔑🔑🔑🔘 15×15 Vault', tip: 'Deep in the catacombs: 3 keys, 2 portal pairs, and a drawbridge!', size: 15, seed: 8427, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 4 },
  { id: 'w7-5', number: 45, tier: 'Mythic', title: 'Phoenix Passage', challengeTag: '👑🔘❄️🔑 15×15 Trial', tip: 'Master both ice slides and lava bridges in one giant maze!', size: 15, seed: 8535, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 7 },
  { id: 'w7-6', number: 46, tier: 'Mythic', title: 'Aether Nexus', challengeTag: '👑🌀🌀🔑🔑🔑 15×15 Nexus', tip: 'Use the twin warp nexus to reach locked vaults across the board!', size: 15, seed: 8643, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 6 },
  { id: 'w7-7', number: 47, tier: 'Mythic', title: 'Titan Bridge', challengeTag: '👑🔘🔑🔑🔑 15×15 Titan', tip: 'Every key is tucked in a different wing of the Titan Labyrinth!', size: 15, seed: 8751, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 5 },
  { id: 'w7-8', number: 48, tier: 'Mythic', title: 'Glacier Crown', challengeTag: '👑❄️❄️🔑🔑🔑 15×15 Ice', tip: 'Watch your footing on the frozen mythic floors!', size: 15, seed: 8859, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 9 },
  { id: 'w7-9', number: 49, tier: 'Mythic', title: 'Celestial Gauntlet', challengeTag: '👑🌌🔑🔑🔑 15×15 Gauntlet', tip: 'One step from the crown — solve all 3 keys, portals, ice, and switch!', size: 15, seed: 8967, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 8 },
  { id: 'w7-10', number: 50, tier: 'Mythic', title: 'Rowan’s Mythic Crown', challengeTag: '👑🏆 Level 50 Finale', tip: 'The ultimate 15×15 Mythic Crown challenge — only true Maze Masters reach here!', size: 15, seed: 9075, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 9 },

  // World 8: Atlantis Depths (Titan, Levels 51-60)
  { id: 'w8-1', number: 51, tier: 'Titan', title: 'Sunken Archway', challengeTag: '🌊🔑🔑🔑 15×15 Ocean', tip: 'Dive into Atlantis! Hunt down all 3 keys hidden across the sunken halls!', size: 15, seed: 10103, keysCount: 3, portalsCount: 2, hasSwitch: false, iceCount: 4 },
  { id: 'w8-2', number: 52, tier: 'Titan', title: 'Coral Switchboard', challengeTag: '🌊🔘🌀🌀 15×15 Switch', tip: 'Flip the ocean switch to raise the coral bridge across the abyss!', size: 15, seed: 10211, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 4 },
  { id: 'w8-3', number: 53, tier: 'Titan', title: 'Abyssal Whirlpool', challengeTag: '🌊🌀❄️🔑 15×15 Vortex', tip: 'Warp through twin ocean portals and glide across slick reef currents!', size: 15, seed: 10319, keysCount: 3, portalsCount: 2, hasSwitch: false, iceCount: 8 },
  { id: 'w8-4', number: 54, tier: 'Titan', title: 'Trident Treasury', challengeTag: '🌊🔑🔑🔑🔘 15×15 Vault', tip: 'Unlock all three royal vaults deep inside Poseidon’s treasury!', size: 15, seed: 10427, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 6 },
  { id: 'w8-5', number: 55, tier: 'Titan', title: 'Kraken Trench', challengeTag: '🌊❄️🔘🔑 15×15 Trench', tip: 'Watch out for slippery trench currents on your way to the switch!', size: 15, seed: 10535, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 9 },
  { id: 'w8-6', number: 56, tier: 'Titan', title: 'Pearl Sanctum', challengeTag: '🌊🌀🌀🔑🔑🔑 15×15 Sanctum', tip: 'Use both sea portals to reach the locked pearl chambers!', size: 15, seed: 10643, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 6 },
  { id: 'w8-7', number: 57, tier: 'Titan', title: 'Tidal Lock', challengeTag: '🌊🔘🔑🔑🔑 15×15 Lock', tip: 'Trigger the tidal switch and gather every key before the exit!', size: 15, seed: 10751, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 7 },
  { id: 'w8-8', number: 58, tier: 'Titan', title: 'Glacial Reef', challengeTag: '🌊❄️❄️🌀 15×15 Frost', tip: 'A frozen underwater reef — plan every ice slide carefully!', size: 15, seed: 10859, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 10 },
  { id: 'w8-9', number: 59, tier: 'Titan', title: 'Leviathan Gate', challengeTag: '🌊🔑🔑🔑🔘❄️ 15×15 Gate', tip: 'Three keys, twin portals, ice, and a drawbridge guard the Leviathan Gate!', size: 15, seed: 10967, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 8 },
  { id: 'w8-10', number: 60, tier: 'Titan', title: 'Atlantis Throne', challengeTag: '🌊👑 World 8 Boss', tip: 'Claim the Crown of Atlantis to unlock the giant 17×17 Cosmic Worlds!', size: 15, seed: 11075, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 9 },

  // World 9: Nebula Vault (Cosmic, Levels 61-70, 17×17!)
  { id: 'w9-1', number: 61, tier: 'Cosmic', title: 'Starport Entry', challengeTag: '☄️🔑🔑 17×17 Cosmic', tip: 'Welcome to 17×17 Giant Mazes! Trace the cosmic halls to find both keys!', size: 17, seed: 12101, keysCount: 2, portalsCount: 2, hasSwitch: false, iceCount: 4 },
  { id: 'w9-2', number: 62, tier: 'Cosmic', title: 'Comet Bridge', challengeTag: '☄️🔘🔑🔑 17×17 Bridge', tip: 'Find the starlight switch in this huge 17×17 maze to raise the bridge!', size: 17, seed: 12209, keysCount: 2, portalsCount: 2, hasSwitch: true, iceCount: 5 },
  { id: 'w9-3', number: 63, tier: 'Cosmic', title: 'Wormhole Crossing', challengeTag: '☄️🌀🌀🔑🔑🔑 17×17 Warp', tip: 'Chain twin wormhole portals across the giant nebula vault!', size: 17, seed: 12317, keysCount: 3, portalsCount: 2, hasSwitch: false, iceCount: 6 },
  { id: 'w9-4', number: 64, tier: 'Cosmic', title: 'Supernova Vault', challengeTag: '☄️🔑🔑🔑🔘 17×17 Vault', tip: 'All 3 keys plus a cosmic switch hidden across 17×17 corridors!', size: 17, seed: 12425, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 6 },
  { id: 'w9-5', number: 65, tier: 'Cosmic', title: 'Zero-G Ice Ring', challengeTag: '☄️❄️❄️🔑🔑 17×17 Ice', tip: 'Glide across icy asteroid rings while hunting down the keys!', size: 17, seed: 12533, keysCount: 2, portalsCount: 2, hasSwitch: true, iceCount: 10 },
  { id: 'w9-6', number: 66, tier: 'Cosmic', title: 'Pulsar Chambers', challengeTag: '☄️🌀🔘🔑🔑🔑 17×17 Pulsar', tip: 'Explore every quadrant of the Pulsar Chambers for all 3 keys!', size: 17, seed: 12641, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 7 },
  { id: 'w9-7', number: 67, tier: 'Cosmic', title: 'Meteor Labyrinth', challengeTag: '☄️🔑🔑🔑❄️ 17×17 Meteor', tip: 'Massive 17×17 branching routes — use portals to cut across fast!', size: 17, seed: 12749, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 8 },
  { id: 'w9-8', number: 68, tier: 'Cosmic', title: 'Eclipse Mirror', challengeTag: '☄️❄️🌀🔑🔑🔑 17×17 Eclipse', tip: 'Slippery cosmic ice meets twin wormholes and triple locks!', size: 17, seed: 12857, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 11 },
  { id: 'w9-9', number: 69, tier: 'Cosmic', title: 'Quasar Fortress', challengeTag: '☄️🔘🌀🔑🔑🔑 17×17 Fortress', tip: 'Unlock all three gates and power the bridge to escape the fortress!', size: 17, seed: 12965, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 9 },
  { id: 'w9-10', number: 70, tier: 'Cosmic', title: 'Nebula Core', challengeTag: '☄️👑 World 9 Boss', tip: 'Conquer the 17×17 Nebula Core to reach Olympus Summit!', size: 17, seed: 13073, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 10 },

  // World 10: Olympus Summit (Immortal, Levels 71-80, 17×17!)
  { id: 'w10-1', number: 71, tier: 'Immortal', title: 'Cloud Gate', challengeTag: '⚡🔑🔑🔑 17×17 Olympus', tip: 'Ascend Olympus Summit! Three legendary keys await in the clouds!', size: 17, seed: 14103, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 7 },
  { id: 'w10-2', number: 72, tier: 'Immortal', title: 'Thunderbolt Hall', challengeTag: '⚡🔘🌀🔑🔑🔑 17×17 Hall', tip: 'Flip the thunder switch and ride twin lightning portals!', size: 17, seed: 14211, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 8 },
  { id: 'w10-3', number: 73, tier: 'Immortal', title: 'Sun Chariot Maze', challengeTag: '⚡❄️🌀🔑🔑🔑 17×17 Chariot', tip: 'Master slippery sky-ice and triple locks across 17×17 corridors!', size: 17, seed: 14319, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 11 },
  { id: 'w10-4', number: 74, tier: 'Immortal', title: 'Aegis Vault', challengeTag: '⚡🔑🔑🔑🔘 17×17 Vault', tip: 'Every wing of the Aegis Vault hides a crucial key or switch!', size: 17, seed: 14427, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 9 },
  { id: 'w10-5', number: 75, tier: 'Immortal', title: 'Pegasus Bridge', challengeTag: '⚡🔘❄️🔑🔑🔑 17×17 Bridge', tip: 'Raise the sky bridge and glide over frost-lined halls!', size: 17, seed: 14535, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 10 },
  { id: 'w10-6', number: 76, tier: 'Immortal', title: 'Golden Pantheon', challengeTag: '⚡🌀🌀🔑🔑🔑 17×17 Pantheon', tip: 'Navigate the grandest twin-portal labyrinth on Olympus!', size: 17, seed: 14643, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 9 },
  { id: 'w10-7', number: 77, tier: 'Immortal', title: 'Stormfront Spire', challengeTag: '⚡❄️🔘🔑🔑🔑 17×17 Spire', tip: 'Ice, portals, switch, and 3 gates — stay sharp!', size: 17, seed: 14751, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 12 },
  { id: 'w10-8', number: 78, tier: 'Immortal', title: 'Titan’s Keep', challengeTag: '⚡🔑🔑🔑🌀🔘 17×17 Keep', tip: 'Deep inside Titan’s Keep — trace each branch before diving in!', size: 17, seed: 14859, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 11 },
  { id: 'w10-9', number: 79, tier: 'Immortal', title: 'Hall of Legends', challengeTag: '⚡🌌🔑🔑🔑 17×17 Trial', tip: 'Penultimate challenge! One maze left before the Immortal Crown!', size: 17, seed: 14967, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 12 },
  { id: 'w10-10', number: 80, tier: 'Immortal', title: 'Rowan’s Immortal Crown', challengeTag: '⚡🏆 Level 80 Finale', tip: 'The ultimate 17×17 Olympus Summit finale — true Maze Legends conquer here!', size: 17, seed: 15075, keysCount: 3, portalsCount: 2, hasSwitch: true, iceCount: 12 },
];

function buildCuratedHardMaze(spec: HardMazeSpec): QuestLevel {
  const N = spec.size;
  for (let attempt = 0; attempt < 30; attempt++) {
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
      const deltas: [number, number][] = [[0, -2], [2, 0], [0, 2], [-2, 0]];
      for (let i = 0; i < deltas.length; i++) {
        const nx = cx + deltas[i][0];
        const ny = cy + deltas[i][1];
        if (nx > 0 && ny > 0 && nx < N - 1 && ny < N - 1 && !vis[ny][nx]) {
          opts.push([nx, ny, cx + deltas[i][0] / 2, cy + deltas[i][1] / 2]);
        }
      }
      if (!opts.length) { stack.pop(); continue; }
      const pick = opts[Math.floor(rng() * opts.length)];
      g[pick[3]][pick[2]] = '.';
      g[pick[1]][pick[0]] = '.';
      vis[pick[1]][pick[0]] = true;
      stack.push([pick[0], pick[1]]);
    }

    // Add 3 strategic loops for rich branching routes
    for (let k = 0; k < 3; k++) {
      const rx = 2 + Math.floor(rng() * (N - 4));
      const ry = 2 + Math.floor(rng() * (N - 4));
      if (g[ry][rx] === '#') {
        if ((g[ry][rx - 1] === '.' && g[ry][rx + 1] === '.') || (g[ry - 1][rx] === '.' && g[ry + 1][rx] === '.')) {
          g[ry][rx] = '.';
        }
      }
    }

    g[1][1] = 'S';
    g[N - 2][N - 2] = 'E';

    // Find shortest path from S to E on the bare maze so we can place gates right on the approach to E!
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
    if (!baseSol || baseSol.length < 16) continue;

    // Collect candidate open cells away from S and E
    const openCells: { x: number; y: number }[] = [];
    for (let y = 1; y < N - 1; y++) {
      for (let x = 1; x < N - 1; x++) {
        if (g[y][x] === '.' && (x + y > 3) && !(x === N - 2 && y === N - 2)) {
          openCells.push({ x, y });
        }
      }
    }
    const takeFar = () => {
      if (!openCells.length) return null;
      const idx = Math.floor(rng() * openCells.length);
      return openCells.splice(idx, 1)[0];
    };

    // Place gates near the end of the solution path (before E) and keys in other branches!
    const gateSymbols = ['G', 'R', 'B'].slice(0, spec.keysCount);
    const keySymbols = ['k', 'r', 'b'].slice(0, spec.keysCount);
    const reserved = new Set<string>(['1,1', `${N - 2},${N - 2}`]);

    for (let gi = 0; gi < gateSymbols.length; gi++) {
      const stepIdx = Math.max(2, baseSol.length - 2 - gi * 2);
      const cell = baseSol[stepIdx];
      const ck = `${cell.x},${cell.y}`;
      if (g[cell.y][cell.x] === '.' && !reserved.has(ck)) {
        g[cell.y][cell.x] = gateSymbols[gi];
        reserved.add(ck);
        // Remove from openCells
        const oi = openCells.findIndex((p) => p.x === cell.x && p.y === cell.y);
        if (oi >= 0) openCells.splice(oi, 1);
      }
    }

    if (spec.hasSwitch) {
      const swGateIdx = Math.max(2, baseSol.length - 2 - gateSymbols.length * 2);
      const cell = baseSol[swGateIdx];
      const ck = `${cell.x},${cell.y}`;
      if (g[cell.y][cell.x] === '.' && !reserved.has(ck)) {
        g[cell.y][cell.x] = '=';
        reserved.add(ck);
        const oi = openCells.findIndex((p) => p.x === cell.x && p.y === cell.y);
        if (oi >= 0) openCells.splice(oi, 1);
      }
      const sw = takeFar();
      if (sw) g[sw.y][sw.x] = 'w';
    }

    for (let ki = 0; ki < keySymbols.length; ki++) {
      const spot = takeFar();
      if (spot) g[spot.y][spot.x] = keySymbols[ki];
    }

    for (let pi = 0; pi < spec.portalsCount; pi++) {
      const p1 = takeFar();
      const p2 = takeFar();
      const sym = pi === 0 ? '1' : '2';
      if (p1 && p2) {
        g[p1.y][p1.x] = sym;
        g[p2.y][p2.x] = sym;
      }
    }

    for (let ii = 0; ii < spec.iceCount; ii++) {
      const ice = takeFar();
      if (ice) g[ice.y][ice.x] = '~';
    }

    // 3 Bonus Gems
    for (let gi = 0; gi < 3; gi++) {
      const gem = takeFar();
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

  return generateEndlessQuest(spec.tier, spec.seed);
}

QUEST_LEVELS.push(...HARD_MAZE_SPECS.map(buildCuratedHardMaze));
