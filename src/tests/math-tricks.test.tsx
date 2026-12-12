import { describe, expect, it } from 'vitest';
import {
  computeMathTrick,
  FLASH_TIERS,
  FROG_TIERS,
  generateFlashProblem,
  generateFrogProblem,
  generateRocketProblem,
  generateSkipProblem,
  generateTwinProblem,
  ROCKET_TIERS,
  SKIP_TIERS,
  TWIN_TIERS,
} from '../apps/mathTricksLogic';

describe('Mental Math Tricks Engine', () => {
  it('selects the smartest mental math trick for Show Trick helper', () => {
    // Exact double
    const dbl = computeMathTrick('add', 6, 6);
    expect(dbl.trickName).toMatch(/Doubles/i);
    expect(dbl.target).toBe(12);

    // Near-double (Twins + 1)
    const near = computeMathTrick('add', 6, 7);
    expect(near.trickName).toMatch(/Twins \+ 1/i);
    expect(near.target).toBe(13);

    // Bridge through 10 (8 + 5 -> 10 + 3 = 13)
    const bridge = computeMathTrick('add', 8, 5);
    expect(bridge.trickName).toMatch(/Make a 10/i);
    expect(bridge.target).toBe(13);

    // Flip to bigger number & count on (2 + 7)
    const flip = computeMathTrick('add', 2, 7);
    expect(flip.trickName).toMatch(/Start Bigger/i);
    expect(flip.start).toBe(7);
    expect(flip.target).toBe(9);

    // Subtraction hop back
    const sub = computeMathTrick('sub', 11, 3);
    expect(sub.trickName).toMatch(/Hop Back/i);
    expect(sub.target).toBe(8);
  });

  it('generates valid Frog Hop problems across all 4 tiers', () => {
    for (const t of FROG_TIERS) {
      for (let i = 0; i < 10; i++) {
        const p = generateFrogProblem(t.key);
        const expected = p.op === '+' ? p.a + p.b : p.a - p.b;
        expect(p.answer).toBe(expected);
        if (t.key === 'flip-bigger') {
          expect(p.startPad).toBe(Math.max(p.a, p.b));
        }
        if (t.key === 'ten-jumps') {
          expect(p.startPad + p.tenJumps * 10 + p.oneJumps).toBe(p.answer);
        }
      }
    }
  });

  it('generates valid Make-a-10 Rocket problems across all 3 tiers', () => {
    for (const t of ROCKET_TIERS) {
      for (let i = 0; i < 10; i++) {
        const p = generateRocketProblem(t.key);
        expect(p.choices).toContain(p.answer);
        expect(p.choices).toHaveLength(4);
        if (t.key !== 'make10') {
          expect(p.a + p.needToFillTen).toBe(p.friendlyTen);
          expect(p.friendlyTen + p.leftover).toBe(p.answer);
        }
      }
    }
  });

  it('generates valid Twin Towers problems across all 3 tiers', () => {
    for (const t of TWIN_TIERS) {
      for (let i = 0; i < 10; i++) {
        const p = generateTwinProblem(t.key);
        expect(p.a + p.b).toBe(p.answer);
        expect(p.baseDouble * 2 + p.extra).toBe(p.answer);
        expect(p.choices).toContain(p.answer);
      }
    }
  });

  it('generates valid Skip-Count Speedway & Flash Dot problems', () => {
    for (const t of SKIP_TIERS) {
      const p = generateSkipProblem(t.key);
      expect(p.choices).toContain(p.answer);
      if (t.key === 'tens-ones') {
        expect((p.tens || 0) * 10 + (p.ones || 0)).toBe(p.answer);
      } else {
        expect(p.sequence[p.missingIndex]).toBeNull();
      }
    }
    for (const t of FLASH_TIERS) {
      const p = generateFlashProblem(t.key);
      expect(p.choices).toContain(p.count);
      expect(p.flashMs).toBeGreaterThanOrEqual(1500);
    }
  });
});
