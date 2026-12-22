import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { boxLines, captures, chooseLine, components, doubleDeal, giveaway, initial, isOver, lineBoxes, play, safeLines, score } from './engine';
import type { DBState } from './engine';
import { game } from './definition';

/** Draws lines without caring whose turn it is. */
function draw(s: DBState, lines: number[]): DBState {
  const next = { ...s, lines: s.lines.slice() };
  for (const l of lines) next.lines[l] = 1;
  return next;
}

describe('dots and boxes', () => {
  it('numbers lines so every box has four distinct sides', () => {
    const s = initial(3);
    expect(s.lines).toHaveLength(24);
    const seen = new Set<number>();
    for (let b = 0; b < 9; b++) {
      const ls = boxLines(s, b);
      expect(new Set(ls).size).toBe(4);
      for (const l of ls) {
        expect(lineBoxes(s, l)).toContain(b);
        seen.add(l);
      }
    }
    expect(seen.size).toBe(24);
  });

  it('closing a box scores it and keeps the turn', () => {
    let s = initial(2);
    const [top, bottom, left, right] = boxLines(s, 0);
    s = draw(s, [top, bottom, left]);
    const r = play(s, right);
    expect(r.completed).toEqual([0]);
    expect(r.state.turn).toBe(1);
    expect(score(r.state, 1)).toBe(1);
    const miss = play(initial(2), top);
    expect(miss.state.turn).toBe(2);
  });

  it('can close two boxes with one line', () => {
    let s = initial(1, 2);
    const shared = boxLines(s, 0)[3];
    s = draw(s, s.lines.map((_, i) => i).filter((i) => i !== shared));
    const r = play(s, shared);
    expect(r.completed).toHaveLength(2);
    expect(isOver(r.state)).toBe(true);
  });

  it('the computer takes a free box and otherwise plays safe', () => {
    let s = initial(3);
    const [top, bottom, left] = boxLines(s, 4);
    s = draw(s, [top, bottom, left]);
    expect(captures(s)).toEqual([boxLines(s, 4)[3]]);
    expect(chooseLine({ ...s, turn: 2 }, 'normal')).toBe(boxLines(s, 4)[3]);
    const fresh = initial(3);
    const random = createRng('safe').next;
    for (let k = 0; k < 20; k++) expect(safeLines(fresh)).toContain(chooseLine(fresh, 'normal', random));
  });

  it('gives away the smallest chain when it must', () => {
    // A 1×3 strip with all outer lines drawn except one end: a chain of 3.
    // Plus a separate single box with two sides. The computer should open the single box.
    const s = initial(1, 5);
    const strip = [0, 1, 2];
    const lines = new Set<number>();
    for (const b of strip) {
      const [t, bo] = boxLines(s, b);
      lines.add(t);
      lines.add(bo);
    }
    lines.add(boxLines(s, 0)[2]);
    // Box 4 alone with top and bottom drawn; box 3 fully separates them on its own sides.
    const [t4, b4] = boxLines(s, 4);
    lines.add(t4);
    lines.add(b4);
    const [t3, b3, l3] = boxLines(s, 3);
    lines.add(t3);
    lines.add(b3);
    lines.add(l3);
    const board = draw(s, [...lines]);
    const r = play(board, boxLines(s, 3)[3]);
    const pos = { ...r.state, turn: 2 as const };
    expect(safeLines(pos)).toEqual([]);
    const pick = chooseLine(pos, 'normal');
    expect(giveaway(pos, pick)).toBeLessThan(3);
    expect(components(pos).map((c) => c.size).sort()).toEqual([1, 3]);
  });

  it('on Hard declines the last two boxes to keep control', () => {
    // Two separate chains of four in a 2×4 board, one already opened.
    const s = initial(2, 4);
    const all = s.lines.map((_, i) => i);
    // Leave open: the lines inside each row (between boxes) and both ends of each row.
    const keep = new Set<number>();
    for (const row of [0, 1]) {
      for (let c = 0; c < 3; c++) keep.add(boxLines(s, row * 4 + c)[3]);
      keep.add(boxLines(s, row * 4 + 3)[3]);
      keep.add(boxLines(s, row * 4)[2]);
    }
    let board = draw(s, all.filter((l) => !keep.has(l)));
    // Open the top chain at its right end.
    board = { ...board, turn: 2 };
    board = play(board, boxLines(s, 3)[3]).state;
    board = { ...board, turn: 1 };
    // Take two boxes from the right end, leaving two.
    board = play(board, boxLines(s, 2)[3]).state;
    board = play(board, boxLines(s, 1)[3]).state;
    const deal = doubleDeal(board);
    expect(deal).not.toBeNull();
    expect(chooseLine(board, 'hard')).toBe(deal);
    expect(chooseLine(board, 'normal')).not.toBe(deal);
  });

  it('a strong computer beats a casual one', () => {
    const random = createRng('match').next;
    let strong = 0;
    for (let g = 0; g < 16; g++) {
      let s = initial(4);
      const hardSide = g % 2 ? 1 : 2;
      while (!isOver(s)) s = play(s, chooseLine(s, s.turn === hardSide ? 'hard' : 'easy', random)).state;
      if (score(s, hardSide) > score(s, hardSide === 1 ? 2 : 1)) strong++;
    }
    expect(strong).toBeGreaterThanOrEqual(13);
  });

  it('has a full definition', () => {
    expect(game.multiplayer).toBe('local-multiplayer');
    expect(game.achievements).toHaveLength(5);
  });
});
