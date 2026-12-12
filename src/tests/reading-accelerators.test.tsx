import { describe, expect, it } from 'vitest';
import {
  MAGIC_E_PAIRS,
  MINI_STORIES,
  scrambleWords,
  SENTENCE_PUZZLES,
  WORD_LADDERS,
} from '../apps/readingAcceleratorsLogic';

describe('Reading Accelerators content integrity', () => {
  it('verifies every Word Ladder rung changes exactly 1 letter and includes the right answer in options', () => {
    expect(WORD_LADDERS.length).toBeGreaterThanOrEqual(8);
    for (const ladder of WORD_LADDERS) {
      expect(ladder.rungs.length).toBe(4);
      for (let i = 1; i < ladder.rungs.length; i++) {
        const prev = ladder.rungs[i - 1].word;
        const cur = ladder.rungs[i].word;
        expect(cur.length).toBe(prev.length);
        let diffs = 0;
        for (let k = 0; k < cur.length; k++) {
          if (cur[k] !== prev[k]) diffs++;
        }
        expect(diffs, `${ladder.id} rung ${i}: ${prev} -> ${cur}`).toBe(1);
        const idx = ladder.rungs[i].changedIdx;
        expect(cur[idx]).not.toBe(prev[idx]);
        expect(ladder.rungs[i].options).toContain(cur[idx]);
      }
    }
  });

  it('verifies every Magic-E pair appends e to the short word', () => {
    expect(MAGIC_E_PAIRS.length).toBeGreaterThanOrEqual(14);
    for (const p of MAGIC_E_PAIRS) {
      expect(p.longWord).toBe(`${p.shortWord}e`);
      expect(p.shortWord).toContain(p.vowel);
    }
  });

  it('verifies Sentence Train puzzles scramble without returning the already-solved order', () => {
    expect(SENTENCE_PUZZLES.length).toBeGreaterThanOrEqual(15);
    for (let i = 0; i < SENTENCE_PUZZLES.length; i++) {
      const p = SENTENCE_PUZZLES[i];
      const sc = scrambleWords(p.words, i + 1);
      expect(sc.slice().sort()).toEqual(p.words.slice().sort());
      expect(sc).not.toEqual(p.words);
    }
  });

  it('verifies every Mini Story has 3 pages and exactly 1 correct quiz choice', () => {
    expect(MINI_STORIES.length).toBeGreaterThanOrEqual(5);
    for (const s of MINI_STORIES) {
      expect(s.pages).toHaveLength(3);
      const correctCount = s.choices.filter((c) => c.correct).length;
      expect(correctCount).toBe(1);
    }
  });
});
