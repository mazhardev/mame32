import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { GOAL_W, GROUND, HEAD_R, W, create, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const ready = (s: State) => {
  s.bannerT = 0;
  s.pauseT = 0;
};

describe('big head kick', () => {
  it('moves and jumps', () => {
    const s = create('normal', rng('m'));
    ready(s);
    const x = s.me.x;
    for (let k = 0; k < 10; k++) update(s, 1 / 30, inputWith(['right'], []));
    expect(s.me.x).toBeGreaterThan(x + 40);
    update(s, 1 / 30, inputWith([], ['up']));
    update(s, 1 / 30, emptyInput());
    expect(s.me.y).toBeLessThan(GROUND - HEAD_R - 5);
  });

  it('a kick sends the ball toward the rival goal', () => {
    const s = create('normal', rng('k'));
    ready(s);
    s.ball = { x: s.me.x + 18, y: GROUND - 12, vx: 0, vy: 0, spin: 0 };
    update(s, 1 / 30, inputWith([], ['action']));
    update(s, 1 / 30, emptyInput());
    update(s, 1 / 30, emptyInput());
    expect(s.ball.vx).toBeGreaterThan(200);
  });

  it('a ball in the right goal is your goal', () => {
    const s = create('normal', rng('g'));
    ready(s);
    s.ball = { x: W - GOAL_W + 4, y: GROUND - 20, vx: 200, vy: 0, spin: 0 };
    update(s, 1 / 30, emptyInput());
    expect(s.goals).toEqual([1, 0]);
    expect(s.totalGoals).toBe(1);
  });

  it('losing a match costs a heart and gives a rematch', () => {
    const s = create('hard', rng('l'));
    ready(s);
    s.goals = [0, 2];
    s.clock = 0.01;
    update(s, 1 / 30, emptyInput());
    expect(s.hearts).toBe(1);
    expect(s.levelIndex).toBe(0);
    expect(s.goals).toEqual([0, 0]);
  });

  it('a draw at the whistle goes to golden goal', () => {
    const s = create('easy', rng('d'));
    ready(s);
    s.clock = 0.01;
    update(s, 1 / 30, emptyInput());
    expect(s.golden).toBe(true);
    s.bannerT = 0;
    s.ball = { x: W - GOAL_W + 4, y: GROUND - 20, vx: 200, vy: 0, spin: 0 };
    update(s, 1 / 30, emptyInput());
    expect(s.levelIndex).toBe(1);
  });

  it('the autopilot wins the league', () => {
    for (const [d, seed] of [['easy', 'easy0'], ['normal', 'normal1'], ['hard', 'hard2']] as const) {
      const s = create(d, rng(seed));
      s.autoPlay = true;
      runSteps(update, s, 1500);
      expect(s.won, d).toBe(true);
    }
  });

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('r'));
    const ctx = fakeCtx();
    render(ctx, s);
    ready(s);
    s.autoPlay = true;
    runSteps(update, s, 3);
    s.golden = true;
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 3, 6]);
    expect(game.achievements?.length).toBe(4);
  });
});
