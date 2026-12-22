import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { MERGE_TIME, START_MASS, THORN_R, W, H, create, radius, rankOf, split, totalMass, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { spec } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const dt = 1 / 30;
/** A quiet dish: just you and one rival far away. */
function quiet(seed = 'q'): State {
  const s = create('normal', rng(seed));
  s.cells = s.cells.filter((c) => c.owner <= 1);
  s.owners = s.owners.slice(0, 2);
  s.cells[1].x = 100;
  s.cells[1].y = 100;
  s.thorns = [];
  return s;
}

describe('blob feast', () => {
  it('moves toward the pointer and eats dots', () => {
    const s = quiet();
    const me = s.cells[0];
    s.pellets = [{ x: me.x + 40, y: me.y, hue: 0, mass: 1 }];
    const x = me.x;
    const input = emptyInput();
    Object.assign(input.pointer, { x: W / 2 + 100, y: H / 2, active: true, type: 'mouse' });
    update(s, dt, input);
    expect(s.cells[0].x).toBeGreaterThan(x);
    for (let k = 0; k < 20; k++) update(s, dt, input);
    expect(totalMass(s, 0)).toBeGreaterThan(START_MASS);
  });

  it('a bigger blob swallows a smaller one, but not one nearly its size', () => {
    const s = quiet('e');
    const [me, rival] = s.cells;
    me.mass = 60;
    rival.mass = 40;
    rival.x = me.x + 5;
    rival.y = me.y;
    s.owners[1].throttle = 0;
    update(s, dt, emptyInput());
    expect(totalMass(s, 1)).toBe(0);
    expect(s.eaten).toBe(1);
    const t = quiet('n');
    t.cells[0].mass = 50;
    t.cells[1].mass = 45;
    t.cells[1].x = t.cells[0].x + 5;
    t.cells[1].y = t.cells[0].y;
    t.owners[1].throttle = 0;
    update(t, dt, emptyInput());
    expect(totalMass(t, 1)).toBeGreaterThan(0);
  });

  it('splits in two and merges back after the timer', () => {
    const s = quiet('s');
    s.cells[0].mass = 80;
    expect(split(s, 0)).toBe(true);
    expect(s.cells.filter((c) => c.owner === 0)).toHaveLength(2);
    expect(totalMass(s, 0)).toBeCloseTo(80, 5);
    const small = quiet('s2');
    expect(split(small, 0)).toBe(false);
    runSteps(update, s, MERGE_TIME + 6, () => emptyInput(), rng('m'), dt);
    expect(s.cells.filter((c) => c.owner === 0)).toHaveLength(1);
  });

  it('thorn bushes burst big blobs only', () => {
    const s = quiet('t');
    s.cells[0].mass = 200;
    s.thorns = [{ x: s.cells[0].x, y: s.cells[0].y }];
    update(s, dt, emptyInput());
    expect(totalMass(s, 0)).toBeLessThan(150);
    const small = quiet('t2');
    small.thorns = [{ x: small.cells[0].x, y: small.cells[0].y }];
    update(small, dt, emptyInput());
    expect(totalMass(small, 0)).toBeGreaterThanOrEqual(START_MASS);
    expect(THORN_R).toBeGreaterThan(radius(START_MASS));
  });

  it('the round ends when the time is up, and you win only from first place', () => {
    const s = create('easy', rng('end'), 1);
    s.cells.find((c) => c.owner === 0)!.mass = 5000;
    runSteps(update, s, 2, () => emptyInput(), rng('x'), dt);
    expect(s.over).toBe(true);
    expect(s.won).toBe(true);
    expect(rankOf(s)).toBe(1);
  });

  it('a hungry autopilot grows in a busy dish', () => {
    for (const d of ['easy', 'normal'] as const) {
      const s = create(d, rng(`auto-${d}`), 60);
      s.autoPlay = true;
      runSteps(update, s, 60, () => inputWith(), rng(`r-${d}`), dt);
      expect(s.peak, d).toBeGreaterThan(60);
    }
  });

  it('renders cleanly and has a full definition', () => {
    const s = spec.create('hard', rng('r'));
    const ctx = fakeCtx();
    render(ctx, s);
    s.cells[0].mass = 900;
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s)).toHaveLength(3);
    expect(game.achievements?.length).toBe(5);
  });
});
