import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { LEVEL_COUNT, RUN, create, update } from './engine';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;

describe('freeze run', () => {
  it('holding runs and letting go stops quickly', () => {
    const s = create('normal', rng('r'));
    s.bannerT = 0;
    s.owlT = 99;
    for (let k = 0; k < 15; k++) update(s, 1 / 30, inputWith(['action'], []));
    expect(s.v).toBe(RUN);
    for (let k = 0; k < 8; k++) update(s, 1 / 30, emptyInput());
    expect(s.v).toBe(0);
  });

  it('running while the owl looks gets you caught', () => {
    const s = create('normal', rng('c'));
    s.bannerT = 0;
    s.owl = 'look';
    s.owlT = 5;
    s.lookT = 0;
    const hearts = s.hearts;
    for (let k = 0; k < 10; k++) update(s, 1 / 30, inputWith(['action'], []));
    expect(s.hearts).toBe(hearts - 1);
  });

  it('tiptoeing while the owl looks is safe', () => {
    const s = create('hard', rng('t'));
    s.bannerT = 0;
    s.owl = 'look';
    s.owlT = 5;
    s.lookT = 0;
    for (let k = 0; k < 30; k++) update(s, 1 / 30, inputWith(['action2'], []));
    expect(s.hearts).toBe(1);
    expect(s.progress).toBeGreaterThan(10);
  });

  it('the owl cycles through away, warning and looking', () => {
    const s = create('easy', rng('o'));
    s.bannerT = 0;
    const seen = new Set<string>();
    for (let k = 0; k < 600; k++) {
      update(s, 1 / 30, emptyInput());
      seen.add(s.owl);
    }
    expect(seen.has('away') && seen.has('warn') && seen.has('look')).toBe(true);
  });

  it('standing still runs the clock out', () => {
    const s = create('hard', rng('s'));
    runSteps(update, s, 60, () => emptyInput());
    expect(s.over).toBe(true);
    expect(s.cause).toMatch(/night/);
  });

  it('the autopilot clears all ten fields on every difficulty without a scratch', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(d));
      s.autoPlay = true;
      runSteps(update, s, 900, () => emptyInput());
      expect(s.won, d).toBe(true);
      expect(s.cleared).toBe(LEVEL_COUNT);
    }
  });

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('easy', rng('d'));
    const ctx = fakeCtx();
    for (const owl of ['away', 'warn', 'peek', 'look'] as const) {
      s.owl = owl;
      render(ctx, s);
    }
    s.mice[0].caught = true;
    s.caughtT = 1;
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 3, 6]);
    expect(game.achievements?.length).toBe(4);
  });
});
