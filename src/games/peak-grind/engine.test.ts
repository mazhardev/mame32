import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { BODY_R, MIN_ARM, clampArm, hitsAny, pushOut, step } from './physics';
import type { Climber } from './physics';
import { LEVEL_COUNT, atFlag, create, update } from './engine';
import { STAGES } from './levels';
import { climberBot } from './bot';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const floor = [{ x: 0, y: 200, w: 300, h: 40 }];

describe('peak grind', () => {
  it('the arm stays between its shortest and longest length', () => {
    expect(Math.hypot(clampArm(1, 0, 80).dx, clampArm(1, 0, 80).dy)).toBeCloseTo(MIN_ARM);
    expect(Math.hypot(clampArm(300, 400, 80).dx, clampArm(300, 400, 80).dy)).toBeCloseTo(80);
    expect(pushOut(150, 195, 10, floor).py).toBeLessThan(0);
    expect(hitsAny(150, 100, 10, floor)).toBe(false);
  });

  it('a body falls onto rock and rests there', () => {
    const c: Climber = { bx: 150, by: 100, vx: 0, vy: 0, hx: 150, hy: 60, dx: 0, dy: -40, gripped: false, onGround: false };
    for (let k = 0; k < 120; k++) step(c, floor, 0, -40, 80, 1 / 60);
    expect(c.by).toBeCloseTo(200 - BODY_R, 0);
    expect(c.onGround).toBe(true);
  });

  it('planting the pick and pushing lifts the climber', () => {
    const c: Climber = { bx: 150, by: 185, vx: 0, vy: 0, hx: 150, hy: 194, dx: 0, dy: 26, gripped: false, onGround: true };
    for (let k = 0; k < 30; k++) step(c, floor, 0, 80, 80, 1 / 60);
    expect(c.by).toBeLessThan(200 - BODY_R - 40);
  });

  it('every stage is wider than tall gaps allow and ends in a flag on a ledge', () => {
    for (const st of STAGES) {
      expect(st.flag.y).toBeLessThan(st.height);
      expect(st.rects.some((r) => r.y === st.flag.y)).toBe(true);
    }
  });

  it('the keyboard turns and stretches the arm', () => {
    const s = create('normal', rng('k'));
    s.bannerT = 0;
    const a0 = Math.atan2(s.wantY, s.wantX);
    runSteps(update, s, 0.3, () => inputWith(['right']));
    expect(Math.atan2(s.wantY, s.wantX)).not.toBeCloseTo(a0);
    runSteps(update, s, 0.3, () => inputWith(['up']));
    expect(Math.hypot(s.wantX, s.wantY)).toBeCloseTo(s.reach, 0);
  });

  it('a patient climber reaches every summit', () => {
    const s = create('normal', rng('c'));
    runSteps(update, s, 900, climberBot(), undefined, 1 / 60);
    expect(s.won).toBe(true);
    expect(s.cleared).toBe(LEVEL_COUNT);
    const hard = create('hard', rng('h'), 5);
    runSteps(update, hard, 300, climberBot('h'), undefined, 1 / 60);
    expect(hard.won).toBe(true);
  }, 240000);

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('d'));
    const ctx = fakeCtx();
    render(ctx, s);
    runSteps(update, s, 2, () => emptyInput());
    render(ctx, s);
    expect(atFlag(s)).toBe(false);
    s.flagT = 0.5;
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 2, 4]);
    expect(game.achievements?.length).toBe(4);
  });
});
