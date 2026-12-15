import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { buy, capacity, cast, create, lineLength, update, upgradeCost } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const ready = (s: State) => {
  s.bannerT = 0;
};

describe('deep hook', () => {
  it('casting drops the hook and steering moves it', () => {
    const s = create('normal', rng('c'));
    ready(s);
    update(s, 1 / 30, inputWith([], ['action']));
    expect(s.phase).toBe('down');
    s.fish = [];
    const x = s.hx;
    for (let k = 0; k < 10; k++) update(s, 1 / 30, inputWith(['right'], []));
    expect(s.hx).toBeGreaterThan(x + 50);
    expect(s.hd).toBeGreaterThan(40);
  });

  it('touching a fish on the way down turns the hook', () => {
    const s = create('normal', rng('t'));
    ready(s);
    cast(s);
    s.guards = 0;
    s.fish = [{ x: s.hx, d: 30, vx: 0, r: 10, kind: 0, value: 1, caught: false }];
    for (let k = 0; k < 20 && s.phase === 'down'; k++) update(s, 1 / 30, emptyInput());
    expect(s.phase).toBe('up');
    expect(s.hooked.length).toBe(1);
  });

  it('a guard brushes a fish aside instead', () => {
    const s = create('normal', rng('g'));
    ready(s);
    cast(s);
    expect(s.guards).toBe(1);
    s.fish = [{ x: s.hx, d: 30, vx: 0, r: 10, kind: 0, value: 1, caught: false }];
    for (let k = 0; k < 12; k++) update(s, 1 / 30, emptyInput());
    expect(s.phase).toBe('down');
    expect(s.guards).toBe(0);
  });

  it('reeling up catches fish and sells them at the surface', () => {
    const s = create('normal', rng('u'));
    ready(s);
    cast(s);
    s.phase = 'up';
    s.hd = 100;
    s.fish = [{ x: s.hx, d: 60, vx: 0, r: 10, kind: 2, value: 9, caught: false }];
    runSteps(update, s, 2, () => emptyInput());
    expect(s.phase).toBe('shop');
    expect(s.coins).toBe(9);
    expect(s.haul).toBe(9);
  });

  it('upgrades cost coins and make the gear better', () => {
    const s = create('normal', rng('b'));
    s.coins = 1000;
    const line = lineLength(s);
    const cap = capacity(s);
    const cost = upgradeCost(s, 'line');
    expect(buy(s, 'line')).toBe(true);
    expect(buy(s, 'hook')).toBe(true);
    expect(lineLength(s)).toBeGreaterThan(line);
    expect(capacity(s)).toBeGreaterThan(cap);
    expect(upgradeCost(s, 'line')).toBeGreaterThan(cost);
    s.coins = 0;
    expect(buy(s, 'guard')).toBe(false);
  });

  it('the autopilot clears every spot', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(`${d}0`));
      s.autoPlay = true;
      runSteps(update, s, 2500);
      expect(s.won, d).toBe(true);
    }
  });

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('r'));
    const ctx = fakeCtx();
    render(ctx, s);
    ready(s);
    cast(s);
    for (let k = 0; k < 60; k++) update(s, 1 / 30, emptyInput());
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 3, 6]);
    expect(game.achievements?.length).toBe(4);
  });
});
