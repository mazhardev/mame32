import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { makeCourse } from './course';
import { LEVEL_COUNT, QUALIFY, create, place, player, race, update } from './engine';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;

describe('wobble race', () => {
  it('every course has a finish, checkpoints and an open gap in each squeeze', () => {
    for (let i = 0; i < LEVEL_COUNT; i++) {
      const c = makeCourse(i);
      expect(c.finishY).toBeLessThan(-1000);
      expect(c.checkpoints.length).toBe(4 + i);
      for (const q of c.squeezes) {
        expect(q.gaps.length).toBe(2);
        for (const g of q.gaps) expect(g.half).toBeGreaterThanOrEqual(24);
      }
    }
  });

  it('running up with the keys moves the racer', () => {
    const s = create('normal', rng('k'));
    s.bannerT = 0;
    s.countdown = 0;
    const y0 = player(s).y;
    for (let k = 0; k < 30; k++) update(s, 1 / 30, inputWith(['up'], []));
    expect(player(s).y).toBeLessThan(y0 - 80);
  });

  it('dash gives a burst and then cools down', () => {
    const s = create('normal', rng('d'));
    s.bannerT = 0;
    s.countdown = 0;
    update(s, 1 / 30, inputWith(['up'], ['action']));
    expect(player(s).dashT).toBeGreaterThan(0);
    expect(player(s).dashCd).toBeGreaterThan(2);
  });

  it('standing still loses the round', () => {
    const s = create('easy', rng('s'));
    runSteps(update, s, 120, () => emptyInput());
    expect(s.over).toBe(true);
    expect(s.cause).toMatch(/Knocked out/);
  });

  it('a hole sends a racer back to the checkpoint', () => {
    const s = create('normal', rng('h'), 1);
    const hole = makeCourse(1).holes[0] ?? makeCourse(2).holes[0];
    const me = player(s);
    s.course.holes = [hole];
    me.x = hole.x + hole.w / 2;
    me.y = hole.y + hole.h / 2;
    race(s, 1 / 30, emptyInput());
    expect(me.fallT).toBeGreaterThan(0);
    for (let k = 0; k < 60; k++) race(s, 1 / 30, emptyInput());
    expect(me.y).toBeGreaterThan(hole.y);
  });

  it('the autopilot goes through every round and wins the final', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(d));
      s.autoPlay = true;
      runSteps(update, s, 400, () => emptyInput());
      expect(s.won, d).toBe(true);
      expect(s.cleared).toBe(LEVEL_COUNT);
      expect(QUALIFY[LEVEL_COUNT - 1]).toBe(1);
    }
  });

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('r'));
    const ctx = fakeCtx();
    render(ctx, s);
    s.bannerT = 0;
    s.autoPlay = true;
    for (let k = 0; k < 400; k++) {
      update(s, 1 / 30, emptyInput());
      if (k % 50 === 0) render(ctx, s);
    }
    player(s).stun = 0.2;
    s.outcomeT = 1;
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(place(s)).toBeGreaterThan(0);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 2, 4]);
    expect(game.achievements?.length).toBe(4);
  });
});
