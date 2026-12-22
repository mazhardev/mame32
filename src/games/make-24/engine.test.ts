import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { apply, frac, is24, makePuzzle, pointsFor, show, solutions } from './engine';
import { game } from './definition';

describe('make 24', () => {
  it('does exact fraction arithmetic', () => {
    expect(apply(frac(1), '÷', frac(3))).toEqual(frac(1, 3));
    expect(show(apply(frac(8), '÷', frac(3))!)).toBe('8/3');
    expect(apply(frac(8), '÷', frac(1, 3))).toEqual(frac(24));
    expect(apply(frac(2), '÷', frac(0))).toBeNull();
    expect(is24(apply(frac(5), '×', apply(frac(5), '−', apply(frac(1), '÷', frac(5))!)!)!)).toBe(true);
  });

  it('finds solutions and knows when there are none', () => {
    expect(solutions([4, 6, 1, 1]).length).toBeGreaterThan(0);
    expect(solutions([1, 1, 1, 1])).toEqual([]);
    // 3 3 8 8 only works through fractions: 8 ÷ (3 − 8 ÷ 3).
    expect(solutions([3, 3, 8, 8], true)).toEqual([]);
    expect(solutions([3, 3, 8, 8]).length).toBeGreaterThan(0);
  });

  it('every generated puzzle can be solved', () => {
    const random = createRng('p').next;
    for (const d of ['easy', 'normal', 'hard'] as const) {
      for (let k = 0; k < 15; k++) {
        const nums = makePuzzle(d, random);
        expect(nums).toHaveLength(4);
        expect(solutions(nums, d !== 'hard').length, `${d} ${nums}`).toBeGreaterThan(0);
        expect(Math.max(...nums)).toBeLessThanOrEqual(d === 'easy' ? 9 : d === 'normal' ? 10 : 13);
      }
    }
  });

  it('rewards quick solves', () => {
    expect(pointsFor(5, 'normal')).toBeGreaterThan(pointsFor(20, 'normal'));
    expect(pointsFor(500, 'easy')).toBe(50);
  });

  it('has a full definition', () => {
    expect(game.achievements?.length).toBeGreaterThanOrEqual(4);
  });
});
