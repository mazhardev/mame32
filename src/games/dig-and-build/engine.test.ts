import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps, tapAt } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { AIR, COLS, DIRT, LEVEL_COUNT, ROCK, ROWS, STONE, T, TOP, at, cellAt, create, dig, makeWorld, place, update } from './engine';
import { shelterBot } from './bot';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;

describe('dig and build', () => {
  it('the world has ground, stone below the dirt and a solid floor', () => {
    const w = makeWorld('x');
    expect(w.grid.length).toBe(COLS * ROWS);
    for (let c = 0; c < COLS; c++) {
      expect(w.grid[(ROWS - 1) * COLS + c]).toBe(ROCK);
      expect(w.grid[(w.surface[c] - 1) * COLS + c]).toBe(AIR);
      expect(w.grid[w.surface[c] * COLS + c]).toBe(DIRT);
    }
  });

  it('digging fills the bag and building spends it, only within reach', () => {
    const s = create('normal', rng('d'));
    s.bannerT = 0;
    const p = s.player;
    const { c } = cellAt(p.x + p.w / 2, 0);
    const feet = Math.floor((p.y + p.h - 1 - TOP) / T);
    expect(dig(s, c, feet + 1)).toBe(true);
    expect(s.dirt).toBe(1);
    expect(dig(s, 0, feet + 1)).toBe(false);
    expect(place(s, c, feet - 3, DIRT)).toBe(true);
    expect(s.dirt).toBe(0);
    expect(place(s, c, feet)).toBe(false);
    expect(at(s, c, feet - 3)).toBe(DIRT);
  });

  it('a tap on a block digs it and a tap on air builds', () => {
    const s = create('easy', rng('t'), 3);
    s.bannerT = 0;
    const p = s.player;
    const { c } = cellAt(p.x + p.w / 2, 0);
    const feet = Math.floor((p.y + p.h - 1 - TOP) / T);
    update(s, 1 / 30, tapAt((c + 1) * T + T / 2, TOP + (feet + 1) * T + T / 2));
    expect(at(s, c + 1, feet + 1)).toBe(AIR);
    update(s, 1 / 30, tapAt(c * T + T / 2, TOP + (feet - 3) * T + T / 2));
    expect(at(s, c, feet - 3)).toBe(STONE);
    update(s, 1 / 30, inputWith([], ['action2']));
    expect(s.block).toBe(DIRT);
  });

  it('standing in the open at night gets you caught', () => {
    const s = create('normal', rng('o'));
    runSteps(update, s, 300, () => emptyInput());
    expect(s.over).toBe(true);
    expect(s.won).toBe(false);
    expect(s.cause).toMatch(/glooms/);
  }, 60000);

  it('a stone bunker lasts all seven nights on every difficulty', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(d));
      runSteps(update, s, 700, shelterBot());
      expect(s.won, d).toBe(true);
      expect(s.cleared).toBe(LEVEL_COUNT);
    }
  }, 120000);

  it('renders day and night cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('r'));
    const ctx = fakeCtx();
    render(ctx, s);
    runSteps(update, s, 50);
    render(ctx, s);
    runSteps(update, s, 8);
    render(ctx, s);
    expect(s.phase).toBe('night');
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(4);
    expect(starts.map((p) => p.index)).toEqual([0, 2, 4]);
    expect(game.achievements?.length).toBe(6);
  });
});
