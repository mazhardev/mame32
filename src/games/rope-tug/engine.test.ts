import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps, tapAt } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { LINE, ONE_BTN, TWO_BTN, W, create, pickMode, tap, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const ready = (s: State) => {
  s.bannerT = 0;
  s.pauseT = 0;
  s.cueT = 99;
  s.botT = 99;
};

describe('rope tug', () => {
  it('picks a mode from the menu', () => {
    const a = create('normal', rng('m'));
    update(a, 1 / 30, tapAt(ONE_BTN.x + 10, ONE_BTN.y + 10));
    expect(a.mode).toBe('cpu');
    const b = create('normal', rng('m'));
    update(b, 1 / 30, inputWith([], [], {}));
    b.mode = 'pick';
    update(b, 1 / 30, tapAt(TWO_BTN.x + 10, TWO_BTN.y + 10));
    expect(b.mode).toBe('duo');
  });

  it('a tap pulls the flag toward blue', () => {
    const s = create('normal', rng('t'));
    pickMode(s, 'cpu');
    ready(s);
    update(s, 1 / 30, inputWith([], ['action']));
    for (let k = 0; k < 10; k++) update(s, 1 / 30, emptyInput());
    expect(s.x).toBeLessThan(-1);
  });

  it('taps too close together do not count, a heave counts big', () => {
    const s = create('normal', rng('h'));
    pickMode(s, 'cpu');
    ready(s);
    s.t = 5;
    tap(s, s.blue, -1);
    tap(s, s.blue, -1);
    expect(s.blue.taps).toBe(1);
    const small = -s.v;
    s.t = 6;
    s.v = 0;
    s.cueOpen = 0.3;
    tap(s, s.blue, -1);
    expect(-s.v).toBeGreaterThan(small * 4);
    expect(s.heaves).toBe(1);
  });

  it('red pulls on the right side in two player mode and the line wins', () => {
    const s = create('easy', rng('d'));
    pickMode(s, 'duo');
    ready(s);
    update(s, 1 / 30, tapAt(W - 20, 250));
    expect(s.red.taps).toBe(1);
    expect(s.blue.taps).toBe(0);
    s.x = LINE + 1;
    s.v = 0;
    update(s, 1 / 30, emptyInput());
    expect(s.rounds).toEqual([0, 1]);
  });

  it('two round wins take the match and move on', () => {
    const s = create('normal', rng('w'));
    pickMode(s, 'cpu');
    for (let k = 0; k < 2; k++) {
      ready(s);
      s.x = -LINE - 1;
      update(s, 1 / 30, emptyInput());
    }
    expect(s.levelIndex).toBe(1);
    expect(s.score).toBeGreaterThan(200);
  });

  it('the autopilot becomes champion', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(`${d}0`));
      s.autoPlay = true;
      runSteps(update, s, 1200);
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
    s.cueOpen = 0.2;
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 3, 6]);
    expect(game.achievements?.length).toBe(4);
    expect(game.multiplayer).toBe('local-multiplayer');
  });
});
