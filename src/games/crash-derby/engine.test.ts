import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { CAR_R, create, crash, forwardSpeed, me, ram, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const ready = (s: State) => {
  s.bannerT = 0;
  s.startT = 0;
};
const freeze = (s: State) => {
  for (const c of s.cars.slice(1)) {
    c.x = 400;
    c.y = 60;
    c.speed = 0;
  }
};

describe('crash derby', () => {
  it('gas drives the car forward', () => {
    const s = create('normal', rng('g'));
    ready(s);
    freeze(s);
    for (let k = 0; k < 20; k++) update(s, 1 / 30, inputWith(['up'], []));
    expect(forwardSpeed(me(s))).toBeGreaterThan(100);
    expect(me(s).y).toBeLessThan(260);
  });

  it('ramming gives a burst and then needs to charge', () => {
    const s = create('normal', rng('r'));
    ready(s);
    const c = me(s);
    c.ramT = 0;
    ram(s, c);
    expect(forwardSpeed(c)).toBeGreaterThan(100);
    const v = forwardSpeed(c);
    ram(s, c);
    expect(forwardSpeed(c)).toBe(v);
  });

  it('a nose first hit into a door hurts the other car far more', () => {
    const s = create('normal', rng('d'));
    const a = s.cars[0];
    const b = s.cars[1];
    a.x = 200;
    a.y = 160;
    a.a = 0;
    a.vx = 300;
    a.vy = 0;
    b.x = 200 + CAR_R * 2 - 2;
    b.y = 160;
    b.a = Math.PI / 2;
    b.vx = 0;
    b.vy = 0;
    const ha = a.hp;
    const hb = b.hp;
    crash(s, 0, 1);
    expect(hb - b.hp).toBeGreaterThan(3 * (ha - a.hp));
  });

  it('wrecking every rival wins the arena', () => {
    const s = create('normal', rng('w'));
    ready(s);
    for (const c of s.cars.slice(1)) c.alive = false;
    update(s, 1 / 30, emptyInput());
    expect(s.levelIndex).toBe(1);
  });

  it('a wrecked car costs a heart', () => {
    const s = create('normal', rng('l'));
    ready(s);
    me(s).alive = false;
    update(s, 1 / 30, emptyInput());
    expect(s.hearts).toBe(2);
    expect(me(s).alive).toBe(true);
  });

  it('the autopilot wins every arena', () => {
    for (const [d, seed] of [['easy', 'easy0'], ['normal', 'normal0'], ['hard', 'hard1']] as const) {
      const s = create(d, rng(seed));
      s.autoPlay = true;
      runSteps(update, s, 1500);
      expect(s.won, d).toBe(true);
    }
  });

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('x'));
    const ctx = fakeCtx();
    render(ctx, s);
    ready(s);
    s.cars[1].alive = false;
    s.wrench = { x: 100, y: 100 };
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 3, 6]);
    expect(game.achievements?.length).toBe(4);
  });
});
