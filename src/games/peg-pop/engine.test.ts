import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { runSteps } from '../_shared/arcade/campaign';
import { LAYOUTS } from './layouts';
import { BALL_R, BUCKET_Y, H, LEVELS, PEG_R, TUNING, W, aimAt, buildPegs, create, multiplier, orangeLeft, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { spec } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const step = 1 / 60;

/** Fires once at `angle` and runs until the shot is over. */
function shoot(s: State, angle: number) {
  s.angle = angle;
  update(s, step, inputWith([], ['action']));
  for (let k = 0; k < 2000 && s.phase === 'fly'; k++) update(s, step, emptyInput());
}

describe('peg pop', () => {
  it('lays out every level inside the field with no overlapping pegs', () => {
    expect(LAYOUTS.length).toBe(LEVELS);
    for (let level = 0; level < LEVELS; level++) {
      for (const d of ['easy', 'normal', 'hard'] as const) {
        const pegs = buildPegs(level, d, rng(`l${level}${d}`));
        expect(pegs.length, `level ${level}`).toBeGreaterThanOrEqual(45);
        const orange = pegs.filter((p) => p.kind === 'orange').length;
        expect(orange).toBeGreaterThanOrEqual(Math.min(TUNING[d].orange, 20));
        expect(pegs.filter((p) => p.kind === 'green').length).toBe(TUNING[d].green);
        for (const p of pegs) {
          expect(p.x - PEG_R).toBeGreaterThan(0);
          expect(p.x + PEG_R).toBeLessThan(W);
          expect(p.y).toBeLessThan(BUCKET_Y - 40);
        }
        for (let i = 0; i < pegs.length; i++)
          for (let j = i + 1; j < pegs.length; j++)
            expect(Math.hypot(pegs[i].x - pegs[j].x, pegs[i].y - pegs[j].y)).toBeGreaterThanOrEqual(2 * PEG_R);
      }
    }
  });

  it('aims within the lower half circle and fires one ball at a time', () => {
    const s = create('normal', rng('aim'));
    expect(aimAt(W, 0)).toBeGreaterThan(0);
    expect(aimAt(0, 0)).toBeLessThan(Math.PI);
    expect(aimAt(W / 2, H)).toBeCloseTo(Math.PI / 2, 2);
    const before = s.balls;
    update(s, step, inputWith([], ['action']));
    expect(s.phase).toBe('fly');
    expect(s.balls).toBe(before - 1);
    update(s, step, inputWith([], ['action']));
    expect(s.balls).toBe(before - 1);
  });

  it('lights a peg it hits and clears it when the ball falls out', () => {
    const s = create('normal', rng('hit'));
    // Put one orange peg right under the cannon.
    s.pegs = [{ x: 200, y: 260, kind: 'orange', lit: false, gone: false, pop: 0 }, { x: 60, y: 400, kind: 'orange', lit: false, gone: false, pop: 0 }];
    s.orangeTotal = 20;
    s.bucketT = Math.PI; // keep the bucket away from the middle at first
    shoot(s, Math.PI / 2);
    expect(s.pegs[0].gone).toBe(true);
    expect(s.pegs[1].gone).toBe(false);
    expect(s.score).toBe(100);
    expect(s.phase).toBe('aim');
  });

  it('raises the multiplier as orange pegs are cleared', () => {
    expect(multiplier(0, 20)).toBe(1);
    expect(multiplier(8, 20)).toBe(2);
    expect(multiplier(12, 20)).toBe(3);
    expect(multiplier(16, 20)).toBe(5);
    expect(multiplier(18, 20)).toBe(10);
  });

  it('gives the ball back when it lands in the bucket', () => {
    const s = create('easy', rng('bucket'));
    s.pegs = [];
    s.phase = 'fly';
    s.ball = { x: s.bucketX, y: BUCKET_Y - BALL_R - 1, vx: 0, vy: 200 };
    const balls = s.balls;
    s.bucketT = Math.PI / 2;
    update(s, 0, emptyInput());
    s.ball = { x: s.bucketX, y: BUCKET_Y - BALL_R - 1, vx: 0, vy: 200 };
    update(s, step, emptyInput());
    expect(s.balls).toBe(balls + 1);
    expect(s.bucketCatches).toBe(1);
  });

  it('clears a level when the last orange peg goes, and ends when balls run out', () => {
    const s = create('normal', rng('lvl'));
    s.pegs = [{ x: 200, y: 260, kind: 'orange', lit: false, gone: false, pop: 0 }];
    s.orangeTotal = 1;
    s.bucketT = Math.PI;
    shoot(s, Math.PI / 2);
    expect(s.cleared).toBe(1);
    expect(s.phase).toBe('next');
    runSteps(update, s, 2, () => emptyInput(), Math.random, step);
    expect(s.level).toBe(1);
    expect(s.balls).toBe(TUNING.normal.balls);

    const t = create('hard', rng('out'));
    t.balls = 1;
    t.pegs = [{ x: 30, y: 300, kind: 'orange', lit: false, gone: false, pop: 0 }];
    t.orangeTotal = 1;
    t.bucketT = 0;
    shoot(t, Math.PI - 0.5);
    expect(orangeLeft(t)).toBeGreaterThanOrEqual(0);
    if (orangeLeft(t) > 0) expect(t.over).toBe(true);
  });

  it('never leaves a ball stuck forever', () => {
    const s = create('normal', rng('stuck'));
    // A tight cup of pegs the ball can rest in.
    s.pegs = [
      { x: 185, y: 300, kind: 'blue', lit: false, gone: false, pop: 0 },
      { x: 215, y: 300, kind: 'blue', lit: false, gone: false, pop: 0 },
      { x: 200, y: 316, kind: 'orange', lit: false, gone: false, pop: 0 },
      { x: 30, y: 500, kind: 'orange', lit: false, gone: false, pop: 0 },
    ];
    s.orangeTotal = 2;
    shoot(s, Math.PI / 2);
    expect(s.phase).not.toBe('fly');
  });

  it('the autopilot clears levels on every difficulty', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(`auto${d}`));
      s.autoPlay = true;
      runSteps(update, s, 400, () => emptyInput(), Math.random, step);
      expect(s.cleared, d).toBeGreaterThanOrEqual(2);
      expect(s.score, d).toBeGreaterThan(2000);
    }
  });

  it('renders cleanly and has a full definition', () => {
    const s = spec.create('normal', rng('r'));
    const ctx = fakeCtx();
    render(ctx, s);
    s.autoPlay = true;
    runSteps(update, s, 6, () => emptyInput(), Math.random, step);
    s.banner = 'Free ball!';
    s.bannerT = 1;
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(4);
    expect(spec.result(s).score).toBe(s.score);
    expect(game.achievements?.length).toBe(6);
    expect(game.id).toBe('peg-pop');
  });
});
