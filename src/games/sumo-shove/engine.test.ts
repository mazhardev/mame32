import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps, tapAt } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { ONE_BTN, R, RING, TWO_BTN, W, create, facing, pickMode, ringR, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const ready = (s: State) => {
  s.bannerT = 0;
  s.pauseT = 0;
};

describe('sumo shove', () => {
  it('picks a mode from the menu', () => {
    const a = create('normal', rng('m'));
    update(a, 1 / 30, tapAt(ONE_BTN.x + 10, ONE_BTN.y + 10));
    expect(a.mode).toBe('cpu');
    const b = create('normal', rng('m'));
    update(b, 1 / 30, tapAt(TWO_BTN.x + 10, TWO_BTN.y + 10));
    expect(b.mode).toBe('duo');
  });

  it('the button shoves the way you face', () => {
    const s = create('normal', rng('s'));
    pickMode(s, 'cpu');
    ready(s);
    s.p1.a = 0;
    s.p1.spin = 0;
    const x = s.p1.x;
    update(s, 1 / 30, inputWith([], ['action']));
    for (let k = 0; k < 5; k++) update(s, 1 / 30, emptyInput());
    expect(s.p1.x).toBeGreaterThan(x + 20);
  });

  it('two players each have their own side of the screen', () => {
    const s = create('easy', rng('d'));
    pickMode(s, 'duo');
    ready(s);
    s.p2.a = Math.PI;
    s.p2.spin = 0;
    const x = s.p2.x;
    update(s, 1 / 30, tapAt(W - 20, 500));
    for (let k = 0; k < 5; k++) update(s, 1 / 30, emptyInput());
    expect(s.p2.x).toBeLessThan(x - 20);
    expect(s.p1.cool).toBe(0);
  });

  it('pushing the rival out wins the round; the ring shrinks later', () => {
    const s = create('normal', rng('o'));
    pickMode(s, 'cpu');
    ready(s);
    s.p2.x = RING.x;
    s.p2.y = RING.y - RING.r - R;
    update(s, 1 / 30, emptyInput());
    expect(s.rounds).toEqual([1, 0]);
    s.roundT = 30;
    expect(ringR(s)).toBeLessThan(RING.r);
  });

  it('knows when a wrestler faces the other', () => {
    const s = create('normal', rng('f'));
    pickMode(s, 'cpu');
    s.p1.a = -Math.PI / 2;
    expect(facing(s.p1, s.p2, 0.2)).toBe(true);
    s.p1.a = Math.PI / 2;
    expect(facing(s.p1, s.p2, 0.2)).toBe(false);
  });

  it('the autopilot becomes grand champion', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(`${d}0`));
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
    pickMode(s, 'duo');
    render(ctx, s);
    pickMode(s, 'cpu');
    ready(s);
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 3, 6]);
    expect(game.achievements?.length).toBe(4);
    expect(game.multiplayer).toBe('local-multiplayer');
  });
});
