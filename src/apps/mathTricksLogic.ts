/**
 * Mental Math Tricks Engine — powers:
 *  1. `🎩 Show Trick` helper inside Treasure Add, Sneaky Thief & Number Bonds Bridge
 *  2. 🐸 Frog Hop Number Line (Count On, Flip to Bigger, Hop Back, Super +10 Jumps)
 *  3. 🚀 Make-a-10 Rocket (Interactive Ten-Frame Bridging through 10 & 20)
 *  4. 🪞 Twin Towers (Visual Doubles & Near-Doubles "Twins + 1")
 *  5. ⚡ Skip-Count Speedway (2s, 5s, 10s + Place-Value 10-Rods)
 *  6. 👀 Flash Dot Detective (Subitizing Dice & Ten-Frame Patterns)
 */

export interface MathTrickExplanation {
  trickName: string;
  badge: string;
  steps: string[];
  spoken: string;
  visualType: 'numberline' | 'tenframe' | 'doubles';
  start: number;
  hops: number[];
  target: number;
}

/**
 * Automatically selects the best Singapore-Math mental trick for an addition,
 * subtraction, or make-10 problem!
 */
export function computeMathTrick(
  kind: 'add' | 'sub' | 'make10',
  a: number,
  b: number
): MathTrickExplanation {
  if (kind === 'make10') {
    const sum = a + b;
    const hops = Array.from({ length: b }, (_, i) => a + i + 1);
    return {
      trickName: 'Fill the Ten-Frame',
      badge: '🔟',
      steps: [
        `You already have ${a}.`,
        `Count up to ${sum}: ${hops.join(', ')}!`,
        `That's ${b} more to make ${sum}!`,
      ],
      spoken: `Start at ${a} and count up to ${sum}. ${hops.join(', ')}. You need ${b}!`,
      visualType: 'tenframe',
      start: a,
      hops,
      target: sum,
    };
  }

  if (kind === 'sub') {
    const ans = Math.max(0, a - b);
    // If subtracting a small number (<= 4), Hop Back!
    if (b <= 4) {
      const hops = Array.from({ length: b }, (_, i) => a - i - 1);
      return {
        trickName: 'Frog Hop Back',
        badge: '🐸',
        steps: [
          `Start at ${a} on the number line.`,
          `Hop back ${b} time${b === 1 ? '' : 's'}: ${hops.join(' → ')}!`,
          `You land on ${ans}!`,
        ],
        spoken: `Start at ${a} and hop back ${b}: ${hops.join(', ')}. You land on ${ans}!`,
        visualType: 'numberline',
        start: a,
        hops,
        target: ans,
      };
    }
    // If subtracting across 10 (e.g. 13 - 5 -> 13 - 3 = 10, 10 - 2 = 8)
    if (a > 10 && ans < 10) {
      const toTen = a - 10;
      const rest = b - toTen;
      return {
        trickName: 'Hop Down to 10 First',
        badge: '🚀',
        steps: [
          `Start at ${a}. Take away ${toTen} to land on friendly 10!`,
          `Still ${rest} left to take away: 10 − ${rest} = ${ans}!`,
        ],
        spoken: `First hop from ${a} down to 10 by taking ${toTen}. Then 10 minus ${rest} is ${ans}!`,
        visualType: 'tenframe',
        start: a,
        hops: [10, ans],
        target: ans,
      };
    }
    // Think-Addition ("Count up from b to a") when a and b are close
    const hops = Array.from({ length: ans }, (_, i) => b + i + 1);
    return {
      trickName: 'Count Up to Find the Gap',
      badge: '🧭',
      steps: [
        `Start at ${b} and count up to ${a}: ${hops.join(', ')}.`,
        `You took ${ans} hop${ans === 1 ? '' : 's'} — so ${a} − ${b} = ${ans}!`,
      ],
      spoken: `Count up from ${b} to ${a}: ${hops.join(', ')}. That is ${ans}!`,
      visualType: 'numberline',
      start: b,
      hops,
      target: ans,
    };
  }

  // Addition tricks!
  const sum = a + b;
  const big = Math.max(a, b);
  const small = Math.min(a, b);

  // 1. Exact Doubles (e.g., 6 + 6)
  if (a === b && a >= 2) {
    return {
      trickName: 'Twin Doubles!',
      badge: '🪞',
      steps: [
        `${a} and ${a} are Twins!`,
        `Two towers of ${a} make ${sum}!`,
      ],
      spoken: `Twin doubles! ${a} plus ${a} is always ${sum}!`,
      visualType: 'doubles',
      start: a,
      hops: [sum],
      target: sum,
    };
  }

  // 2. Near-Doubles ("Twins + 1", e.g. 6 + 7)
  if (Math.abs(a - b) === 1 && small >= 3) {
    const dbl = small * 2;
    return {
      trickName: 'Twins + 1 Trick!',
      badge: '🪞',
      steps: [
        `${small} + ${big} is almost Twins (${small} + ${small})!`,
        `Twins ${small} + ${small} = ${dbl}, plus 1 extra = ${sum}!`,
      ],
      spoken: `Use Twins plus 1! ${small} plus ${small} is ${dbl}, plus 1 more is ${sum}!`,
      visualType: 'doubles',
      start: small,
      hops: [dbl, sum],
      target: sum,
    };
  }

  // 3. Bridge Through 10 (e.g., 8 + 5 -> 8 + 2 = 10, + 3 = 13)
  if (big < 10 && sum > 10) {
    const need = 10 - big;
    const left = small - need;
    return {
      trickName: 'Make a 10 First!',
      badge: '🚀',
      steps: [
        `Start with ${big}. Borrow ${need} from ${small} to make a full 10!`,
        `Now ${left} is left over: 10 + ${left} = ${sum}!`,
      ],
      spoken: `Make a 10 first! ${big} plus ${need} makes 10. With ${left} left over, 10 plus ${left} is ${sum}!`,
      visualType: 'tenframe',
      start: big,
      hops: [10, sum],
      target: sum,
    };
  }

  // 4. Default: Start at the Bigger Number & Count On!
  const hops = Array.from({ length: small }, (_, i) => big + i + 1);
  return {
    trickName: 'Start Bigger & Count On',
    badge: '🐸',
    steps: [
      a < b ? `Flip it! Start at the bigger number ${big}.` : `Start at the bigger number ${big}.`,
      `Hop forward ${small} time${small === 1 ? '' : 's'}: ${hops.join(' → ')}!`,
    ],
    spoken: `Start at the bigger number ${big} and count on ${small}: ${hops.join(', ')}!`,
    visualType: 'numberline',
    start: big,
    hops,
    target: sum,
  };
}

/* ============================================================================
 * 1. FROG HOP NUMBER LINE
 * ============================================================================ */

export type FrogTier = 'count-on' | 'flip-bigger' | 'hop-back' | 'ten-jumps';

export interface FrogProblem {
  tier: FrogTier;
  op: '+' | '-';
  a: number;
  b: number;
  /** Recommended starting pad (always bigger number for addition!) */
  startPad: number;
  /** Sequence of big (+10/-10) and small (+1/-1) jumps to reach target */
  tenJumps: number;
  oneJumps: number;
  answer: number;
  minPad: number;
  maxPad: number;
  trickTip: string;
}

export const FROG_TIERS: { key: FrogTier; label: string; badge: string; color: string; desc: string }[] = [
  { key: 'count-on', label: 'Count On', badge: '🌱', color: '#4ade80', desc: 'Hop +1 up to 12' },
  { key: 'flip-bigger', label: 'Flip Bigger', badge: '🐸', color: '#38bdf8', desc: 'Start at the bigger number' },
  { key: 'hop-back', label: 'Hop Back', badge: '⬅️', color: '#fbbf24', desc: 'Subtraction hops' },
  { key: 'ten-jumps', label: 'Super +10s', badge: '🚀', color: '#c084fc', desc: 'Giant +10 hops to 50!' },
];

export function generateFrogProblem(tier: FrogTier, rng: () => number = Math.random): FrogProblem {
  const randInt = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));

  if (tier === 'count-on') {
    const a = randInt(4, 9);
    const b = randInt(1, 3);
    return {
      tier,
      op: '+',
      a,
      b,
      startPad: a,
      tenJumps: 0,
      oneJumps: b,
      answer: a + b,
      minPad: Math.max(0, a - 1),
      maxPad: a + b + 2,
      trickTip: `Start on ${a}, then hop forward ${b} time${b === 1 ? '' : 's'}!`,
    };
  }

  if (tier === 'flip-bigger') {
    const small = randInt(2, 4);
    const big = randInt(7, 15);
    return {
      tier,
      op: '+',
      a: small,
      b: big,
      startPad: big,
      tenJumps: 0,
      oneJumps: small,
      answer: big + small,
      minPad: big - 1,
      maxPad: big + small + 2,
      trickTip: `Smart trick! Flip ${small} + ${big} to start on ${big}, then only hop ${small}!`,
    };
  }

  if (tier === 'hop-back') {
    const a = randInt(7, 18);
    const b = randInt(2, 5);
    const ans = a - b;
    return {
      tier,
      op: '-',
      a,
      b,
      startPad: a,
      tenJumps: 0,
      oneJumps: b,
      answer: ans,
      minPad: Math.max(0, ans - 2),
      maxPad: a + 1,
      trickTip: `Start on ${a}, then hop BACK ${b} times!`,
    };
  }

  // Super +10 Jumps!
  const a = randInt(11, 29);
  const tens = randInt(1, 2);
  const ones = randInt(1, 4);
  const b = tens * 10 + ones;
  const ans = a + b;
  return {
    tier,
    op: '+',
    a,
    b,
    startPad: a,
    tenJumps: tens,
    oneJumps: ones,
    answer: ans,
    minPad: a,
    maxPad: ans,
    trickTip: `Take ${tens} giant +10 hop${tens > 1 ? 's' : ''}, then ${ones} small +1 hop${ones > 1 ? 's' : ''}!`,
  };
}

/* ============================================================================
 * 2. MAKE-A-10 ROCKET (Ten-Frame Bridging)
 * ============================================================================ */

export type RocketTier = 'make10' | 'bridge10' | 'bridge20';

export interface RocketProblem {
  tier: RocketTier;
  /** First number (e.g. 8 or 18) */
  a: number;
  /** Second number (e.g. 5) */
  b: number;
  /** How many cells to move from b into a's ten-frame to complete a full 10 */
  needToFillTen: number;
  /** Remaining cells in b after filling the 10 */
  leftover: number;
  /** Full tens completed after bridging (10 or 20) */
  friendlyTen: number;
  answer: number;
  choices: number[];
}

export const ROCKET_TIERS: { key: RocketTier; label: string; badge: string; color: string }[] = [
  { key: 'make10', label: 'Fill 10', badge: '🌟', color: '#4ade80' },
  { key: 'bridge10', label: 'Bridge Past 10', badge: '🚀', color: '#38bdf8' },
  { key: 'bridge20', label: 'Bridge Past 20', badge: '🪐', color: '#c084fc' },
];

export function makeChoices(answer: number, count = 4, minVal = 1, rng: () => number = Math.random): number[] {
  const set = new Set<number>([answer]);
  const offsets = [-3, -2, -1, 1, 2, 3, 4, -4, 10, -10];
  let guard = 0;
  while (set.size < count && guard++ < 60) {
    const off = offsets[Math.floor(rng() * offsets.length)];
    const cand = answer + off;
    if (cand >= minVal) set.add(cand);
  }
  while (set.size < count) set.add(answer + set.size);
  return Array.from(set).sort((x, y) => x - y);
}

export function generateRocketProblem(tier: RocketTier, rng: () => number = Math.random): RocketProblem {
  const randInt = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));

  if (tier === 'make10') {
    const a = randInt(5, 9);
    const need = 10 - a;
    return {
      tier,
      a,
      b: need,
      needToFillTen: need,
      leftover: 0,
      friendlyTen: 10,
      answer: need,
      choices: makeChoices(need, 4, 1, rng),
    };
  }

  if (tier === 'bridge10') {
    const a = randInt(7, 9);
    const need = 10 - a;
    const leftover = randInt(1, 5);
    const b = need + leftover;
    const answer = 10 + leftover;
    return {
      tier,
      a,
      b,
      needToFillTen: need,
      leftover,
      friendlyTen: 10,
      answer,
      choices: makeChoices(answer, 4, 10, rng),
    };
  }

  // bridge20: e.g. 18 + 5 -> 20 + 3 = 23
  const a = randInt(17, 19);
  const need = 20 - a;
  const leftover = randInt(1, 5);
  const b = need + leftover;
  const answer = 20 + leftover;
  return {
    tier,
    a,
    b,
    needToFillTen: need,
    leftover,
    friendlyTen: 20,
    answer,
    choices: makeChoices(answer, 4, 20, rng),
  };
}

/* ============================================================================
 * 3. TWIN TOWERS (Doubles & Near-Doubles)
 * ============================================================================ */

export type TwinTier = 'doubles-small' | 'doubles-big' | 'near-doubles';

export interface TwinProblem {
  tier: TwinTier;
  a: number;
  b: number;
  baseDouble: number;
  extra: number; // 0 for exact doubles, 1 for near-doubles
  answer: number;
  choices: number[];
  trickText: string;
}

export const TWIN_TIERS: { key: TwinTier; label: string; badge: string; color: string }[] = [
  { key: 'doubles-small', label: 'Twins 1–5', badge: '🌱', color: '#4ade80' },
  { key: 'doubles-big', label: 'Twins 6–10', badge: '🪞', color: '#38bdf8' },
  { key: 'near-doubles', label: 'Twins + 1', badge: '⭐', color: '#fbbf24' },
];

export function generateTwinProblem(tier: TwinTier, rng: () => number = Math.random): TwinProblem {
  const randInt = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));

  if (tier === 'doubles-small') {
    const n = randInt(1, 5);
    return {
      tier,
      a: n,
      b: n,
      baseDouble: n,
      extra: 0,
      answer: n * 2,
      choices: makeChoices(n * 2, 4, 2, rng),
      trickText: `Twin towers of ${n}! ${n} + ${n} = ${n * 2}!`,
    };
  }

  if (tier === 'doubles-big') {
    const n = randInt(6, 10);
    return {
      tier,
      a: n,
      b: n,
      baseDouble: n,
      extra: 0,
      answer: n * 2,
      choices: makeChoices(n * 2, 4, 10, rng),
      trickText: `Big Twins of ${n}! ${n} + ${n} = ${n * 2}!`,
    };
  }

  // near-doubles: n + (n + 1)
  const n = randInt(3, 9);
  const flip = rng() < 0.5;
  const a = flip ? n + 1 : n;
  const b = flip ? n : n + 1;
  const ans = n * 2 + 1;
  return {
    tier,
    a,
    b,
    baseDouble: n,
    extra: 1,
    answer: ans,
    choices: makeChoices(ans, 4, 5, rng),
    trickText: `Twins ${n} + ${n} = ${n * 2}, plus 1 golden block = ${ans}!`,
  };
}

/* ============================================================================
 * 4. SKIP-COUNT SPEEDWAY (2s, 5s, 10s & Place Value)
 * ============================================================================ */

export type SkipTier = 'by2' | 'by5' | 'by10' | 'tens-ones';

export interface SkipProblem {
  tier: SkipTier;
  step: number;
  /** Sequence of 5 numbers with one missing (null) */
  sequence: (number | null)[];
  missingIndex: number;
  /** For 'tens-ones' tier: how many 10-rods and loose 1-cubes */
  tens?: number;
  ones?: number;
  answer: number;
  choices: number[];
  prompt: string;
}

export const SKIP_TIERS: { key: SkipTier; label: string; badge: string; color: string }[] = [
  { key: 'by2', label: 'By 2s', badge: '🚲', color: '#4ade80' },
  { key: 'by5', label: 'By 5s', badge: '🖐️', color: '#38bdf8' },
  { key: 'by10', label: 'By 10s', badge: '🚀', color: '#fbbf24' },
  { key: 'tens-ones', label: '10s & 1s', badge: '🧱', color: '#c084fc' },
];

export function generateSkipProblem(tier: SkipTier, rng: () => number = Math.random): SkipProblem {
  const randInt = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));

  if (tier === 'tens-ones') {
    const tens = randInt(1, 6);
    const ones = randInt(1, 9);
    const answer = tens * 10 + ones;
    const distractors = new Set<number>([answer]);
    distractors.add(ones * 10 + tens); // classic digit-swap distractor
    distractors.add(answer + 10);
    distractors.add(Math.max(10, answer - 10));
    distractors.add(answer + 1);
    const choices = Array.from(distractors).slice(0, 4).sort((x, y) => x - y);
    return {
      tier,
      step: 10,
      sequence: [],
      missingIndex: -1,
      tens,
      ones,
      answer,
      choices,
      prompt: `${tens} ten-rod${tens > 1 ? 's' : ''} and ${ones} cube${ones > 1 ? 's' : ''} make what number?`,
    };
  }

  const step = tier === 'by2' ? 2 : tier === 'by5' ? 5 : 10;
  const maxStartMult = tier === 'by2' ? 6 : tier === 'by5' ? 6 : 5;
  const start = randInt(1, maxStartMult) * step;
  const full = Array.from({ length: 5 }, (_, i) => start + i * step);
  const missingIndex = randInt(1, 4);
  const answer = full[missingIndex];
  const sequence: (number | null)[] = full.map((v, i) => (i === missingIndex ? null : v));

  // Build step-aligned distractors
  const set = new Set<number>([answer]);
  for (const off of [-step, step, 2 * step, -1, 1]) {
    if (set.size >= 4) break;
    if (answer + off > 0) set.add(answer + off);
  }
  const choices = Array.from(set).sort((x, y) => x - y);

  return {
    tier,
    step,
    sequence,
    missingIndex,
    answer,
    choices,
    prompt: `Count by ${step}s! Which number fills the missing stone?`,
  };
}

/* ============================================================================
 * 5. FLASH DOT DETECTIVE (Subitizing)
 * ============================================================================ */

export type FlashTier = 'dice-6' | 'ten-frame' | 'double-ten';

export interface FlashProblem {
  tier: FlashTier;
  count: number;
  /** Flash visibility duration in milliseconds */
  flashMs: number;
  choices: number[];
  trickTip: string;
}

export const FLASH_TIERS: { key: FlashTier; label: string; badge: string; color: string }[] = [
  { key: 'dice-6', label: 'Dice 1–6', badge: '🎲', color: '#4ade80' },
  { key: 'ten-frame', label: 'Ten-Frame 5–10', badge: '🔟', color: '#38bdf8' },
  { key: 'double-ten', label: 'Teen Frame 11–16', badge: '⚡', color: '#c084fc' },
];

export function generateFlashProblem(tier: FlashTier, rng: () => number = Math.random): FlashProblem {
  const randInt = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));

  if (tier === 'dice-6') {
    const count = randInt(2, 6);
    return {
      tier,
      count,
      flashMs: 1800,
      choices: makeChoices(count, 4, 1, rng),
      trickTip: `Look for groups! ${count === 6 ? 'Two rows of 3 make 6!' : count === 5 ? '4 corners plus 1 in the middle is 5!' : `Your eyes saw ${count} right away!`}`,
    };
  }

  if (tier === 'ten-frame') {
    const count = randInt(5, 10);
    const missing = 10 - count;
    return {
      tier,
      count,
      flashMs: 2100,
      choices: makeChoices(count, 4, 4, rng),
      trickTip:
        missing === 0
          ? 'A completely full Ten-Frame is always 10!'
          : `Top row is 5, plus ${count - 5} more = ${count} (just ${missing} empty box${missing === 1 ? '' : 'es'} from 10)!`,
    };
  }

  const count = randInt(11, 16);
  const extra = count - 10;
  return {
    tier,
    count,
    flashMs: 2300,
    choices: makeChoices(count, 4, 10, rng),
    trickTip: `One full 10-frame plus ${extra} more = ${count}!`,
  };
}
