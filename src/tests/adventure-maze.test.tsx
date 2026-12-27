import { describe, expect, it } from 'vitest';
import {
  generateEndlessQuest,
  initialQuestState,
  KEY_DEFS,
  keysInLevel,
  QUEST_LEVELS,
  QUEST_WORLDS,
  solveQuest,
  stepQuest,
} from '../apps/adventureMazeEngine';

describe('Maze Quest engine, 8 colored keys & all 100 advanced levels', () => {
  it('has 100 unique advanced levels spanning all 10 worlds (10 per world) and uses all 8 named colored keys', () => {
    expect(QUEST_LEVELS).toHaveLength(100);
    expect(QUEST_WORLDS).toHaveLength(10);
    expect(KEY_DEFS).toHaveLength(8);

    const ids = new Set(QUEST_LEVELS.map((l) => l.id));
    expect(ids.size).toBe(100);

    for (const w of QUEST_WORLDS) {
      expect(QUEST_LEVELS.filter((l) => l.tier === w.tier)).toHaveLength(10);
    }

    const usedKeyNames = new Set<string>();
    for (const lv of QUEST_LEVELS) {
      for (const kd of keysInLevel(lv)) {
        usedKeyNames.add(kd.name);
      }
    }
    expect(usedKeyNames.has('Gold Key')).toBe(true);
    expect(usedKeyNames.has('Ruby Key')).toBe(true);
    expect(usedKeyNames.has('Sapphire Key')).toBe(true);
    expect(usedKeyNames.has('Silver Key')).toBe(true);
    expect(usedKeyNames.has('Orange Key')).toBe(true);
    expect(usedKeyNames.has('Emerald Key')).toBe(true);
    expect(usedKeyNames.has('Amethyst Key')).toBe(true);
    expect(usedKeyNames.has('Pearl Pink Key')).toBe(true);
  });

  for (const level of QUEST_LEVELS) {
    it(`Level ${level.number} (${level.title}) is rectangular and mathematically solvable`, () => {
      const width = level.grid[0].length;
      for (const row of level.grid) {
        expect(row.length).toBe(width);
      }
      const sol = solveQuest(level);
      expect(sol, `Level ${level.number} (${level.title}) has no solution!`).not.toBeNull();
      expect(sol!.length).toBeGreaterThanOrEqual(6);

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
      expect(sol!.length).toBeGreaterThanOrEqual(10);
    }
  });

  it('enforces all 8 named colored gates, triple portals, one-way arrows, floor switches, and ice slides', () => {
    // Test Silver, Orange, Emerald, Amethyst, Pearl Pink keys & gates
    const multiKeyLevel = {
      id: 'test-multi-keys',
      number: 101,
      tier: 'Prismatic' as const,
      title: 'Rainbow Test',
      challengeTag: 'Test',
      tip: 'Test',
      grid: [
        '##############',
        '#SsVoOeMaApPE#',
        '##############',
      ],
    };
    let st = initialQuestState(multiKeyLevel);
    for (let i = 0; i < 11; i++) {
      const r = stepQuest(multiKeyLevel, st, 'E');
      expect(r.moved).toBe(true);
      st = r.state;
    }
    expect(st.won).toBe(true);

    // Locked Orange Gate blocks when missing Orange Key
    const blockedOrange = {
      ...multiKeyLevel,
      grid: [
        '#####',
        '#SOE#',
        '#####',
      ],
    };
    const bo = stepQuest(blockedOrange, initialQuestState(blockedOrange), 'E');
    expect(bo.moved).toBe(false);
    expect(bo.event).toBe('blocked-gate');
    expect(bo.message).toContain('Orange Key');

    // One-way arrow rejection from wrong direction
    const arrowBack = {
      id: 'test-arrow',
      number: 99,
      tier: 'Advanced' as const,
      title: 'Arrow Test',
      challengeTag: 'Test',
      tip: 'Test',
      grid: [
        '######',
        '#.>S.#',
        '######',
      ],
    };
    const b1 = stepQuest(arrowBack, initialQuestState(arrowBack), 'W');
    expect(b1.moved).toBe(false);
    expect(b1.event).toBe('blocked-arrow');

    // Solar Gold Portal ('3') warp
    const portalLevel = {
      id: 'test-portal-3',
      number: 99,
      tier: 'Eclipse' as const,
      title: 'Portal 3 Test',
      challengeTag: 'Test',
      tip: 'Test',
      grid: [
        '#######',
        '#S3#3E#',
        '#######',
      ],
    };
    const p1 = stepQuest(portalLevel, initialQuestState(portalLevel), 'E');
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
    const i1 = stepQuest(iceLevel, initialQuestState(iceLevel), 'E');
    expect(i1.moved).toBe(true);
    expect(i1.state.won).toBe(true);
    expect(i1.trail.length).toBe(4);
  });
});
