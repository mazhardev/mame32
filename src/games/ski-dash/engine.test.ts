import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { runSteps } from '../_shared/arcade/campaign';
import { PX_PER_M, SKIER_Y, TUNING, W, create, metres, totalScore, update } from './engine';
import { render } from './draw';
import { spec } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const step = 1 / 60;

describe('ski dash', () => {
  it('goes faster pointing downhill than across the slope', () => {
    const a = create('normal', rng('a'));
    const b = create('normal', rng('a'));
    b.heading = 3;
    runSteps(update, a, 2, () => emptyInput(), Math.random, step);
    runSteps(update, b, 2, () => inputWith(['right']), Math.random, step);
    expect(a.traveled).toBeGreaterThan(b.traveled * 2);
    expect(b.x).toBeGreaterThan(W / 2);
  });

  it('turns one step at a time and never past hard left or right', () => {
    const s = create('easy', rng('t'));
    update(s, step, inputWith([], ['left']));
    expect(s.heading).toBe(-1);
    for (let k = 0; k < 120; k++) update(s, step, inputWith(['left']));
    expect(s.heading).toBe(-3);
    update(s, step, inputWith([], ['down']));
    expect(s.heading).toBe(0);
  });

  it('a tree knocks you down and costs a heart; a hop clears a stump', () => {
    const s = create('normal', rng('c'));
    s.things = [{ kind: 'tree', x: s.x, y: SKIER_Y + 4, r: 11 }];
    update(s, step, emptyInput());
    expect(s.hearts).toBe(2);
    expect(s.down).toBeGreaterThan(0);
    expect(s.crashes).toBe(1);

    const t = create('normal', rng('d'));
    t.things = [{ kind: 'stump', x: t.x, y: SKIER_Y + 30, r: 7 }];
    t.speed = 200;
    update(t, step, inputWith([], ['action']));
    runSteps(update, t, 0.4, () => emptyInput(), Math.random, step);
    expect(t.hearts).toBe(3);
  });

  it('ramps launch you over obstacles and score', () => {
    const s = create('normal', rng('r'));
    s.things = [
      { kind: 'ramp', x: s.x, y: SKIER_Y + 2, r: 14 },
      { kind: 'rock', x: s.x, y: SKIER_Y + 60, r: 9 },
    ];
    s.speed = 200;
    runSteps(update, s, 0.6, () => emptyInput(), Math.random, step);
    expect(s.jumps).toBe(1);
    expect(s.hearts).toBe(3);
    expect(s.score).toBe(100);
  });

  it('counts a gate only when you pass between its flags', () => {
    const s = create('normal', rng('g'));
    s.things = [
      { kind: 'flag', x: s.x - 30, y: SKIER_Y + 3, r: 5, gate: 1, left: true },
      { kind: 'flag', x: s.x + 30, y: SKIER_Y + 3, r: 5, gate: 1 },
      { kind: 'flag', x: s.x + 60, y: SKIER_Y + 40, r: 5, gate: 2, left: true },
      { kind: 'flag', x: s.x + 120, y: SKIER_Y + 40, r: 5, gate: 2 },
    ];
    s.speed = 250;
    runSteps(update, s, 0.5, () => emptyInput(), Math.random, step);
    expect(s.gates).toBe(1);
    expect(s.gatesMissed).toBe(1);
  });

  it('the snow beast wakes up and catches a slow skier', () => {
    const s = create('hard', rng('b'));
    s.traveled = TUNING.hard.monsterAt * PX_PER_M;
    s.heading = 3;
    runSteps(update, s, 30, () => inputWith(['right']), Math.random, step);
    expect(s.beastAwake).toBe(true);
    expect(s.caught).toBe(true);
    expect(s.over).toBe(true);
  });

  it('the autopilot skis a long way on easy', () => {
    const s = create('easy', rng('auto'));
    s.autoPlay = true;
    runSteps(update, s, 60, () => emptyInput(), Math.random, step);
    expect(metres(s)).toBeGreaterThan(900);
    expect(s.x).toBeGreaterThan(0);
    expect(s.x).toBeLessThan(W);
  });

  it('renders cleanly and has a full definition', () => {
    const s = spec.create('normal', rng('x'));
    const ctx = fakeCtx();
    s.autoPlay = true;
    runSteps(update, s, 10, () => emptyInput(), Math.random, step);
    render(ctx, s);
    s.beastAwake = true;
    s.beast = 100;
    s.down = 0.5;
    render(ctx, s);
    s.beast = 600;
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(4);
    expect(spec.result(s).score).toBe(totalScore(s));
    expect(game.achievements?.length).toBe(5);
  });
});
