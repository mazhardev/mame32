import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { H, PAD, W, create, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const ready = (s: State) => {
  s.bannerT = 0;
  s.pauseT = 0;
};

describe('car ball', () => {
  it('drives, steers and boosts', () => {
    const s = create('normal', rng('d'));
    ready(s);
    const x = s.me.x;
    for (let k = 0; k < 15; k++) update(s, 1 / 30, inputWith(['up'], []));
    expect(s.me.x).toBeGreaterThan(x + 30);
    const a = s.me.a;
    for (let k = 0; k < 5; k++) update(s, 1 / 30, inputWith(['up', 'right'], []));
    expect(s.me.a).toBeGreaterThan(a);
    const fuel = s.me.boost;
    for (let k = 0; k < 5; k++) update(s, 1 / 30, inputWith(['action'], []));
    expect(s.me.boost).toBeLessThan(fuel);
  });

  it('hitting the ball pushes it', () => {
    const s = create('normal', rng('h'));
    ready(s);
    s.me.x = 200;
    s.me.y = H / 2;
    s.me.a = 0;
    s.me.v = 200;
    s.bot.x = W - 40;
    s.ball = { x: 228, y: H / 2, vx: 0, vy: 0 };
    update(s, 1 / 30, inputWith(['up'], []));
    expect(s.ball.vx).toBeGreaterThan(150);
  });

  it('a ball in the right goal is your goal and a kickoff follows', () => {
    const s = create('normal', rng('g'));
    ready(s);
    s.ball = { x: W - PAD + 4, y: H / 2, vx: 200, vy: 0 };
    update(s, 1 / 30, emptyInput());
    expect(s.goals).toEqual([1, 0]);
    expect(s.ball.x).toBe(W / 2);
  });

  it('losing a match costs a heart and gives a rematch', () => {
    const s = create('hard', rng('l'));
    ready(s);
    s.goals = [1, 3];
    s.clock = 0.01;
    update(s, 1 / 30, emptyInput());
    expect(s.hearts).toBe(1);
    expect(s.goals).toEqual([0, 0]);
  });

  it('a boost pad fills the meter', () => {
    const s = create('easy', rng('p'));
    ready(s);
    s.me.boost = 0;
    s.me.x = s.pads[0].x;
    s.me.y = s.pads[0].y;
    update(s, 1 / 30, emptyInput());
    expect(s.me.boost).toBe(100);
  });

  it('the autopilot wins the cup', () => {
    for (const [d, seed] of [['easy', 'easy0'], ['normal', 'normal1'], ['hard', 'hard0']] as const) {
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
    s.me.boosting = true;
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 3, 6]);
    expect(game.achievements?.length).toBe(4);
  });
});
