import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { BODY_R, BODY_Y, BALL_R, GROUND, NET_X, create, fallX, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const ready = (s: State) => {
  s.bannerT = 0;
};
const live = (s: State, x: number, y: number, vx: number, vy: number) => {
  s.ball = { x, y, vx, vy, live: true };
};

describe('beach volley', () => {
  it('predicts where the ball falls', () => {
    expect(fallX({ x: 100, y: 100, vx: 0, vy: 0 }, 200)).toBeCloseTo(100);
    expect(fallX({ x: 100, y: 100, vx: 100, vy: 0 }, 200)).toBeGreaterThan(100);
  });

  it('the ball bounces off you toward the net', () => {
    const s = create('normal', rng('b'));
    ready(s);
    live(s, s.me.x + 2, s.me.y - BODY_Y - BODY_R - BALL_R + 2, 0, 200);
    update(s, 1 / 30, emptyInput());
    expect(s.ball.vy).toBeLessThan(0);
    expect(s.ball.vx).toBeGreaterThan(100);
    expect(s.touches).toBe(1);
  });

  it('a long pass goes further than a short one', () => {
    const far = create('normal', rng('l'));
    ready(far);
    live(far, far.me.x, far.me.y - BODY_Y - BODY_R - BALL_R + 2, 0, 200);
    update(far, 1 / 30, inputWith(['right'], []));
    const near = create('normal', rng('l'));
    ready(near);
    live(near, near.me.x, near.me.y - BODY_Y - BODY_R - BALL_R + 2, 0, 200);
    update(near, 1 / 30, inputWith(['left'], []));
    expect(far.ball.vx).toBeGreaterThan(near.ball.vx + 40);
  });

  it('a ball landing on the rival sand is your point; four touches is a fault', () => {
    const s = create('normal', rng('p'));
    ready(s);
    live(s, NET_X + 80, GROUND - BALL_R - 1, 0, 100);
    s.bot.x = NET_X + 200;
    update(s, 1 / 30, emptyInput());
    expect(s.points).toEqual([1, 0]);
    s.bannerT = 0;
    s.touchSide = 0;
    s.touches = 3;
    s.hitCool = 0;
    live(s, s.me.x, s.me.y - BODY_Y - BODY_R - BALL_R + 2, 0, 200);
    update(s, 1 / 30, emptyInput());
    expect(s.points[1]).toBe(1);
  });

  it('jumping near the net with spike held smashes the ball down', () => {
    const s = create('normal', rng('s'));
    ready(s);
    s.me.x = NET_X - 40;
    s.me.y = GROUND - 90;
    live(s, s.me.x + 4, s.me.y - BODY_Y - BODY_R - BALL_R + 2, 0, 100);
    update(s, 1 / 30, inputWith(['action'], []));
    expect(s.ball.vy).toBeGreaterThan(0);
    expect(s.ball.vx).toBeGreaterThan(300);
    expect(s.spikes).toBe(1);
  });

  it('the autopilot wins matches on every difficulty', () => {
    for (const [d, seed, start] of [['easy', 'easy0', 0], ['normal', 'normal1', 6], ['hard', 'hard1', 8]] as const) {
      const s = create(d, rng(seed), start);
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
    runSteps(update, s, 4);
    s.touchSide = 0;
    s.touches = 2;
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 3, 6]);
    expect(game.achievements?.length).toBe(4);
  });
});
