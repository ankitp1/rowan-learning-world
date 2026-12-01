/** Tower puzzle (Tower of Hanoi) logic. State = which peg (0-2) each disk is on; disk 0 is the smallest. */
export type Pegs = number[];

export const optimalMoves = (n: number) => 2 ** n - 1;
export const startState = (n: number): Pegs => Array(n).fill(0);
export const isWon = (s: Pegs) => s.every((p) => p === 2);

/** Smallest disk on a peg (the top of its stack), or -1 if empty. */
export const topDisk = (s: Pegs, peg: number) => s.indexOf(peg);

export function canMove(s: Pegs, from: number, to: number): boolean {
  if (from === to) return false;
  const d = topDisk(s, from);
  if (d < 0) return false;
  const t = topDisk(s, to);
  return t < 0 || t > d;
}

export function move(s: Pegs, from: number, to: number): Pegs {
  if (!canMove(s, from, to)) return s;
  const next = [...s];
  next[topDisk(s, from)] = to;
  return next;
}

/** Shortest solution from any legal position (BFS over at most 3^n states). Returns the whole move list. */
export function solve(s: Pegs): { from: number; to: number }[] {
  const key = (x: Pegs) => x.join('');
  const goal = key(Array(s.length).fill(2));
  const prev = new Map<string, { k: string; from: number; to: number } | null>([[key(s), null]]);
  const q: Pegs[] = [s];
  while (q.length) {
    const cur = q.shift()!;
    if (key(cur) === goal) break;
    for (let f = 0; f < 3; f++) for (let t = 0; t < 3; t++) {
      if (!canMove(cur, f, t)) continue;
      const n = move(cur, f, t);
      if (!prev.has(key(n))) { prev.set(key(n), { k: key(cur), from: f, to: t }); q.push(n); }
    }
  }
  const path: { from: number; to: number }[] = [];
  let k: string = goal;
  for (let step = prev.get(k); step; step = prev.get(k)) { path.push({ from: step.from, to: step.to }); k = step.k; }
  return path.reverse();
}

/** Disks by level: 3 at level 0, up to 7. */
export const disksFor = (level: number) => Math.min(3 + level, 7);

export interface HanoiGuidance {
  nextStep: { from: number; to: number; disk: number } | null;
  stepsRemaining: number;
  lockedOnGoal: number;
  targetBigDisk: number; // 1-based display number of largest disk not yet on Flag Peg
  subGoal: string;
  why: string;
}

const pegLabel = (p: number) => (p === 2 ? 'the Flag Peg (Peg 3)' : `Peg ${p + 1}`);

/**
 * Computes shortest path plus kid-friendly milestone progress, sub-goal,
 * and "Why this move helps" explanation for any Tower of Hanoi state.
 */
export function getHanoiGuidance(s: Pegs): HanoiGuidance {
  const n = s.length;
  // Count how many largest disks (from bottom up) are already safely on Flag Peg (2)
  let lockedOnGoal = 0;
  for (let d = n - 1; d >= 0; d--) {
    if (s[d] === 2) lockedOnGoal++;
    else break;
  }

  if (isWon(s)) {
    return {
      nextStep: null,
      stepsRemaining: 0,
      lockedOnGoal: n,
      targetBigDisk: 0,
      subGoal: 'All disks are safe on the Flag Peg!',
      why: 'You solved the entire tower!',
    };
  }

  const path = solve(s);
  const first = path[0];
  const movedDisk = first ? topDisk(s, first.from) : 0;
  const bigIdx = n - 1 - lockedOnGoal; // largest disk not yet locked on peg 2
  const targetBigDisk = bigIdx + 1;

  // Trace the immediate goal chain: which bigger disk is `movedDisk` helping clear?
  let goalPeg = 2;
  let helpingDisk = bigIdx;
  let helperTargetPeg = 2;
  for (let d = bigIdx; d > movedDisk; d--) {
    if (s[d] !== goalPeg) {
      helpingDisk = d;
      helperTargetPeg = goalPeg;
      goalPeg = 3 - s[d] - goalPeg; // smaller disks must gather on the spare peg
    }
  }

  const subGoal =
    lockedOnGoal > 0
      ? `Mini-Goal: Place Disk ${targetBigDisk} on the Flag Peg (${lockedOnGoal}/${n} locked!)`
      : `Mini-Goal: Free Disk ${targetBigDisk} so it can land on the Flag Peg!`;

  let why = 'This brings the tower one step closer to the Flag Peg!';
  if (first) {
    if (movedDisk === bigIdx && first.to === 2) {
      why = `The path is clear! Moving Disk ${movedDisk + 1} to the Flag Peg locks it in place forever!`;
    } else if (movedDisk === helpingDisk && first.to === helperTargetPeg) {
      why = `Moving Disk ${movedDisk + 1} to ${pegLabel(first.to)} gets it into position so Disk ${targetBigDisk} can move next!`;
    } else if (first.from === s[helpingDisk]) {
      why = `Disk ${movedDisk + 1} is sitting on top of Disk ${helpingDisk + 1}. Moving it to ${pegLabel(first.to)} uncovers Disk ${helpingDisk + 1}!`;
    } else if (first.from === helperTargetPeg) {
      why = `Disk ${movedDisk + 1} is blocking ${pegLabel(helperTargetPeg)} where Disk ${helpingDisk + 1} needs to land!`;
    } else {
      why = `Moving Disk ${movedDisk + 1} to ${pegLabel(first.to)} clears the way for Disk ${helpingDisk + 1}!`;
    }
  }

  return {
    nextStep: first ? { from: first.from, to: first.to, disk: movedDisk } : null,
    stepsRemaining: path.length,
    lockedOnGoal,
    targetBigDisk,
    subGoal,
    why,
  };
}
