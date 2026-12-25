import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { runSteps } from '../_shared/arcade/campaign';
import { BLOCK, HEAD_R, HEAD_Y, LANE, LANES, W, blockX, bodyPoints, create, spawn, update } from './engine';
import { render } from './draw';
import { spec } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const step = 1 / 60;

describe('number snake', () => {
  it('every full wall has a block weaker than the snake', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(`w${d}`));
      for (let len = 2; len < 60; len += 3) {
        s.blocks = [];
        s.length = len;
        s.spawns = 0;
        spawn(s);
        expect(s.blocks.length).toBe(LANES);
        expect(Math.min(...s.blocks.map((b) => b.value))).toBeLessThan(len);
      }
    }
  });

  it('smashing a block costs one ball per point and then the road moves on', () => {
    const s = create('normal', rng('s'));
    s.length = 10;
    const block = { lane: 2, y: HEAD_Y - HEAD_R - BLOCK - 1, value: 4, max: 4 };
    s.blocks = [block];
    s.headX = 2 * LANE + LANE / 2;
    runSteps(update, s, 1, () => emptyInput(), Math.random, step);
    expect(s.blocks.includes(block)).toBe(false);
    expect(s.length).toBe(6);
    expect(s.score).toBe(4);
    expect(s.bigSmash).toBe(4);
  });

  it('a block bigger than the snake ends the run', () => {
    const s = create('normal', rng('d'));
    s.length = 3;
    s.blocks = [{ lane: 2, y: HEAD_Y - HEAD_R - BLOCK - 1, value: 9, max: 9 }];
    s.headX = 2 * LANE + LANE / 2;
    runSteps(update, s, 2, () => emptyInput(), Math.random, step);
    expect(s.over).toBe(true);
    expect(s.length).toBe(0);
    expect(s.score).toBe(3);
  });

  it('cannot slide sideways into a block beside it, but can slide out from under one', () => {
    const s = create('normal', rng('b'));
    s.headX = 1 * LANE + LANE / 2;
    // A block level with the head in the next lane.
    const beside = { lane: 2, y: HEAD_Y - BLOCK + 20, value: 5, max: 5 };
    s.blocks = [beside];
    for (let k = 0; k < 8; k++) update(s, step, inputWith(['right']));
    expect(s.headX + HEAD_R).toBeLessThanOrEqual(blockX(beside) + 0.01);
    // Under a block (pushing into it) the snake may still slide away.
    const t = create('normal', rng('b2'));
    t.length = 30;
    t.headX = 2 * LANE + LANE / 2;
    t.blocks = [{ lane: 2, y: HEAD_Y - HEAD_R - BLOCK, value: 20, max: 20 }];
    for (let k = 0; k < 20; k++) update(t, step, inputWith(['right']));
    expect(t.headX).toBeGreaterThan(3 * LANE);
  });

  it('never lets a block pass through the head, even on a slow frame', () => {
    const s = create('hard', rng('slow'));
    s.headX = LANE * 2; // right on the gap between two blocks
    s.blocks = [
      { lane: 1, y: HEAD_Y - HEAD_R - BLOCK - 30, value: 50, max: 50 },
      { lane: 2, y: HEAD_Y - HEAD_R - BLOCK - 30, value: 50, max: 50 },
    ];
    s.length = 200;
    update(s, 0.2, emptyInput());
    update(s, 0.2, emptyInput());
    for (const b of s.blocks) expect(b.y + BLOCK).toBeLessThanOrEqual(HEAD_Y - HEAD_R + 0.001);
  });

  it('collects balls to grow', () => {
    const s = create('easy', rng('p'));
    s.pickups = [{ x: s.headX, y: HEAD_Y - 20, value: 3 }];
    update(s, step, emptyInput());
    expect(s.length).toBe(7);
    expect(s.maxLength).toBe(7);
  });

  it('draws the body along the trail with one ball per length', () => {
    const s = create('easy', rng('t'));
    runSteps(update, s, 2, () => emptyInput(), Math.random, step);
    const body = bodyPoints(s);
    expect(body.length).toBe(Math.min(s.length, 40));
    expect(body[0].y).toBe(HEAD_Y);
    for (const p of body) expect(p.y).toBeGreaterThanOrEqual(HEAD_Y - 1);
  });

  it('the autopilot goes a long way', () => {
    for (const d of ['easy', 'normal'] as const) {
      const s = create(d, rng(`auto${d}`));
      s.autoPlay = true;
      runSteps(update, s, 90, () => emptyInput(), Math.random, step);
      expect(s.score, d).toBeGreaterThan(40);
      expect(s.headX).toBeGreaterThan(0);
      expect(s.headX).toBeLessThan(W);
    }
  });

  it('renders cleanly and has a full definition', () => {
    const s = spec.create('normal', rng('r'));
    const ctx = fakeCtx();
    s.autoPlay = true;
    runSteps(update, s, 8, () => emptyInput(), Math.random, step);
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(spec.result(s).score).toBe(s.score);
    expect(game.achievements?.length).toBe(5);
  });
});
