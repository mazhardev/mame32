import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps, tapAt } from '../_shared/arcade/campaign';
import { emptyInput } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { LEVEL_COUNT, UNDO_BTN, bestMove, create, free, level, solves, take, tileRect, traySizeFor, undo, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const ready = (d: 'easy' | 'normal' | 'hard' = 'normal') => {
  const s = create(d, rng('t'));
  s.bannerT = 0;
  s.banner = '';
  return s;
};

function bot(s: State) {
  if (s.bannerT > 0) return emptyInput();
  const i = bestMove(s.tiles, s.tray, s.traySize);
  if (i < 0) return emptyInput();
  const r = tileRect(s.tiles[i]);
  return tapAt(r.x + r.w / 2, r.y + r.h / 2);
}

describe('trio tiles', () => {
  it('every level has whole trios and can be solved', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      for (let i = 0; i < LEVEL_COUNT; i++) {
        const tiles = level(i, traySizeFor(d));
        expect(tiles.length % 3).toBe(0);
        const counts = new Map<number, number>();
        for (const t of tiles) counts.set(t.icon, (counts.get(t.icon) ?? 0) + 1);
        for (const n of counts.values()) expect(n % 3).toBe(0);
        expect(solves(tiles, traySizeFor(d))).toBe(true);
      }
    }
  });

  it('covered tiles cannot be picked and three of a kind vanish', () => {
    const s = ready();
    const covered = s.tiles.findIndex((_, i) => !s.tiles[i].taken && !free(s.tiles, i));
    if (covered >= 0) expect(take(s, covered)).toBe(false);
    s.tiles = [
      { gx: 0, gy: 0, layer: 0, icon: 3, taken: false },
      { gx: 4, gy: 0, layer: 0, icon: 3, taken: false },
      { gx: 8, gy: 0, layer: 0, icon: 3, taken: false },
      { gx: 0, gy: 4, layer: 0, icon: 1, taken: false },
      { gx: 4, gy: 4, layer: 0, icon: 1, taken: false },
      { gx: 8, gy: 4, layer: 0, icon: 1, taken: false },
    ];
    take(s, 0);
    take(s, 3);
    take(s, 1);
    expect(s.tray).toEqual([3, 3, 1]);
    take(s, 2);
    expect(s.tray).toEqual([1]);
    expect(s.trios).toBe(1);
  });

  it('undo puts the last tile back once', () => {
    const s = ready();
    const i = s.tiles.findIndex((_, k) => free(s.tiles, k));
    take(s, i);
    update(s, 1 / 30, tapAt(UNDO_BTN.x + 5, UNDO_BTN.y + 5));
    expect(s.tiles[i].taken).toBe(false);
    expect(s.tray.length).toBe(0);
    take(s, i);
    expect(undo(s)).toBe(false);
  });

  it('a full tray ends the run', () => {
    const s = ready('hard');
    s.tray = [20, 21, 22, 23, 24];
    const i = s.tiles.findIndex((_, k) => free(s.tiles, k));
    take(s, i);
    expect(s.over).toBe(true);
    expect(s.cause).toMatch(/tray/);
  });

  it('a careful player clears every level on every difficulty', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(d));
      runSteps(update, s, 2000, bot);
      expect(s.won).toBe(true);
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
