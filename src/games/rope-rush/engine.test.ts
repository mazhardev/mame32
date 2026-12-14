import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { CONFIG, MIN_ROPE, START_X, WATER, attach, create, gapAt, metres, pickHook, release, update } from './engine';
import type { State } from './engine';
import { botPlay } from './bot';
import { render } from './draw';
import { spec } from './spec';

const rng = (seed: string) => createRng(seed).next;
const dt = 1 / 60;

function step(s: State, seconds: number, hold: boolean) {
  const input = hold ? inputWith(['action']) : emptyInput();
  for (let t = 0; t < seconds && !s.over; t += dt) {
    s.time += dt;
    update(s, dt, input);
  }
}

describe('rope rush', () => {
  it('waits on the ledge until the first grab', () => {
    const s = create('normal', rng('wait'));
    step(s, 1, false);
    expect(s.started).toBe(false);
    expect(s.x).toBe(START_X);
    step(s, 0.1, true);
    expect(s.started).toBe(true);
    expect(s.rope).toBe(0);
  });

  it('the rope never stretches and reels in toward its target', () => {
    const s = create('normal', rng('rope'));
    step(s, 0.05, true);
    const start = s.ropeLen;
    step(s, 0.6, true);
    expect(s.ropeLen).toBeLessThan(start);
    expect(s.ropeLen).toBeGreaterThanOrEqual(MIN_ROPE);
    const h = s.hooks[s.rope];
    expect(Math.hypot(s.x - h.x, s.y - h.y)).toBeLessThanOrEqual(s.ropeLen + 0.5);
  });

  it('letting go keeps your speed', () => {
    const s = create('normal', rng('fly'));
    step(s, 0.6, true);
    const vx = s.vx;
    release(s);
    expect(s.rope).toBe(-1);
    expect(s.vx).toBeGreaterThanOrEqual(vx);
  });

  it('only grabs hooks above and within reach', () => {
    const s = create('normal', rng('reach'));
    s.started = true;
    s.x = 300;
    s.y = 300;
    s.hooks = [{ x: 300 + CONFIG.normal.reach + 40, baseY: 80, y: 80, phase: 0 }];
    expect(pickHook(s)).toBe(-1);
    expect(attach(s)).toBe(false);
    s.hooks.push({ x: 380, baseY: 120, y: 120, phase: 0 });
    expect(pickHook(s)).toBe(1);
  });

  it('falling into the river ends the run', () => {
    const s = create('easy', rng('fall'));
    step(s, 0.1, true);
    step(s, 4, false);
    expect(s.over).toBe(true);
    expect(s.y).toBeGreaterThan(WATER - 20);
  });

  it('gaps start short and widen with distance', () => {
    const cfg = CONFIG.normal;
    const low = () => 0;
    expect(gapAt(cfg, 0, low)).toBeLessThan(gapAt(cfg, 5000, low));
    expect(gapAt(cfg, 100000, () => 0.999)).toBeLessThanOrEqual(cfg.gapMax + 40);
  });

  it('keeps making hooks ahead and stars to collect', () => {
    const s = create('easy', rng('long'));
    botPlay(s, 60);
    expect(metres(s)).toBeGreaterThan(300);
    expect(s.starCount).toBeGreaterThan(0);
    expect(s.hooks[s.hooks.length - 1].x).toBeGreaterThan(s.camX + 480);
    expect(s.hooks.length).toBeLessThan(40);
  });

  it('a steady swinger goes a long way on easy and normal', () => {
    for (const d of ['easy', 'normal'] as const) {
      const s = create(d, rng(`steady${d}`));
      botPlay(s, 30);
      expect(metres(s), d).toBeGreaterThan(200);
    }
  });

  it('scores distance and stars and renders cleanly', () => {
    const s = create('hard', rng('draw'));
    botPlay(s, 5);
    expect(s.score).toBe(Math.floor((s.far - START_X) / 10) + s.starCount * 25);
    const ctx = fakeCtx();
    render(ctx, s);
    render(ctx, create('normal', rng('fresh')));
    expect(ctx.calls).toBeGreaterThan(50);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s)).toHaveLength(3);
    expect(spec.result(s).score).toBe(s.score);
  });
});
