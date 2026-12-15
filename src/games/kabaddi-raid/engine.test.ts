import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { MID, create, targetFor, teamSize, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const ready = (s: State) => {
  s.bannerT = 0;
};

describe('kabaddi raid', () => {
  it('grows teams and targets with the level', () => {
    expect(teamSize(0)).toBe(4);
    expect(teamSize(9)).toBe(6);
    expect(targetFor(9)).toBeGreaterThan(targetFor(0));
  });

  it('crossing the line starts a raid and the breath runs down', () => {
    const s = create('normal', rng('c'));
    ready(s);
    for (let k = 0; k < 40; k++) update(s, 1 / 30, inputWith(['up'], []));
    expect(s.crossed).toBe(true);
    expect(s.breath).toBeLessThan(10.5);
  });

  it('a tag and a safe return scores and sends the defender off', () => {
    const s = create('normal', rng('t'));
    ready(s);
    s.crossed = true;
    s.raiding = true;
    const d = s.defenders[0];
    s.x = d.x;
    s.y = d.y + 20;
    update(s, 1 / 30, emptyInput());
    expect(d.touched).toBe(true);
    s.y = MID + 20;
    update(s, 1 / 30, emptyInput());
    expect(s.points).toBe(1);
    expect(d.out).toBe(true);
    expect(s.raidsLeft).toBe(5);
  });

  it('a landed lunge is a tackle, but a dodge slips it', () => {
    const s = create('normal', rng('l'));
    ready(s);
    s.crossed = true;
    s.raiding = true;
    const d = s.defenders[1];
    s.x = d.x;
    s.y = d.y + 22;
    s.dashT = 0.2;
    d.lungeT = 0.2;
    d.vx = 0;
    d.vy = 0;
    update(s, 1 / 30, emptyInput());
    expect(s.raidsLeft).toBe(6);
    s.dashT = 0;
    d.lungeT = 0.2;
    s.x = d.x;
    s.y = d.y + 20;
    update(s, 1 / 30, emptyInput());
    expect(s.raidsLeft).toBe(5);
    expect(s.points).toBe(0);
  });

  it('running out of breath ends the raid', () => {
    const s = create('hard', rng('b'));
    ready(s);
    s.crossed = true;
    s.raiding = true;
    s.y = 330 - 40;
    s.x = 30;
    s.breath = 0.01;
    update(s, 1 / 30, emptyInput());
    expect(s.raidsLeft).toBe(5);
  });

  it('the autopilot wins all ten matches', () => {
    for (const [d, seed] of [['easy', 'easy0'], ['normal', 'normal0'], ['hard', 'hard3']] as const) {
      const s = create(d, rng(seed));
      s.autoPlay = true;
      runSteps(update, s, 900);
      expect(s.won, d).toBe(true);
    }
  });

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('r'));
    const ctx = fakeCtx();
    render(ctx, s);
    ready(s);
    s.crossed = true;
    s.defenders[0].touched = true;
    s.defenders[1].out = true;
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 3, 6]);
    expect(game.achievements?.length).toBe(4);
  });
});
