import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { COURT_R, GROUND, NET_X, aim, clearsNet, create, landing, racket, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const ready = (s: State) => {
  s.bannerT = 0;
};

describe('shuttle smash', () => {
  it('aims shots where they should land', () => {
    const vx = aim(120, 190, 400, -460);
    const at = landing({ x: 120, y: 190, vx, vy: -460 });
    expect(Math.abs((at ?? 0) - 400)).toBeLessThan(4);
    expect(clearsNet({ x: 120, y: 190, vx, vy: -460 })).toBe(true);
    expect(clearsNet({ x: 200, y: 230, vx: 300, vy: 0 })).toBe(false);
  });

  it('serving puts the shuttle in play', () => {
    const s = create('normal', rng('s'));
    ready(s);
    update(s, 1 / 30, inputWith([], ['action']));
    expect(s.cock.live).toBe(true);
    expect(s.lastHit).toBe(0);
    expect(s.cock.vx).toBeGreaterThan(0);
  });

  it('a press as the shuttle arrives returns it', () => {
    const s = create('normal', rng('r'));
    ready(s);
    const r = racket(s.me);
    s.cock = { x: r.x + 4, y: r.y, vx: -100, vy: 50, live: true };
    s.lastHit = 1;
    update(s, 1 / 30, inputWith([], ['action']));
    expect(s.lastHit).toBe(0);
    expect(s.cock.vx).toBeGreaterThan(0);
  });

  it('a shuttle landing on the rival side is your point', () => {
    const s = create('normal', rng('p'));
    ready(s);
    s.cock = { x: COURT_R - 60, y: GROUND - 1, vx: 0, vy: 200, live: true };
    s.lastHit = 0;
    s.bot.x = NET_X + 30;
    update(s, 1 / 30, emptyInput());
    expect(s.points).toEqual([1, 0]);
  });

  it('a shuttle into the net loses the point', () => {
    const s = create('normal', rng('n'));
    ready(s);
    s.cock = { x: NET_X - 3, y: GROUND - 30, vx: 300, vy: 0, live: true };
    s.lastHit = 0;
    update(s, 1 / 30, emptyInput());
    expect(s.points).toEqual([0, 1]);
  });

  it('the autopilot wins matches on every difficulty', () => {
    for (const [d, start] of [['easy', 0], ['normal', 6], ['hard', 8]] as const) {
      const s = create(d, rng(`${d}1`), start);
      s.autoPlay = true;
      runSteps(update, s, 1200);
      expect(s.won, d).toBe(true);
    }
  });

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('d'));
    const ctx = fakeCtx();
    render(ctx, s);
    ready(s);
    s.autoPlay = true;
    runSteps(update, s, 4);
    s.me.swingT = 0.1;
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 3, 6]);
    expect(game.achievements?.length).toBe(4);
  });
});
