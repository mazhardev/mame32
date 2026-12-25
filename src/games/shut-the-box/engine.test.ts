import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { canRollOne, chooseTiles, combos, expected, openSum, preferOneDie, roundScore, shut, total } from './engine';
import type { Level } from './engine';
import { game } from './definition';

const all = (n = 9) => new Array<boolean>(n).fill(true);
const only = (tiles: number[], n = 9) => Array.from({ length: n }, (_, i) => tiles.includes(i + 1));

describe('shut the box', () => {
  it('lists every set of open tiles for a roll', () => {
    const cs = combos(all(), 8).map((c) => c.join('+'));
    expect(cs.sort()).toEqual(['1+2+5', '1+3+4', '1+7', '2+6', '3+5', '8'].sort());
    expect(combos(only([1, 2]), 9)).toEqual([]);
  });

  it('only allows one die once tiles 7 and up are shut', () => {
    expect(canRollOne(all())).toBe(false);
    expect(canRollOne(only([1, 2, 6]))).toBe(true);
    expect(canRollOne(only([1, 2, 6, 10], 12))).toBe(false);
  });

  it('scores the shut tiles and a bonus for shutting the box', () => {
    expect(total(9)).toBe(45);
    expect(roundScore(only([1, 2]))).toBe(42);
    expect(roundScore(only([]))).toBe(95);
    expect(openSum(shut(all(), [9, 1]))).toBe(35);
  });

  it('knows the odds: one die is better with only small tiles left', () => {
    expect(expected(only([]))).toBe(0);
    expect(preferOneDie(only([1, 2]))).toBe(true);
    // A lone 1 can only be closed by rolling a 1, so the expected leftover is 5/6.
    expect(expected(only([1]))).toBeCloseTo(5 / 6, 6);
  });

  it('every computer level makes legal picks, and hard plays best', () => {
    const play = (level: Level, seed: string) => {
      const rng = createRng(seed).next;
      let open = all();
      for (;;) {
        const one = level === 'hard' && preferOneDie(open);
        const d = one ? 1 + Math.floor(rng() * 6) : 2 + Math.floor(rng() * 6) + Math.floor(rng() * 6);
        const pick = chooseTiles(open, d, level, rng);
        if (!pick) return openSum(open);
        expect(pick.reduce((a, b) => a + b, 0)).toBe(d);
        expect(pick.every((t) => open[t - 1])).toBe(true);
        open = shut(open, pick);
        if (!openSum(open)) return 0;
      }
    };
    const avg = (level: Level) => {
      let sum = 0;
      for (let i = 0; i < 300; i++) sum += play(level, `${level}${i}`);
      return sum / 300;
    };
    const easy = avg('easy');
    const hard = avg('hard');
    expect(hard).toBeLessThan(easy);
    expect(hard).toBeLessThan(15);
  });

  it('defines five achievements', () => {
    expect(game.achievements?.length).toBe(5);
  });
});
