import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { COLS, ROWS, blocked, create, findBridge, idx, landing, sandStep, swap, update } from './engine';
import { botInput } from './bot';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const ready = (d: 'easy' | 'normal' | 'hard' = 'normal', start = 0) => {
  const s = create(d, rng('t' + d), start);
  s.bannerT = 0;
  s.banner = '';
  return s;
};

describe('sand slide', () => {
  it('sand falls and slides into gaps', () => {
    const grid = new Uint8Array(COLS * ROWS);
    grid[idx(10, 0)] = 1;
    grid[idx(10, ROWS - 1)] = 2;
    for (let k = 0; k < ROWS; k++) sandStep(grid, k % 2 === 0);
    expect(grid[idx(10, ROWS - 1)]).toBe(2);
    expect(grid[idx(9, ROWS - 1)] === 1 || grid[idx(11, ROWS - 1)] === 1).toBe(true);
  });

  it('a one-colour path from wall to wall is a bridge', () => {
    const grid = new Uint8Array(COLS * ROWS);
    for (let c = 0; c < COLS - 1; c++) grid[idx(c, ROWS - 1)] = 1;
    expect(findBridge(grid)).toBeNull();
    grid[idx(COLS - 1, ROWS - 2)] = 1; // diagonal still joins
    const bridge = findBridge(grid);
    expect(bridge?.color).toBe(0);
    expect(bridge?.cells.length).toBe(COLS);
    grid[idx(COLS - 1, ROWS - 2)] = 2;
    expect(findBridge(grid)).toBeNull();
  });

  it('blocks move, turn, drop and become sand', () => {
    const s = ready();
    const x0 = s.piece.x;
    update(s, 1 / 30, inputWith([], ['left']));
    expect(s.piece.x).toBeLessThan(x0);
    const id = s.piece.id;
    update(s, 1 / 30, inputWith([], ['action']));
    runSteps(update, s, 2);
    expect(s.piece.id).not.toBe(id);
    expect(s.grid.some((v) => v > 0)).toBe(true);
    expect(landing(s.grid, s.piece.shape, 0)).toBeGreaterThan(0);
  });

  it('swap works once per block', () => {
    const s = ready();
    const next = s.next.id;
    expect(swap(s)).toBe(true);
    expect(s.piece.id).toBe(next);
    expect(swap(s)).toBe(false);
  });

  it('a full board ends the run', () => {
    const s = ready();
    for (let r = 4; r < ROWS; r++) for (let c = 0; c < COLS; c++) s.grid[idx(c, r)] = ((c + r) % 2) + 1;
    expect(blocked(s.grid, s.piece.shape, s.piece.x, 3)).toBe(true);
    runSteps(update, s, 3, () => inputWith([], ['action']));
    expect(s.over).toBe(true);
    expect(s.won).toBe(false);
  });

  it('clearing the goal moves to the next level', () => {
    const s = ready();
    s.lines = s.goal - 1;
    for (let c = 0; c < COLS; c++) s.grid[idx(c, ROWS - 1)] = 1;
    runSteps(update, s, 1);
    expect(s.cleared).toBe(1);
    expect(s.levelIndex).toBe(1);
  });

  it('a careful player wins a whole run on every difficulty', () => {
    const seeds = { easy: 'e', normal: 'b', hard: 'e' } as const;
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(seeds[d] + d));
      const memo = { id: -1, x: 0, turns: 0 };
      runSteps(update, s, 3000, (st) => botInput(st, memo));
      expect(s.won).toBe(true);
    }
  }, 120000);

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('d'));
    const ctx = fakeCtx();
    const memo = { id: -1, x: 0, turns: 0 };
    for (let i = 0; i < 6; i++) {
      runSteps(update, s, 1, (st) => botInput(st, memo));
      render(ctx, s);
    }
    update(s, 1 / 30, emptyInput());
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 4, 8]);
    expect(game.achievements?.length).toBe(5);
  });
});
