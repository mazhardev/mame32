import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps, tapAt } from '../_shared/arcade/campaign';
import { emptyInput } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { LEVEL_COUNT, bestMove, create, level, move, positionKey, remaining, settle, slotRect, solves, update } from './engine';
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

function makeBot() {
  const seen = new Set<string>();
  let queued: { x: number; y: number } | null = null;
  return (s: State) => {
    if (s.bannerT > 0) return emptyInput();
    if (queued) {
      const q = queued;
      queued = null;
      return tapAt(q.x, q.y);
    }
    seen.add(positionKey(s.shelves));
    const m = bestMove(s.shelves, seen);
    if (!m) return emptyInput();
    const from = slotRect(m[0], m[1]);
    const to = slotRect(m[2], m[3]);
    queued = { x: to.x + 10, y: to.y + 20 };
    return tapAt(from.x + 10, from.y + 20);
  };
}

describe('shelf sort', () => {
  it('every level has whole sets and can be solved', () => {
    for (let i = 0; i < LEVEL_COUNT; i++) {
      const l = level(i).shelves;
      const counts = new Map<number, number>();
      for (const sh of l) for (const row of sh) for (const v of row) if (v >= 0) counts.set(v, (counts.get(v) ?? 0) + 1);
      for (const n of counts.values()) expect(n % 3).toBe(0);
      expect(solves(l)).toBeGreaterThanOrEqual(0);
    }
  });

  it('three alike clear and the row behind moves forward', () => {
    const shelves = [[[1, 1, 1], [2, 3, -1]], [[-1, -1, -1]]];
    expect(settle(shelves)).toBe(1);
    expect(shelves[0][0]).toEqual([2, 3, -1]);
  });

  it('tap an item then a shelf to move it', () => {
    const s = ready();
    s.shelves = [[[1, 1, -1]], [[1, 2, -1]], [[2, 2, 3]], [[3, 3, -1]]];
    const a = slotRect(1, 0);
    const b = slotRect(0, 2);
    update(s, 1 / 30, tapAt(a.x + 5, a.y + 10));
    expect(s.held).toEqual({ shelf: 1, slot: 0 });
    update(s, 1 / 30, tapAt(b.x + 5, b.y + 10));
    expect(s.sets).toBe(1);
    expect(s.shelves[0][0]).toEqual([-1, -1, -1]);
    expect(move(s, 2, 0, 2, 1)).toBe(false);
  });

  it('running out of time or space ends the run', () => {
    const s = ready();
    runSteps(update, s, s.timeMax + 1);
    expect(s.cause).toMatch(/Time/);
    const t = ready();
    t.shelves = [[[1, 2, 3]], [[2, 3, -1]], [[3, 1, 2]]];
    expect(move(t, 1, 0, 1, 2)).toBe(false);
    expect(move(t, 0, 0, 1, 2)).toBe(true);
    expect(t.over).toBe(true);
    expect(t.cause).toMatch(/space/);
    expect(remaining(t.shelves)).toBeGreaterThan(0);
  });

  it('a careful player clears every level on every difficulty', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(d));
      const bot = makeBot();
      runSteps(update, s, 3000, bot);
      expect(s.won).toBe(true);
    }
  });

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('d'));
    const ctx = fakeCtx();
    const bot = makeBot();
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
