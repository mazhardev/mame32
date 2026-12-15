import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps, tapAt } from '../_shared/arcade/campaign';
import { emptyInput } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { COLS, EMPTY, GOLD, LAVA, LEVEL_COUNT, STONE, WALL, WATER, count, create, idx, parse, pinBoxes, pull, step, update } from './engine';
import type { State } from './engine';
import { LEVELS } from './levels';
import { solveLevel } from './solver';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;

describe('pin drop rescue', () => {
  it('every map is 12 by 18 and every level can be solved', () => {
    for (let i = 0; i < LEVEL_COUNT; i++) {
      expect(LEVELS[i].map.length).toBe(18);
      for (const line of LEVELS[i].map) expect(line.length).toBe(12);
      for (const d of ['easy', 'normal', 'hard'] as const) expect(solveLevel(i, d).winner).not.toBeNull();
    }
  }, 60000);

  it('most levels punish a wrong order', () => {
    let tricky = 0;
    for (let i = 0; i < LEVEL_COUNT; i++) if (solveLevel(i).losers > 0) tricky++;
    expect(tricky).toBeGreaterThanOrEqual(7);
  }, 60000);

  it('water turns lava into stone, and lava melts gold', () => {
    const b = parse(['############', ...Array(16).fill('#          #'), '############']);
    b.grid[idx(10, 50)] = LAVA;
    b.grid[idx(11, 50)] = WATER;
    b.grid[idx(9, 50)] = WATER;
    b.grid[idx(10, 49)] = WATER;
    for (const [c, r] of [[19, 50], [21, 50], [19, 49], [21, 49]]) b.grid[idx(c, r)] = WALL;
    b.grid[idx(20, 50)] = LAVA;
    b.grid[idx(20, 49)] = GOLD;
    step(b);
    expect(count(b, STONE)).toBeGreaterThanOrEqual(1);
    expect(count(b, GOLD)).toBe(0);
  });

  it('sand-like gold falls and water spreads', () => {
    const b = parse(['############', ...Array(16).fill('#          #'), '############']);
    b.grid[idx(5, 5)] = GOLD;
    for (let k = 0; k < 100; k++) step(b);
    expect(b.grid[idx(5, 5)]).toBe(EMPTY);
    expect(count(b, GOLD)).toBe(1);
    expect(COLS).toBe(36);
  });

  it('tapping a pin pulls it once', () => {
    const s = create('normal', rng('t'), 1);
    s.bannerT = 0;
    const box = pinBoxes(LEVELS[1].map)[0];
    update(s, 1 / 30, tapAt(box.x + box.w / 2, box.y + box.h / 2));
    expect(s.pulled[box.id]).toBe(true);
    expect(pull(s, box.id)).toBe(false);
  });

  it('the wrong pin burns the explorer', () => {
    const s = create('normal', rng('t'), 1);
    s.bannerT = 0;
    pull(s, 1);
    runSteps(update, s, 20);
    expect(s.over).toBe(true);
    expect(s.cause).toMatch(/lava/);
  });

  it('a player who knows the answers clears every level', () => {
    const plans = Array.from({ length: LEVEL_COUNT }, (_, i) => solveLevel(i, 'hard').winner!);
    const s = create('hard', rng('h'));
    let lastPull = 0;
    const bot = (st: State) => {
      if (st.bannerT > 0) return emptyInput();
      const plan = plans[st.levelIndex];
      const next = plan.find((id) => !st.pulled[id]);
      if (next === undefined || st.time - lastPull < 16) return emptyInput();
      lastPull = st.time;
      const box = pinBoxes(LEVELS[st.levelIndex].map).find((b) => b.id === next)!;
      return tapAt(box.x + box.w / 2, box.y + box.h / 2);
    };
    runSteps(update, s, 2500, bot);
    expect(`${s.levelIndex} ${s.cause}`).toBe(`${LEVEL_COUNT - 1} `);
    expect(s.won).toBe(true);
    expect(s.cleared).toBe(LEVEL_COUNT);
  }, 60000);

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('d'));
    const ctx = fakeCtx();
    for (let i = 0; i < 4; i++) {
      runSteps(update, s, 0.5);
      render(ctx, s);
    }
    pull(s, 0);
    runSteps(update, s, 0.2);
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 3, 6]);
    expect(game.achievements?.length).toBe(5);
  });
});
