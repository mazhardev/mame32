import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { CATEGORIES, bestFill, cardFull, chooseHolds, emptyCard, fill, openCategories, roll, scoreFor, total } from './engine';
import type { Card } from './engine';
import { game } from './definition';

describe('yacht dice', () => {
  it('scores every box', () => {
    expect(scoreFor('threes', [3, 3, 1, 3, 6])).toBe(9);
    expect(scoreFor('three', [4, 4, 4, 2, 1])).toBe(15);
    expect(scoreFor('three', [4, 4, 2, 2, 1])).toBe(0);
    expect(scoreFor('four', [6, 6, 6, 6, 2])).toBe(26);
    expect(scoreFor('full', [2, 2, 5, 5, 5])).toBe(25);
    expect(scoreFor('full', [2, 2, 5, 5, 4])).toBe(0);
    expect(scoreFor('small', [1, 3, 2, 4, 4])).toBe(30);
    expect(scoreFor('small', [1, 2, 3, 5, 6])).toBe(0);
    expect(scoreFor('large', [2, 3, 4, 5, 6])).toBe(40);
    expect(scoreFor('large', [1, 2, 3, 4, 6])).toBe(0);
    expect(scoreFor('yacht', [5, 5, 5, 5, 5])).toBe(50);
    expect(scoreFor('chance', [1, 2, 3, 4, 6])).toBe(16);
  });

  it('adds the upper bonus at 63 and the extra Yacht bonus', () => {
    let c: Card = emptyCard();
    for (const [cat, face] of [
      ['ones', 1],
      ['twos', 2],
      ['threes', 3],
      ['fours', 4],
      ['fives', 5],
      ['sixes', 6],
    ] as const)
      c = fill(c, cat, [face, face, face, (face % 6) + 1, ((face + 1) % 6) + 1]);
    expect(total(c)).toBe(63 + 35 + 0);
    c = fill(c, 'yacht', [2, 2, 2, 2, 2]);
    c = fill(c, 'chance', [2, 2, 2, 2, 2]);
    expect(c.extra).toBe(100);
    expect(total(c)).toBe(63 + 35 + 50 + 10 + 100);
    expect(fill(c, 'yacht', [1, 1, 1, 1, 1])).toBe(c);
  });

  it('keeps held dice when rolling', () => {
    const r = roll([6, 6, 1, 2, 3], [true, true, false, false, false], createRng('r').next);
    expect(r.slice(0, 2)).toEqual([6, 6]);
    expect(r.every((d) => d >= 1 && d <= 6)).toBe(true);
  });

  it('the computer fills sensibly and keeps promising dice', () => {
    expect(bestFill(emptyCard(), [3, 3, 3, 3, 3])).toBe('yacht');
    expect(bestFill(emptyCard(), [2, 3, 4, 5, 6])).toBe('large');
    const held = chooseHolds(emptyCard(), [6, 6, 6, 2, 1], 2, 'hard', createRng('h').next);
    expect(held.slice(0, 3)).toEqual([true, true, true]);
  });

  it('a careful computer averages far more than a careless one', () => {
    const random = createRng('games').next;
    const play = (d: 'easy' | 'hard') => {
      let card = emptyCard();
      while (!cardFull(card)) {
        let dice = roll([1, 1, 1, 1, 1], [false, false, false, false, false], random);
        for (let r = 2; r > 0; r--) {
          const held = chooseHolds(card, dice, r, d, random);
          if (held.every(Boolean)) break;
          dice = roll(dice, held, random);
        }
        card = fill(card, d === 'easy' && random() < 0.4 ? openCategories(card)[0] : bestFill(card, dice), dice);
      }
      return total(card);
    };
    let hard = 0;
    let easy = 0;
    for (let g = 0; g < 6; g++) {
      hard += play('hard');
      easy += play('easy');
    }
    expect(hard / 6).toBeGreaterThan(180);
    expect(hard).toBeGreaterThan(easy);
  });

  it('has a full definition', () => {
    expect(CATEGORIES).toHaveLength(13);
    expect(game.achievements).toHaveLength(6);
  });
});
