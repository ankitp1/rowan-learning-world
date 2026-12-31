import { lazy } from 'react';
import type { MiniApp } from './types';

/**
 * The mini-app registry. Adding a game = add a folder under src/apps and one
 * entry here. The hub, missions, Parent Mode toggles and reports pick it up.
 */
export const APPS: MiniApp[] = [
  // ---- Reading Island (New Reading Accelerators first, in skill order!) ----
  {
    id: 'word-ladder', title: 'Word Ladder Climber', subject: 'reading', icon: '🪜',
    blurb: 'Change 1 letter at a time to climb from CAT → HAT → HOT → HUT',
    skills: ['read.cvc.a', 'read.cvc.i', 'read.cvc.o', 'read.cvc.e', 'read.cvc.u'],
    component: lazy(() => import('../apps/WordLadder')),
  },
  {
    id: 'magic-e-wand', title: 'Magic-E Wand', subject: 'reading', icon: '🪄',
    blurb: 'Wave the silent "e" wand to turn cap → cape, kit → kite, hop → hope!',
    skills: ['read.silent-e'],
    component: lazy(() => import('../apps/MagicEWand')),
  },
  {
    id: 'sentence-train', title: 'Sentence Train', subject: 'reading', icon: '🚂',
    blurb: 'Hitch word cars in order to build and read real 3–5 word sentences',
    skills: ['read.sight', 'read.comp.sequence'],
    component: lazy(() => import('../apps/SentenceTrain')),
  },
  {
    id: 'mini-story-reader', title: 'Mini Story Reader', subject: 'reading', icon: '📖',
    blurb: 'Read 3-page decodable picture books — tap any word if you need help!',
    skills: ['read.sight', 'read.comp.recall'],
    component: lazy(() => import('../apps/MiniStoryReader')),
  },
  {
    id: 'word-builder', title: 'Word Builder', subject: 'reading', icon: '🔤',
    blurb: 'Build words from letters',
    skills: ['read.cvc.a', 'read.cvc.i', 'read.cvc.o', 'read.cvc.e', 'read.cvc.u', 'read.dig.sh', 'read.dig.ch', 'read.dig.th',
      'read.dig.ck', 'read.blend.init', 'read.blend.final', 'read.silent-e'],
    component: lazy(() => import('../apps/WordBuilder')),
  },
  {
    id: 'blend-plank', title: 'Blend the Plank', subject: 'reading', icon: '🪵',
    blurb: 'Slide sounds together, find the picture',
    skills: ['read.cvc.a', 'read.cvc.i', 'read.cvc.o', 'read.cvc.e', 'read.cvc.u', 'read.dig.sh', 'read.dig.ch', 'read.dig.th',
      'read.dig.ck', 'read.blend.init', 'read.blend.final', 'read.silent-e'],
    component: lazy(() => import('../apps/BlendPlank')),
  },
  {
    id: 'sight-cannon', title: 'Sight-word Cannon', subject: 'reading', icon: '💥',
    blurb: 'Hear a word, fire at it',
    skills: ['read.sight'],
    component: lazy(() => import('../apps/SightCannon')),
  },
  {
    id: 'rhyme-ropes', title: 'Rhyme Ropes', subject: 'reading', icon: '🪢',
    blurb: 'Swing to the word that rhymes',
    skills: ['read.rhyme'],
    component: lazy(() => import('../apps/RhymeRopes')),
  },
  {
    id: 'group-names', title: 'Group Names', subject: 'reading', icon: '🦁',
    blurb: 'A pride of lions? A herd of cows?',
    skills: ['read.groups'],
    component: lazy(() => import('../apps/GroupNames')),
  },
  {
    id: 'captains-log', title: "Captain's Log", subject: 'reading', icon: '📜',
    blurb: 'Read the directions, then do them',
    skills: ['read.comp.follow'],
    component: lazy(() => import('../apps/CaptainsLog')),
  },
  {
    id: 'mystery-story', title: 'The Missing Map', subject: 'reading', icon: '🔍', place: 'mystery',
    blurb: 'Read, find clues, solve the case',
    skills: ['read.comp.recall', 'read.comp.sequence', 'read.comp.infer'],
    component: lazy(() => import('../apps/MysteryStory')),
  },

  // ---- Math Island (New Math Tricks games first, in skill order!) ----
  {
    id: 'frog-hop', title: 'Frog Hop Number Line', subject: 'math', icon: '🐸',
    blurb: 'Start at the bigger number, hop on, hop back & jump by 10s',
    skills: ['math.add.10', 'math.add.20', 'math.sub.10'],
    component: lazy(() => import('../apps/FrogHop')),
  },
  {
    id: 'make-ten-rocket', title: 'Make-a-10 Rocket', subject: 'math', icon: '🚀',
    blurb: 'Slide fuel cells to fill a 10-frame first — fast addition trick!',
    skills: ['math.make10', 'math.add.20'],
    component: lazy(() => import('../apps/MakeTenRocket')),
  },
  {
    id: 'twin-towers', title: 'Twin Towers', subject: 'math', icon: '🪞',
    blurb: 'Master doubles (6+6) and Twins + 1 near-doubles (6+7)',
    skills: ['math.add.10', 'math.add.20'],
    component: lazy(() => import('../apps/TwinTowers')),
  },
  {
    id: 'skip-speedway', title: 'Skip-Count Speedway', subject: 'math', icon: '⚡',
    blurb: 'Count by 2s, 5s, 10s and build numbers with 10-rods & 1-cubes',
    skills: ['math.count.20'],
    component: lazy(() => import('../apps/SkipCountSpeedway')),
  },
  {
    id: 'flash-dots', title: 'Flash Dot Detective', subject: 'math', icon: '👀',
    blurb: 'Spot dice and Ten-Frame patterns instantly without 1-by-1 counting',
    skills: ['math.count.10', 'math.count.20'],
    component: lazy(() => import('../apps/FlashDotDetective')),
  },
  {
    id: 'number-bridge', title: 'Number Bonds Bridge', subject: 'math', icon: '🌉',
    blurb: 'Fix the bridge: make 10',
    skills: ['math.make10'],
    component: lazy(() => import('../apps/NumberBridge')),
  },
  {
    id: 'coin-count', title: 'Coin Count', subject: 'math', icon: '🪙',
    blurb: 'Count and compare piles',
    skills: ['math.count.10', 'math.count.20', 'math.compare'],
    component: lazy(() => import('../apps/CoinCount')),
  },
  {
    id: 'treasure-add', title: 'Treasure Add', subject: 'math', icon: '🧰',
    blurb: 'Add to fill the chest',
    skills: ['math.add.5', 'math.add.10', 'math.make10', 'math.add.20'],
    component: lazy(() => import('../apps/TreasureAdd')),
  },
  {
    id: 'sneaky-thief', title: 'Sneaky Thief', subject: 'math', icon: '🐦',
    blurb: 'How many are left?',
    skills: ['math.sub.5', 'math.sub.10', 'math.sub.20'],
    component: lazy(() => import('../apps/SneakyThief')),
  },
  {
    id: 'sling-birds', title: 'Sling Birds Physics Lab', subject: 'games', icon: '🐦',
    blurb: 'Slingshot angles, simple machines, planet gravity & tower physics — 24 missions + sandbox!', skills: [],
    component: lazy(() => import('../apps/SlingBirds')),
  },
  {
    id: 'turbo-racer', title: 'Turbo Racer 3D', subject: 'games', icon: '🏎️',
    blurb: '3D racing with F1 Car, Superbike & Monster Truck — hills, ramps & big air jumps!', skills: [],
    component: lazy(() => import('../apps/TurboRacer')),
  },
  {
    id: 'tic-tac-toe', title: 'Tic-Tac-Toe', subject: 'games', icon: '❌',
    blurb: 'Play the helper or a grown-up', skills: [],
    component: lazy(() => import('../apps/TicTacToe')),
  },
  {
    id: 'wonder-trivia', title: 'Wonder Trivia', subject: 'games', icon: '🌍',
    blurb: 'Solo & 2-Player age-adaptive trivia from WonderPods', skills: [],
    component: lazy(() => import('../apps/WonderTrivia')),
  },
  {
    id: 'flag-capital-trivia', title: 'Flags & Capitals', subject: 'games', icon: '🚩',
    blurb: 'Country flags, capital cities, and famous world monuments', skills: [],
    component: lazy(() => import('../apps/FlagCapitalTrivia')),
  },
  {
    id: 'complete-the-flag', title: 'Complete the Flag', subject: 'games', icon: '🧩',
    blurb: 'Slot in the missing piece or stripe to finish world flags', skills: [],
    component: lazy(() => import('../apps/CompleteTheFlag')),
  },
  {
    id: 'geo-detective', title: 'Where in the World?', subject: 'games', icon: '🕵️',
    blurb: 'Follow clues across famous cities to catch the sneaky suspect', skills: [],
    component: lazy(() => import('../apps/GeoDetective')),
  },
  {
    id: 'passport', title: 'Travel Passport', subject: 'games', icon: '🛂',
    blurb: 'View and inspect all your collected world country stamps', skills: [],
    component: lazy(() => import('../apps/PassportBook')),
  },
  {
    id: 'world-explorer', title: 'World Explorer', subject: 'games', icon: '🗺️',
    blurb: 'Explore continents, oceans, and landmarks with maps', skills: [],
    component: lazy(() => import('../apps/WorldExplorer')),
  },
  {
    id: 'adventure-maze', title: 'Maze Quest', subject: 'games', icon: '🏰', place: 'brain',
    blurb: 'Gold, Ruby, Sapphire, Silver & Orange jewel keys, portals, switches & ice — 100 advanced mazes!', skills: [],
    component: lazy(() => import('../apps/AdventureMaze')),
  },
  {
    id: 'maze', title: 'Number Maze', subject: 'games', icon: '🌀', place: 'brain',
    blurb: 'Collect 1, 2, 3 in order, then escape — 4 difficulty levels', skills: [],
    component: lazy(() => import('../apps/Maze')),
  },
  {
    id: 'battleship', title: 'Battleship', subject: 'games', icon: '🚢', place: 'brain',
    blurb: 'Seek and sink the hidden fleet with coordinates', skills: [],
    component: lazy(() => import('../apps/Battleship')),
  },
  {
    id: 'rush-hour', title: 'Rush Hour Traffic', subject: 'games', icon: '🚗', place: 'brain',
    blurb: 'Slide the cars and clear the road for the red escape car', skills: [],
    component: lazy(() => import('../apps/RushHour')),
  },
  {
    id: 'robot-turtles', title: 'Robot Turtles', subject: 'games', icon: '🐢', place: 'brain',
    blurb: 'Code your turtle with lasers, river swims, crate bridges, super jumps & keys — 35 missions!', skills: [],
    component: lazy(() => import('../apps/RobotTurtles')),
  },
  {
    id: 'connect-four', title: 'Connect Four', subject: 'games', icon: '🔴', place: 'brain',
    blurb: 'Drop discs to connect 4 in a row — 1P or 2P couch mode', skills: [],
    component: lazy(() => import('../apps/ConnectFour')),
  },
  {
    id: 'track-builder', title: 'Track Builder', subject: 'games', icon: '🚂', place: 'brain',
    blurb: 'Spin the train tracks to guide the locomotive home — 86 rail puzzles', skills: [],
    component: lazy(() => import('../apps/TrackBuilder')),
  },
  {
    id: 'junior-sudoku', title: 'Junior Sudoku', subject: 'games', icon: '🧩', place: 'brain',
    blurb: '4×4 & 6×6 Animals, Shapes, and Numbers logic puzzles', skills: [],
    component: lazy(() => import('../apps/JuniorSudoku')),
  },
  {
    id: 'code-breaker', title: 'Code Breaker', subject: 'games', icon: '🔐', place: 'brain',
    blurb: 'Crack the secret code from the clues', skills: [],
    component: lazy(() => import('../apps/CodeBreaker.tsx')),
  },
  {
    id: 'hanoi', title: 'Tower Puzzle', subject: 'games', icon: '🗼', place: 'brain',
    blurb: 'Move the whole tower, one disk at a time', skills: [],
    component: lazy(() => import('../apps/Hanoi.tsx')),
  },
  {
    id: 'memory-match', title: 'Memory Match', subject: 'games', icon: '🃏', place: 'brain',
    blurb: 'Flip cards and find the pairs', skills: [],
    component: lazy(() => import('../apps/MemoryMatch')),
  },
  {
    id: 'echo', title: 'Echo Sequence', subject: 'games', icon: '🎵', place: 'brain',
    blurb: 'Watch, listen, then repeat the pattern', skills: [],
    component: lazy(() => import('../apps/Echo')),
  },
  {
    id: 'whats-missing', title: "What's Missing?", subject: 'games', icon: '🔎', place: 'brain',
    blurb: 'Look closely. Which one disappeared?', skills: [],
    component: lazy(() => import('../apps/WhatsMissing')),
  },
];

export const appById = (id: string) => APPS.find((a) => a.id === id);
