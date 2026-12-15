import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { H, LEVEL_COUNT, MAX_CHARGE, PS, create, jump, jumpVelocity, landing, solveTower, tower, update } from './engine';
import { towerBot } from './bot';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;

describe('charge climb', () => {
  it('every tower can be climbed and is taller than one screen', () => {
    for (let i = 0; i < LEVEL_COUNT; i++) {
      const t = tower(i);
      expect(t.height).toBeGreaterThanOrEqual(3 * H);
      expect(solveTower(t)).not.toBeNull();
    }
  }, 60000);

  it('a longer charge jumps higher, and the same jump lands in the same place', () => {
    expect(jumpVelocity(MAX_CHARGE, 0).vy).toBeLessThan(jumpVelocity(0.2, 0).vy);
    const t = tower(0);
    const start = { x: 100, y: t.height - 20 - PS, vx: 0, vy: 0, ground: true };
    const a = landing(start, t.plats, 0.4, 1);
    const b = landing(start, t.plats, 0.4, 1);
    expect(a).toEqual(b);
  });

  it('holding and letting go jumps toward the aimed side', () => {
    const s = create('normal', rng('j'));
    s.bannerT = 0;
    runSteps(update, s, 0.3, () => inputWith(['action', 'right']));
    expect(s.charging).toBe(true);
    update(s, 1 / 30, emptyInput());
    expect(s.p.ground).toBe(false);
    expect(s.p.vx).toBeGreaterThan(0);
    expect(s.jumps).toBe(1);
  });

  it('on easy a fall stops at the last checkpoint floor', () => {
    const s = create('easy', rng('f'));
    s.bannerT = 0;
    s.checkScreen = 1;
    s.checkpoint = { x: 100, y: s.tower.height - H - 200 };
    s.p.x = 100;
    s.p.y = s.tower.height - 60;
    s.p.ground = false;
    update(s, 1 / 30, emptyInput());
    expect(s.p.y).toBe(s.checkpoint.y);
  });

  it('a climber who knows the route tops every tower', () => {
    const s = create('hard', rng('b'));
    runSteps(update, s, 600, towerBot());
    expect(s.won).toBe(true);
    expect(s.cleared).toBe(LEVEL_COUNT);
    expect(jump(s, 0.3, 0)).toBe(false);
  }, 120000);

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('d'));
    const ctx = fakeCtx();
    render(ctx, s);
    s.bannerT = 0;
    runSteps(update, s, 0.4, () => inputWith(['action']));
    render(ctx, s);
    runSteps(update, s, 1);
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 2, 4]);
    expect(game.achievements?.length).toBe(4);
  });
});
