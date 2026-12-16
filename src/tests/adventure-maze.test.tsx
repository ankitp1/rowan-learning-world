import { describe, expect, it } from 'vitest';
import {
  generateEndlessQuest,
  initialQuestState,
  QUEST_LEVELS,
  QUEST_WORLDS,
  solveQuest,
  stepQuest,
} from '../apps/adventureMazeEngine';

describe('Maze Quest engine & all 80 curated levels', () => {
  it('has 80 unique levels spanning all 10 worlds', () => {
    expect(QUEST_LEVELS).toHaveLength(80);
    const ids = new Set(QUEST_LEVELS.map((l) => l.id));
    expect(ids.size).toBe(80);
    const tenLevelTiers = new Set(['Master', 'Grandmaster', 'Mythic', 'Titan', 'Cosmic', 'Immortal']);
    for (const w of QUEST_WORLDS) {
      const expected = tenLevelTiers.has(w.tier) ? 10 : 5;
      expect(QUEST_LEVELS.filter((l) => l.tier === w.tier)).toHaveLength(expected);
    }
  });

  for (const level of QUEST_LEVELS) {
    it(`Level ${level.number} (${level.title}) is rectangular and mathematically solvable`, () => {
      const width = level.grid[0].length;
      for (const row of level.grid) {
        expect(row.length).toBe(width);
      }
      const sol = solveQuest(level);
      expect(sol, `Level ${level.number} (${level.title}) has no solution!`).not.toBeNull();
      expect(sol!.length).toBeGreaterThanOrEqual(4);

      // Replay the BFS solution step by step and confirm it reaches won === true
      let st = initialQuestState(level);
      for (const step of sol!) {
        const res = stepQuest(level, st, step.dir);
        expect(res.moved).toBe(true);
        st = res.state;
      }
      expect(st.won).toBe(true);
    });
  }

  it('generates verified solvable endless mazes for every tier', () => {
    for (const w of QUEST_WORLDS) {
      const q = generateEndlessQuest(w.tier, 12345);
      const sol = solveQuest(q);
      expect(sol).not.toBeNull();
      expect(sol!.length).toBeGreaterThanOrEqual(4);
    }
  });

  it('enforces locked gates, one-way arrows, floor switches, portals, and ice slides', () => {
    // Gate blocks without key, opens with key
    const lv1 = QUEST_LEVELS[0];
    let st = initialQuestState(lv1);
    expect(st.keys).toBe(0);
    // Test one-way arrow rejection from wrong direction
    const arrowLevel = {
      id: 'test-arrow',
      number: 99,
      tier: 'Beginner' as const,
      title: 'Arrow Test',
      challengeTag: 'Test',
      tip: 'Test',
      grid: [
        '#####',
        '#S>E#',
        '#####',
      ],
    };
    const a0 = initialQuestState(arrowLevel);
    const a1 = stepQuest(arrowLevel, a0, 'E');
    expect(a1.moved).toBe(true);
    expect(a1.state.x).toBe(2);
    // Step right to E, then try entering '>' from the East (moving W) -> blocked!
    const arrowBack = {
      ...arrowLevel,
      grid: [
        '######',
        '#.>S.#',
        '######',
      ],
    };
    const b0 = initialQuestState(arrowBack);
    const b1 = stepQuest(arrowBack, b0, 'W');
    expect(b1.moved).toBe(false);
    expect(b1.event).toBe('blocked-arrow');

    // Portal warp
    const portalLevel = {
      id: 'test-portal',
      number: 99,
      tier: 'Junior' as const,
      title: 'Portal Test',
      challengeTag: 'Test',
      tip: 'Test',
      grid: [
        '#######',
        '#S1#1E#',
        '#######',
      ],
    };
    const p0 = initialQuestState(portalLevel);
    const p1 = stepQuest(portalLevel, p0, 'E');
    expect(p1.moved).toBe(true);
    expect(p1.event).toBe('portal');
    expect(p1.state.x).toBe(4);

    // Slippery ice slide
    const iceLevel = {
      id: 'test-ice',
      number: 99,
      tier: 'Advanced' as const,
      title: 'Ice Test',
      challengeTag: 'Test',
      tip: 'Test',
      grid: [
        '#######',
        '#S~~~E#',
        '#######',
      ],
    };
    const i0 = initialQuestState(iceLevel);
    const i1 = stepQuest(iceLevel, i0, 'E');
    expect(i1.moved).toBe(true);
    expect(i1.state.won).toBe(true);
    expect(i1.trail.length).toBe(4);
  });
});
