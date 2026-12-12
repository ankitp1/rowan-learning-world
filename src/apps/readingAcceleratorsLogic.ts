/**
 * Reading Accelerators Content & Logic Engine — powers 4 Science-of-Reading games:
 *  1. 🪜 Word Ladder Climber (Phonemic substitution: change 1 letter at a time)
 *  2. 🪄 Magic-E Wand (Short vowel -> Long vowel Bossy-E transformations)
 *  3. 🚂 Sentence Train (Build & read decodable 3-5 word sentences)
 *  4. 📖 Mini Story Reader (3-page decodable picture books with tap-any-word help)
 */

/* ============================================================================
 * 1. WORD LADDER CLIMBER
 * ============================================================================ */

export type LadderTier = 'onset' | 'vowel' | 'mix';

export interface LadderRung {
  word: string;
  emoji: string;
  clue: string;
  /** Index of the letter that changed from the previous rung (-1 for start rung) */
  changedIdx: number;
  /** Letter choices for the swapped slot */
  options: string[];
}

export interface WordLadderPuzzle {
  id: string;
  tier: LadderTier;
  title: string;
  rungs: LadderRung[];
}

export const LADDER_TIERS: { key: LadderTier; label: string; badge: string; color: string }[] = [
  { key: 'onset', label: 'First Sound', badge: '🌱', color: '#4ade80' },
  { key: 'vowel', label: 'Middle Vowel', badge: '🪜', color: '#38bdf8' },
  { key: 'mix', label: 'Sound Master', badge: '🏆', color: '#c084fc' },
];

export const WORD_LADDERS: WordLadderPuzzle[] = [
  {
    id: 'lad-1',
    tier: 'onset',
    title: 'The -AT Family',
    rungs: [
      { word: 'cat', emoji: '🐱', clue: 'A furry pet that meows', changedIdx: -1, options: [] },
      { word: 'hat', emoji: '🎩', clue: 'You wear it on your head', changedIdx: 0, options: ['h', 'b', 'm', 's'] },
      { word: 'bat', emoji: '🦇', clue: 'Flies at night in caves', changedIdx: 0, options: ['b', 'p', 'r', 'f'] },
      { word: 'mat', emoji: '🧶', clue: 'A rug by the door', changedIdx: 0, options: ['m', 'c', 't', 'd'] },
    ],
  },
  {
    id: 'lad-2',
    tier: 'onset',
    title: 'The -OG & -OP Climb',
    rungs: [
      { word: 'dog', emoji: '🐶', clue: 'A friendly pup that barks', changedIdx: -1, options: [] },
      { word: 'log', emoji: '🪵', clue: 'A fallen tree trunk', changedIdx: 0, options: ['l', 'f', 'h', 'b'] },
      { word: 'fog', emoji: '🌫️', clue: 'Cloudy mist outside', changedIdx: 0, options: ['f', 'd', 'p', 't'] },
      { word: 'hog', emoji: '🐷', clue: 'A big farm pig', changedIdx: 0, options: ['h', 's', 'r', 'm'] },
    ],
  },
  {
    id: 'lad-3',
    tier: 'onset',
    title: 'The -UN Rocket',
    rungs: [
      { word: 'sun', emoji: '☀️', clue: 'Shines bright in the sky', changedIdx: -1, options: [] },
      { word: 'run', emoji: '🏃', clue: 'Move your legs super fast', changedIdx: 0, options: ['r', 'b', 'f', 'g'] },
      { word: 'bun', emoji: '🍔', clue: 'Soft bread for a burger', changedIdx: 0, options: ['b', 's', 'm', 't'] },
      { word: 'fun', emoji: '🎉', clue: 'Playing games is so much ___!', changedIdx: 0, options: ['f', 'p', 'c', 'd'] },
    ],
  },
  {
    id: 'lad-4',
    tier: 'vowel',
    title: 'Vowel Hopper',
    rungs: [
      { word: 'hat', emoji: '🎩', clue: 'Wear it on your head', changedIdx: -1, options: [] },
      { word: 'hot', emoji: '🔥', clue: 'Fire and soup are very ___', changedIdx: 1, options: ['o', 'i', 'u', 'e'] },
      { word: 'hit', emoji: '⚾', clue: 'Swing the bat to ___ the ball', changedIdx: 1, options: ['i', 'a', 'u', 'o'] },
      { word: 'hut', emoji: '🛖', clue: 'A cozy little island house', changedIdx: 1, options: ['u', 'e', 'a', 'i'] },
    ],
  },
  {
    id: 'lad-5',
    tier: 'vowel',
    title: 'Bug to Bag',
    rungs: [
      { word: 'bug', emoji: '🐞', clue: 'A tiny crawling insect', changedIdx: -1, options: [] },
      { word: 'big', emoji: '🐘', clue: 'An elephant is very ___', changedIdx: 1, options: ['i', 'a', 'e', 'o'] },
      { word: 'bag', emoji: '🎒', clue: 'Pack your toys in a ___', changedIdx: 1, options: ['a', 'u', 'o', 'e'] },
      { word: 'beg', emoji: '🐶', clue: 'A puppy sits up to ___ for a treat', changedIdx: 1, options: ['e', 'i', 'u', 'o'] },
    ],
  },
  {
    id: 'lad-6',
    tier: 'mix',
    title: 'Cat to Cup',
    rungs: [
      { word: 'cat', emoji: '🐱', clue: 'A furry pet', changedIdx: -1, options: [] },
      { word: 'cap', emoji: '🧢', clue: 'A baseball ___', changedIdx: 2, options: ['p', 'n', 'b', 'g'] },
      { word: 'cup', emoji: '🥤', clue: 'Drink water from a ___', changedIdx: 1, options: ['u', 'o', 'i', 'e'] },
      { word: 'pup', emoji: '🐶', clue: 'A baby dog!', changedIdx: 0, options: ['p', 'c', 'm', 't'] },
    ],
  },
  {
    id: 'lad-7',
    tier: 'mix',
    title: 'Pig to Sun',
    rungs: [
      { word: 'pig', emoji: '🐷', clue: 'Says oink on the farm', changedIdx: -1, options: [] },
      { word: 'pin', emoji: '📌', clue: 'Holds paper on a board', changedIdx: 2, options: ['n', 't', 'p', 'd'] },
      { word: 'pan', emoji: '🍳', clue: 'Cook eggs in a ___', changedIdx: 1, options: ['a', 'e', 'o', 'u'] },
      { word: 'fan', emoji: '🌀', clue: 'Blows cool air', changedIdx: 0, options: ['f', 'm', 'r', 'v'] },
    ],
  },
  {
    id: 'lad-8',
    tier: 'mix',
    title: 'Bed to Bus',
    rungs: [
      { word: 'bed', emoji: '🛏️', clue: 'Sleep here at night', changedIdx: -1, options: [] },
      { word: 'red', emoji: '🔴', clue: 'The color of a fire truck', changedIdx: 0, options: ['r', 'f', 'w', 's'] },
      { word: 'rod', emoji: '🎣', clue: 'A fishing ___', changedIdx: 1, options: ['o', 'a', 'i', 'u'] },
      { word: 'rob', emoji: '🦝', clue: 'A sneaky raccoon might ___ snacks', changedIdx: 2, options: ['b', 'g', 't', 'p'] },
    ],
  },
];

/* ============================================================================
 * 2. MAGIC-E WAND (Short Vowel -> Long Vowel)
 * ============================================================================ */

export interface MagicEPair {
  id: string;
  vowel: 'a' | 'i' | 'o' | 'u';
  shortWord: string;
  shortEmoji: string;
  shortClue: string;
  longWord: string;
  longEmoji: string;
  longClue: string;
}

export const MAGIC_E_PAIRS: MagicEPair[] = [
  { id: 'me-1', vowel: 'a', shortWord: 'cap', shortEmoji: '🧢', shortClue: 'A hat with a brim', longWord: 'cape', longEmoji: '🦸', longClue: 'A superhero flies in a ___' },
  { id: 'me-2', vowel: 'a', shortWord: 'tap', shortEmoji: '🚰', shortClue: 'Water flows from a ___', longWord: 'tape', longEmoji: '📼', longClue: 'Sticky roll to fix paper' },
  { id: 'me-3', vowel: 'a', shortWord: 'can', shortEmoji: '🥫', shortClue: 'Soup comes in a tin ___', longWord: 'cane', longEmoji: '🍬', longClue: 'A sweet candy ___' },
  { id: 'me-4', vowel: 'a', shortWord: 'pan', shortEmoji: '🍳', shortClue: 'Cook pancakes in a ___', longWord: 'pane', longEmoji: '🪟', longClue: 'A glass window ___' },
  { id: 'me-5', vowel: 'i', shortWord: 'kit', shortEmoji: '🧰', shortClue: 'A tool ___', longWord: 'kite', longEmoji: '🪁', longClue: 'Flies high in the wind' },
  { id: 'me-6', vowel: 'i', shortWord: 'pin', shortEmoji: '📌', shortClue: 'A tiny push ___', longWord: 'pine', longEmoji: '🌲', longClue: 'A tall green ___ tree' },
  { id: 'me-7', vowel: 'i', shortWord: 'bit', shortEmoji: '🍪', shortClue: 'A little ___ of cookie', longWord: 'bite', longEmoji: '🦷', longClue: 'Take a crunchy ___' },
  { id: 'me-8', vowel: 'i', shortWord: 'fin', shortEmoji: '🦈', shortClue: 'A shark swims with its ___', longWord: 'fine', longEmoji: '👌', longClue: 'Feeling great and ___' },
  { id: 'me-9', vowel: 'o', shortWord: 'hop', shortEmoji: '🐸', shortClue: 'Frogs love to ___', longWord: 'hope', longEmoji: '🌟', longClue: 'Make a wish and ___' },
  { id: 'me-10', vowel: 'o', shortWord: 'not', shortEmoji: '🚫', shortClue: 'Means no or ___', longWord: 'note', longEmoji: '🎵', longClue: 'A musical ___' },
  { id: 'me-11', vowel: 'o', shortWord: 'rob', shortEmoji: '🦝', shortClue: 'A sneaky thief tries to ___', longWord: 'robe', longEmoji: '👘', longClue: 'A cozy warm bath ___' },
  { id: 'me-12', vowel: 'u', shortWord: 'cub', shortEmoji: '🐻', shortClue: 'A baby bear', longWord: 'cube', longEmoji: '🧊', longClue: 'An ice ___ shape' },
  { id: 'me-13', vowel: 'u', shortWord: 'tub', shortEmoji: '🛁', shortClue: 'Splash in the bath ___', longWord: 'tube', longEmoji: '🧪', longClue: 'A science test ___' },
  { id: 'me-14', vowel: 'u', shortWord: 'cut', shortEmoji: '✂️', shortClue: 'Scissors ___ paper', longWord: 'cute', longEmoji: '🐶', longClue: 'A sweet, adorable puppy is ___' },
];

/* ============================================================================
 * 3. SENTENCE TRAIN (Decodable Sentence Builder)
 * ============================================================================ */

export type SentenceTier = 'short' | 'action' | 'story';

export interface SentencePuzzle {
  id: string;
  tier: SentenceTier;
  words: string[];
  emoji: string;
  sceneHint: string;
}

export const SENTENCE_TIERS: { key: SentenceTier; label: string; badge: string; color: string }[] = [
  { key: 'short', label: '3-Word Trains', badge: '🌱', color: '#4ade80' },
  { key: 'action', label: '4-Word Trains', badge: '🚂', color: '#38bdf8' },
  { key: 'story', label: '5-Word Stories', badge: '🏆', color: '#c084fc' },
];

export const SENTENCE_PUZZLES: SentencePuzzle[] = [
  // 3-word decodable sentences
  { id: 'st-1', tier: 'short', words: ['The', 'dog', 'ran.'], emoji: '🐶', sceneHint: 'A happy puppy zooming!' },
  { id: 'st-2', tier: 'short', words: ['A', 'cat', 'sat.'], emoji: '🐱', sceneHint: 'A kitty resting on a mat' },
  { id: 'st-3', tier: 'short', words: ['The', 'sun', 'shines.'], emoji: '☀️', sceneHint: 'Bright sunny morning' },
  { id: 'st-4', tier: 'short', words: ['A', 'frog', 'hops.'], emoji: '🐸', sceneHint: 'Jumping on lily pads' },
  { id: 'st-5', tier: 'short', words: ['The', 'bus', 'stops.'], emoji: '🚌', sceneHint: 'A yellow bus at the corner' },
  // 4-word decodable sentences
  { id: 'st-6', tier: 'action', words: ['The', 'red', 'car', 'zooms.'], emoji: '🚗', sceneHint: 'A speedy red race car!' },
  { id: 'st-7', tier: 'action', words: ['A', 'big', 'bug', 'hid.'], emoji: '🐞', sceneHint: 'A ladybug playing hide and seek' },
  { id: 'st-8', tier: 'action', words: ['The', 'pup', 'can', 'dig.'], emoji: '🐶', sceneHint: 'Digging a hole in the yard' },
  { id: 'st-9', tier: 'action', words: ['I', 'see', 'a', 'ship.'], emoji: '🚢', sceneHint: 'Sailing on the blue sea' },
  { id: 'st-10', tier: 'action', words: ['The', 'pig', 'ate', 'ham.'], emoji: '🐷', sceneHint: 'A hungry pink piglet' },
  // 5-word decodable story sentences
  { id: 'st-11', tier: 'story', words: ['The', 'cat', 'sat', 'on', 'it.'], emoji: '🐱', sceneHint: 'Sitting right on the cozy mat' },
  { id: 'st-12', tier: 'story', words: ['Sam', 'can', 'fly', 'a', 'kite.'], emoji: '🪁', sceneHint: 'Windy day at the park' },
  { id: 'st-13', tier: 'story', words: ['A', 'red', 'fox', 'ran', 'fast.'], emoji: '🦊', sceneHint: 'Zipping through the forest' },
  { id: 'st-14', tier: 'story', words: ['The', 'big', 'frog', 'can', 'hop.'], emoji: '🐸', sceneHint: 'Leaping across the pond' },
  { id: 'st-15', tier: 'story', words: ['We', 'ride', 'on', 'the', 'train.'], emoji: '🚂', sceneHint: 'All aboard the express!' },
];

export function scrambleWords(words: string[], seed: number): string[] {
  const arr = words.slice();
  // Deterministic Fisher-Yates shuffle that never equals the exact sorted sentence
  let s = (seed + 17) >>> 0;
  const next = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  if (arr.every((w, i) => w === words[i]) && arr.length >= 2) {
    const tmp = arr[0];
    arr[0] = arr[arr.length - 1];
    arr[arr.length - 1] = tmp;
  }
  return arr;
}

/* ============================================================================
 * 4. MINI STORY READER (Decodable 3-Page Picture Books)
 * ============================================================================ */

export interface StoryPage {
  emoji: string;
  text: string;
}

export interface MiniStory {
  id: string;
  title: string;
  levelTag: string;
  badge: string;
  color: string;
  pages: StoryPage[];
  question: string;
  choices: { text: string; emoji: string; correct: boolean }[];
}

export const MINI_STORIES: MiniStory[] = [
  {
    id: 'ms-1',
    title: 'Pip the Pup',
    levelTag: 'Level 1 · CVC Words',
    badge: '🐶',
    color: '#4ade80',
    pages: [
      { emoji: '🐶', text: 'Pip is a big pup. Pip can run fast!' },
      { emoji: '🪵', text: 'Pip ran to a log. A red bug sat on the log.' },
      { emoji: '☀️', text: 'Pip did a big hop in the hot sun. Fun, Pip!' },
    ],
    question: 'What sat on the log?',
    choices: [
      { text: 'A red bug', emoji: '🐞', correct: true },
      { text: 'A blue bus', emoji: '🚌', correct: false },
      { text: 'A big hat', emoji: '🎩', correct: false },
    ],
  },
  {
    id: 'ms-2',
    title: 'The Red Jet',
    levelTag: 'Level 2 · CVC + Blends',
    badge: '✈️',
    color: '#38bdf8',
    pages: [
      { emoji: '✈️', text: 'Ben has a fast red jet. The jet can zip up!' },
      { emoji: '☁️', text: 'Up, up went the jet past a big white cloud.' },
      { emoji: '🏁', text: 'The red jet did a flip and landed on the pad!' },
    ],
    question: 'What color is Ben’s jet?',
    choices: [
      { text: 'Red', emoji: '🔴', correct: true },
      { text: 'Green', emoji: '🟢', correct: false },
      { text: 'Yellow', emoji: '🟡', correct: false },
    ],
  },
  {
    id: 'ms-3',
    title: 'Sam and the Frog',
    levelTag: 'Level 3 · Blends',
    badge: '🐸',
    color: '#fbbf24',
    pages: [
      { emoji: '🐸', text: 'Sam saw a green frog sit by the pond.' },
      { emoji: '💦', text: 'Plop! The frog did a big jump with a splash.' },
      { emoji: '🌟', text: 'Sam clapped! The happy frog swam back to its pad.' },
    ],
    question: 'Where did the frog jump?',
    choices: [
      { text: 'Into the pond', emoji: '🌊', correct: true },
      { text: 'Onto a bed', emoji: '🛏️', correct: false },
      { text: 'Into a cup', emoji: '🥤', correct: false },
    ],
  },
  {
    id: 'ms-4',
    title: 'Max’s Magic Kite',
    levelTag: 'Level 4 · Magic E',
    badge: '🪁',
    color: '#c084fc',
    pages: [
      { emoji: '🪁', text: 'Max made a wide kite with tape and string.' },
      { emoji: '🌲', text: 'The wind blew! The kite rose past the tall pine tree.' },
      { emoji: '😊', text: 'Max had a huge smile as his kite rode the sky!' },
    ],
    question: 'What did the kite fly past?',
    choices: [
      { text: 'A tall pine tree', emoji: '🌲', correct: true },
      { text: 'A red car', emoji: '🚗', correct: false },
      { text: 'A bath tub', emoji: '🛁', correct: false },
    ],
  },
  {
    id: 'ms-5',
    title: 'The Space Train',
    levelTag: 'Level 5 · Fluent Reader',
    badge: '🚂',
    color: '#fb7185',
    pages: [
      { emoji: '🚂', text: 'All aboard! Captain Nova drives a bright space train.' },
      { emoji: '🪐', text: 'The train glides past a blue planet and five bright stars.' },
      { emoji: '🏆', text: 'Ding, ding! The crew stops at Star Station for cake!' },
    ],
    question: 'What is waiting at Star Station?',
    choices: [
      { text: 'Cake!', emoji: '🎂', correct: true },
      { text: 'A frog', emoji: '🐸', correct: false },
      { text: 'Snow', emoji: '❄️', correct: false },
    ],
  },
];
