import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { TARGET, decide, isFarkle, rollFree, scoreSet, scoringSelections } from './engine';
import { game } from './definition';

const all = (n: number) => new Array(n).fill(true);

describe('farkle', () => {
  it('scores ones, fives and sets', () => {
    expect(scoreSet([1])).toBe(100);
    expect(scoreSet([5, 5])).toBe(100);
    expect(scoreSet([1, 1, 1])).toBe(1000);
    expect(scoreSet([4, 4, 4])).toBe(400);
    expect(scoreSet([4, 4, 4, 4])).toBe(1000);
    expect(scoreSet([3, 3, 3, 3, 3])).toBe(2000);
    expect(scoreSet([2, 2, 2, 2, 2, 2])).toBe(3000);
    expect(scoreSet([2, 2, 2, 1, 5])).toBe(350);
  });

  it('rejects a set with a die that does not score', () => {
    expect(scoreSet([1, 3])).toBe(0);
    expect(scoreSet([2, 2])).toBe(0);
    expect(scoreSet([])).toBe(0);
  });

  it('scores the six dice specials', () => {
    expect(scoreSet([1, 2, 3, 4, 5, 6])).toBe(1500);
    expect(scoreSet([2, 2, 4, 4, 6, 6])).toBe(1500);
    expect(scoreSet([3, 3, 3, 6, 6, 6])).toBe(2500);
    expect(scoreSet([6, 6, 6, 6, 2, 2])).toBe(1500);
    expect(scoreSet([1, 1, 1, 1, 1, 1])).toBe(3000);
  });

  it('spots a Farkle and lists the scoring choices', () => {
    expect(isFarkle([2, 3, 4, 6, 6, 2], all(6))).toBe(true);
    expect(isFarkle([2, 3, 4, 6, 6, 1], all(6))).toBe(false);
    expect(isFarkle([1, 3], [false, true])).toBe(true);
    const opts = scoringSelections([1, 5, 2, 3, 4, 6], all(6));
    expect(opts.map((o) => o.points).sort((a, b) => b - a)[0]).toBe(1500);
  });

  it('rolls only free dice', () => {
    const r = rollFree([1, 1, 1, 1, 1, 1], [false, false, true, true, true, true], createRng('r').next);
    expect(r.slice(0, 2)).toEqual([1, 1]);
  });

  it('banks a winning total and rolls on with plenty of dice', () => {
    const random = createRng('d').next;
    const win = decide([1, 2, 3, 4, 6, 6], all(6), 200, TARGET - 250, 0, 'hard', random);
    expect(win.bank).toBe(true);
    const go = decide([5, 2, 3, 4, 6, 6], all(6), 0, 0, 0, 'hard', random);
    expect(go.bank).toBe(false);
    expect(go.pick.filter(Boolean)).toHaveLength(1);
  });

  it('a careful computer scores more per turn than a reckless one', () => {
    const random = createRng('turns').next;
    const turn = (d: 'easy' | 'normal' | 'hard') => {
      let free = all(6);
      let dice = [1, 1, 1, 1, 1, 1];
      let total = 0;
      for (;;) {
        dice = rollFree(dice, free, random);
        if (isFarkle(dice, free)) return 0;
        const pick = decide(dice, free, total, 0, 0, d, random);
        total += scoreSet(dice.filter((_, i) => pick.pick[i]));
        free = free.map((f, i) => f && !pick.pick[i]);
        if (!free.some(Boolean)) free = all(6);
        if (pick.bank) return total;
      }
    };
    const avg = (d: 'easy' | 'normal' | 'hard') => {
      let n = 0;
      for (let k = 0; k < 600; k++) n += turn(d);
      return n / 600;
    };
    const hard = avg('hard');
    expect(hard).toBeGreaterThan(330);
    expect(hard).toBeGreaterThan(avg('easy'));
  });

  it('has a full definition', () => {
    expect(game.achievements?.length).toBeGreaterThanOrEqual(5);
  });
});
