import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { runSteps } from '../_shared/arcade/campaign';
import { FLOOR, LEVELS, POINTS, RADII, TUNING, W, create, split, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { spec } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const step = 1 / 60;

function ready(s: State) {
  runSteps(update, s, 1.5, () => emptyInput(), Math.random, step);
}

describe('split pop', () => {
  it('every level starts with bubbles inside the play area', () => {
    for (let level = 0; level < LEVELS.length; level++) {
      for (const [size, x] of LEVELS[level].bubbles) {
        expect(x - RADII[size]).toBeGreaterThanOrEqual(0);
        expect(x + RADII[size]).toBeLessThanOrEqual(W);
      }
    }
  });

  it('a big bubble splits into two smaller ones; the smallest pops', () => {
    const s = create('normal', rng('a'));
    ready(s);
    const big = s.bubbles[0];
    split(s, big);
    expect(s.bubbles.length).toBe(2);
    expect(s.bubbles.every((b) => b.size === 2)).toBe(true);
    expect(s.bubbles[0].vx).toBeLessThan(0);
    expect(s.bubbles[1].vx).toBeGreaterThan(0);
    expect(s.score).toBe(POINTS[3]);
    s.bubbles = [{ x: 100, y: 100, vx: 50, vy: 0, size: 0 }];
    split(s, s.bubbles[0]);
    expect(s.bubbles.length).toBe(0);
  });

  it('the rope climbs, hits a bubble above the player and is used up', () => {
    const s = create('easy', rng('b'));
    ready(s);
    s.bubbles = [{ x: s.px, y: 80, vx: 0, vy: 0, size: 3 }];
    s.freeze = 10;
    update(s, step, inputWith([], ['action']));
    expect(s.ropes.length).toBe(1);
    runSteps(update, s, 0.6, () => emptyInput(), Math.random, step);
    expect(s.ropes.length).toBe(0);
    expect(s.bubbles.length).toBe(2);
  });

  it('bubbles bounce back to the same height every time', () => {
    const s = create('normal', rng('c'));
    ready(s);
    s.bubbles = [{ x: 60, y: 100, vx: 0, vy: 0, size: 2 }];
    s.px = W - 20;
    let highest = Infinity;
    for (let k = 0; k < 600; k++) {
      update(s, step, emptyInput());
      if (k > 200) highest = Math.min(highest, s.bubbles[0].y);
    }
    expect(highest).toBeGreaterThan(FLOOR - 190);
    expect(highest).toBeLessThan(FLOOR - 150);
  });

  it('a bubble touching the player costs a life and restarts the level', () => {
    const s = create('normal', rng('d'));
    ready(s);
    s.bubbles = [{ x: s.px, y: FLOOR - 20, vx: 0, vy: 0, size: 1 }];
    update(s, step, emptyInput());
    expect(s.lives).toBe(TUNING.normal.lives - 1);
    runSteps(update, s, 3.5, () => emptyInput(), Math.random, step);
    expect(s.bubbles.length).toBe(LEVELS[0].bubbles.length);
  });

  it('a shield takes one hit instead of a life', () => {
    const s = create('normal', rng('e'));
    ready(s);
    s.shield = true;
    s.bubbles = [{ x: s.px, y: FLOOR - 20, vx: 0, vy: 0, size: 1 }];
    update(s, step, emptyInput());
    expect(s.lives).toBe(TUNING.normal.lives);
    expect(s.shield).toBe(false);
    expect(s.invuln).toBeGreaterThan(0);
  });

  it('clears a level when the last bubble pops and moves on', () => {
    const s = create('normal', rng('f'));
    ready(s);
    s.bubbles = [{ x: 300, y: 100, vx: 0, vy: 0, size: 0 }];
    split(s, s.bubbles[0]);
    update(s, step, emptyInput());
    expect(s.cleared).toBe(1);
    runSteps(update, s, 2, () => emptyInput(), Math.random, step);
    expect(s.level).toBe(1);
  });

  it('the autopilot clears early levels', () => {
    const s = create('easy', rng('auto'));
    s.autoPlay = true;
    runSteps(update, s, 200, () => emptyInput(), Math.random, step);
    expect(s.cleared).toBeGreaterThanOrEqual(2);
  });

  it('renders cleanly and has a full definition', () => {
    const s = spec.create('normal', rng('r'));
    const ctx = fakeCtx();
    render(ctx, s);
    s.autoPlay = true;
    runSteps(update, s, 6, () => emptyInput(), Math.random, step);
    s.powers.push({ kind: 'freeze', x: 100, y: 200, vy: 0, life: 3 });
    s.shield = true;
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(4);
    expect(game.achievements?.length).toBe(5);
  });
});
