import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { atLeast, chanceTrue, countFace, decide, isRaise, minQuantity, nextActive, resolve, rollAll, totalDice } from './engine';
import type { LDState } from './engine';
import { game } from './definition';

describe("liar's dice", () => {
  it('counts ones as wild', () => {
    expect(countFace([[1, 4, 4], [2, 1], [4]], 4)).toBe(5);
    expect(countFace([[1, 4, 4], [2, 1], [4]], 2)).toBe(3);
  });

  it('only accepts higher bids', () => {
    expect(isRaise(null, { q: 1, f: 2 }, 20)).toBe(true);
    expect(isRaise({ q: 3, f: 4 }, { q: 3, f: 5 }, 20)).toBe(true);
    expect(isRaise({ q: 3, f: 4 }, { q: 4, f: 2 }, 20)).toBe(true);
    expect(isRaise({ q: 3, f: 4 }, { q: 3, f: 3 }, 20)).toBe(false);
    expect(isRaise({ q: 3, f: 4 }, { q: 3, f: 4 }, 20)).toBe(false);
    expect(isRaise(null, { q: 21, f: 4 }, 20)).toBe(false);
    expect(isRaise(null, { q: 2, f: 1 }, 20)).toBe(false);
    expect(minQuantity({ q: 3, f: 4 }, 5)).toBe(3);
    expect(minQuantity({ q: 3, f: 4 }, 2)).toBe(4);
  });

  it('a true bid costs the caller a die, a false one the bidder', () => {
    const s: LDState = { dice: [[1, 5], [5, 2], [3, 3]], counts: [2, 2, 2], turn: 2, bid: { q: 3, f: 5 }, bidder: 1 };
    expect(resolve(s, 2)).toEqual({ loser: 2, actual: 3 });
    expect(resolve({ ...s, bid: { q: 4, f: 5 } }, 2)).toEqual({ loser: 1, actual: 3 });
  });

  it('skips players who are out', () => {
    expect(nextActive([3, 0, 0, 2], 0)).toBe(3);
    expect(nextActive([3, 0, 0, 2], 3)).toBe(0);
  });

  it('works out the odds', () => {
    expect(atLeast(0, 5)).toBe(1);
    expect(atLeast(6, 5)).toBe(0);
    expect(atLeast(1, 1)).toBeCloseTo(1 / 3, 6);
    expect(atLeast(1, 2)).toBeCloseTo(5 / 9, 6);
    expect(chanceTrue([4, 4, 1], 6, { q: 3, f: 4 })).toBe(1);
  });

  it('the computer calls an impossible bid and raises a likely one', () => {
    const random = createRng('ai').next;
    const s: LDState = { dice: [[2, 3, 3, 5, 6], [2, 2, 3, 4, 6], [5], [6]], counts: [5, 5, 1, 1], turn: 1, bid: { q: 9, f: 4 }, bidder: 0 };
    expect(decide(s, 1, 'normal', random).kind).toBe('call');
    const t: LDState = { ...s, bid: { q: 1, f: 2 } };
    const a = decide(t, 1, 'normal', random);
    expect(a.kind).toBe('bid');
    if (a.kind === 'bid') expect(isRaise(t.bid, a.bid, totalDice(t.counts))).toBe(true);
  });

  it('computer games always finish with legal moves', () => {
    const random = createRng('games').next;
    for (let g = 0; g < 20; g++) {
      let counts = [5, 5, 5, 5];
      let s: LDState = { dice: rollAll(counts, random), counts, turn: g % 4, bid: null, bidder: -1 };
      let rounds = 0;
      while (counts.filter((c) => c > 0).length > 1 && rounds < 200) {
        const a = decide(s, s.turn, (['easy', 'normal', 'hard'] as const)[g % 3], random);
        if (a.kind === 'bid') {
          expect(isRaise(s.bid, a.bid, totalDice(counts))).toBe(true);
          s = { ...s, bid: a.bid, bidder: s.turn, turn: nextActive(counts, s.turn) };
        } else {
          expect(s.bid).not.toBeNull();
          const r = resolve(s, s.turn);
          counts = counts.slice();
          counts[r.loser]--;
          rounds++;
          const start = counts[r.loser] > 0 ? r.loser : nextActive(counts, r.loser);
          s = { dice: rollAll(counts, random), counts, turn: start, bid: null, bidder: -1 };
        }
      }
      expect(counts.filter((c) => c > 0)).toHaveLength(1);
    }
  });

  it('has a full definition', () => {
    expect(game.achievements).toHaveLength(4);
  });
});
