import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { FREE, autoMarks, callOrder, complete, letterFor, makeCard, validClaim } from './engine';
import { game } from './definition';

describe('bingo', () => {
  it('builds cards with the right numbers in each column and a free middle', () => {
    const random = createRng('c').next;
    for (let k = 0; k < 50; k++) {
      const card = makeCard(random);
      expect(card[FREE]).toBe(0);
      expect(new Set(card).size).toBe(25);
      card.forEach((n, i) => {
        if (i === FREE) return;
        const col = i % 5;
        expect(n).toBeGreaterThan(col * 15);
        expect(n).toBeLessThanOrEqual(col * 15 + 15);
      });
    }
    expect(letterFor(1)).toBe('B');
    expect(letterFor(45)).toBe('N');
    expect(letterFor(75)).toBe('O');
  });

  it('calls every ball once', () => {
    const order = callOrder(createRng('o').next);
    expect(new Set(order).size).toBe(75);
  });

  it('recognises lines, corners and a full house', () => {
    const m = new Array(25).fill(false);
    [10, 11, 13, 14].forEach((i) => (m[i] = true));
    expect(complete(m, 'line')).toBe(true);
    expect(complete(m, 'corners')).toBe(false);
    const c = new Array(25).fill(false);
    [0, 4, 20, 24].forEach((i) => (c[i] = true));
    expect(complete(c, 'corners')).toBe(true);
    expect(complete(c, 'line')).toBe(false);
    expect(complete(new Array(25).fill(true), 'full')).toBe(true);
  });

  it('rejects a claim with a square that was never called', () => {
    const card = makeCard(createRng('v').next);
    const called = new Set(card.slice(0, 5));
    const marks = autoMarks(card, called);
    expect(validClaim(card, marks, called, 'line')).toBe(true);
    const cheat = marks.slice();
    cheat[24] = true;
    expect(validClaim(card, cheat, called, 'line')).toBe(false);
  });

  it('a full house needs every number called', () => {
    const random = createRng('f').next;
    const card = makeCard(random);
    const called = new Set<number>();
    let calls = 0;
    for (const n of callOrder(random)) {
      called.add(n);
      calls++;
      if (complete(autoMarks(card, called), 'full')) break;
    }
    expect(calls).toBeGreaterThanOrEqual(24);
    expect(card.filter((n) => n && !called.has(n))).toEqual([]);
  });

  it('has a full definition', () => {
    expect(game.achievements?.length).toBeGreaterThanOrEqual(4);
  });
});
