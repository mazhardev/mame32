import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps, tapAt } from '../_shared/arcade/campaign';
import { emptyInput } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { COLS, LEVEL_COUNT, SEATS, bestMove, board, canLeave, benchSizeFor, cellPos, create, level, solves, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const ready = (d: 'easy' | 'normal' | 'hard' = 'normal', start = 0) => {
  const s = create(d, rng('t'), start);
  s.bannerT = 0;
  s.banner = '';
  return s;
};

function bot(s: State) {
  if (s.bannerT > 0) return emptyInput();
  const i = bestMove(s.rows, s.riders, s.beds, s.bus ? s.bus.color : null, s.buses, s.bench, s.benchSize);
  if (i < 0) return emptyInput();
  const p = cellPos(s.riders[i].c, s.riders[i].r);
  return tapAt(p.x, p.y);
}

describe('bus board', () => {
  it('every level fills whole buses and can be solved', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      for (let i = 0; i < LEVEL_COUNT; i++) {
        const l = level(i, benchSizeFor(d));
        expect(l.riders.length % SEATS).toBe(0);
        expect(l.buses.length * SEATS).toBe(l.riders.length);
        expect(solves(l, benchSizeFor(d))).toBe(true);
      }
    }
  });

  it('only passengers with a path to the road can leave', () => {
    const riders = [
      { c: 0, r: 0, color: 0, gone: false },
      { c: 1, r: 0, color: 0, gone: false },
      { c: 0, r: 1, color: 0, gone: false },
    ];
    // (0,1) is boxed in by a passenger above and a flower bed beside it.
    expect(canLeave(2, riders, [1 + COLS], 2)).toBe(false);
    expect(canLeave(2, riders, [], 2)).toBe(true);
    expect(canLeave(2, riders, [1 + COLS], 0)).toBe(true);
  });

  it('matching passengers board, others wait on the bench', () => {
    const s = ready();
    const bus = s.bus!.color;
    const match = s.riders.findIndex((r, i) => r.color === bus && canLeave(s.rows, s.riders, s.beds, i));
    const other = s.riders.findIndex((r, i) => r.color !== bus && canLeave(s.rows, s.riders, s.beds, i));
    if (match >= 0) {
      expect(board(s, match)).toBe(true);
      expect(s.bus === null || s.bus.filled > 0 || s.busesFilled > 0).toBe(true);
    }
    if (other >= 0) {
      const before = s.bench.length;
      board(s, other);
      expect(s.bench.length).toBe(before + 1);
    }
  });

  it('a full bench ends the run', () => {
    const s = ready('hard');
    s.bench = [9, 9, 9];
    const other = s.riders.findIndex((r, i) => r.color !== s.bus!.color && canLeave(s.rows, s.riders, s.beds, i));
    expect(other).toBeGreaterThanOrEqual(0);
    board(s, other);
    expect(s.over).toBe(true);
    expect(s.cause).toMatch(/bench/);
  });

  it('taps choose the passenger under the finger', () => {
    const s = ready();
    const i = s.riders.findIndex((_, k) => canLeave(s.rows, s.riders, s.beds, k));
    const p = cellPos(s.riders[i].c, s.riders[i].r);
    update(s, 1 / 30, tapAt(p.x + 5, p.y - 5));
    expect(s.moves).toBe(1);
  });

  it('a careful player clears every level on every difficulty', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(d));
      runSteps(update, s, 2000, bot);
      expect(s.won).toBe(true);
      expect(s.cleared).toBe(LEVEL_COUNT);
    }
  });

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('d'));
    const ctx = fakeCtx();
    for (let i = 0; i < 5; i++) {
      runSteps(update, s, 1, bot);
      render(ctx, s);
    }
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 5, 10]);
    expect(game.achievements?.length).toBe(6);
  });
});
