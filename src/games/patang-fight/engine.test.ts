import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { ANCHOR, crosses, create, targetFor, update, zoneHit } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const ready = (s: State) => {
  s.bannerT = 0;
};

function startPecha(s: State) {
  s.rivals = [{ x: 60, y: 200, vx: 0, vy: 0, color: '#f00', anchor: { x: 300, y: 540 }, cut: false, fall: 0, tx: 60, ty: 200, retarget: 99 }];
  s.me.x = 260;
  s.me.y = 200;
  update(s, 1 / 30, emptyInput());
  expect(s.pecha).not.toBeNull();
}

describe('patang fight', () => {
  it('finds crossing strings', () => {
    expect(crosses({ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }, { x: 10, y: 0 })).toBe(true);
    expect(crosses({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 5 }, { x: 10, y: 5 })).toBe(false);
    expect(targetFor(0)).toBe(2);
    expect(targetFor(9)).toBe(6);
  });

  it('flies the kite with the arrows', () => {
    const s = create('normal', rng('f'));
    ready(s);
    const x = s.me.x;
    for (let k = 0; k < 10; k++) update(s, 1 / 30, inputWith(['right'], []));
    expect(s.me.x).toBeGreaterThan(x + 30);
    expect(ANCHOR.x).toBeLessThan(s.me.x);
  });

  it('crossing strings starts a pecha and good saws cut the rival', () => {
    const s = create('normal', rng('p'));
    ready(s);
    startPecha(s);
    for (let k = 0; k < 400 && s.cuts === 0; k++) {
      const hit = zoneHit(s) === 2;
      update(s, 1 / 30, hit ? inputWith([], ['action']) : emptyInput());
    }
    expect(s.cuts).toBe(1);
    expect(s.perfects).toBeGreaterThan(0);
  });

  it('doing nothing in a pecha loses your kite', () => {
    const s = create('hard', rng('n'));
    ready(s);
    startPecha(s);
    runSteps(update, s, 20, () => emptyInput());
    expect(s.hearts).toBeLessThan(2);
  });

  it('a tap outside the zone helps the rival', () => {
    const s = create('normal', rng('m'));
    ready(s);
    startPecha(s);
    s.pecha!.marker = 0.02;
    s.pecha!.dir = 1;
    const before = s.pecha!.theirs;
    update(s, 1 / 30, inputWith([], ['action']));
    expect(s.pecha!.theirs).toBeGreaterThan(before + 0.1);
  });

  it('the autopilot clears every rooftop', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(`${d}1`));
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
    startPecha(s);
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 3, 6]);
    expect(game.achievements?.length).toBe(4);
  });
});
