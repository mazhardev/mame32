import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { TUNING, bestColor, done, flood, generate, moveLimit, region, scoreFor, solveGreedy, usefulColors } from './engine';
import type { Board } from './engine';
import { game } from './definition';

const board = (n: number, cells: number[], colors = 3): Board => ({ n, colors, cells });

describe('color flood', () => {
  it('finds the flooded area from the top-left corner', () => {
    const b = board(3, [0, 0, 1, 1, 0, 1, 2, 0, 0]);
    expect([...region(b)].sort((x, y) => x - y)).toEqual([0, 1, 4, 7, 8]);
  });

  it('flooding repaints the area and swallows matching neighbours', () => {
    const b = board(3, [0, 0, 1, 1, 0, 1, 2, 0, 0]);
    const next = flood(b, 1);
    expect(next.cells).toEqual([1, 1, 1, 1, 1, 1, 2, 1, 1]);
    expect(region(next).size).toBe(8);
    expect(flood(next, 1)).toBe(next);
    expect(done(flood(next, 2))).toBe(true);
    expect(b.cells).toEqual([0, 0, 1, 1, 0, 1, 2, 0, 0]);
  });

  it('knows which colours would grow the flood', () => {
    const b = board(3, [0, 0, 1, 1, 0, 1, 2, 0, 0]);
    expect([...usefulColors(b)].sort()).toEqual([1, 2]);
  });

  it('the look-ahead player always finishes, so every move limit can be met', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const t = TUNING[d];
      for (let k = 0; k < 5; k++) {
        const b = generate(t.n, t.colors, createRng(`${d}${k}`).next);
        const moves = solveGreedy(b);
        let cur = b;
        for (const c of moves) cur = flood(cur, c);
        expect(done(cur)).toBe(true);
        expect(moveLimit(b, d)).toBe(moves.length + t.slack);
        expect(moves.length).toBeLessThan(t.n * 3);
      }
    }
  });

  it('hints always pick a colour that grows the flood', () => {
    const b = generate(14, 6, createRng('hint').next);
    expect(usefulColors(b).has(bestColor(b))).toBe(true);
  });

  it('scores spare moves and board size', () => {
    expect(scoreFor(3, 14)).toBe(14 * 30 + 300);
    expect(game.achievements?.length).toBe(5);
  });
});
