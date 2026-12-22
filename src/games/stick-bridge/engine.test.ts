import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { ANCHOR, H, W, create, landing, nextPillar, stickBase, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { spec } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const step = 1 / 60;

function layStick(s: State, len: number) {
  update(s, step, inputWith(['action'], ['action']));
  s.stickLen = len;
  update(s, step, emptyInput());
  for (let k = 0; k < 40 && s.phase === 'turn'; k++) update(s, step, emptyInput());
}

describe('stick bridge', () => {
  it('grows the stick only while held', () => {
    const s = create('normal', rng('g'));
    update(s, step, inputWith(['action'], ['action']));
    expect(s.phase).toBe('grow');
    for (let k = 0; k < 30; k++) update(s, step, inputWith(['action']));
    expect(s.stickLen).toBeGreaterThan(100);
    const len = s.stickLen;
    update(s, step, emptyInput());
    expect(s.phase).toBe('turn');
    expect(s.stickLen).toBe(len);
  });

  it('crosses when the tip lands on the next pillar, with a bonus on the mark', () => {
    const s = create('normal', rng('c'));
    const next = s.pillars[1];
    layStick(s, next.x + next.w / 2 - stickBase(s));
    expect(s.phase).toBe('walk');
    expect(s.safe).toBe(true);
    expect(s.score).toBe(2);
    expect(s.streak).toBe(1);
  });

  it('falls when the stick is too short or too long', () => {
    for (const extra of [-8, 1]) {
      const s = create('normal', rng(`f${extra}`));
      const next = s.pillars[1];
      const len = extra < 0 ? next.x - stickBase(s) + extra : next.x + next.w - stickBase(s) + extra;
      layStick(s, len);
      expect(landing(s).hit).toBe(false);
      runSteps(update, s, 5);
      expect(s.over).toBe(true);
      expect(s.score).toBe(0);
    }
  });

  it('keeps every new pillar on screen after the camera moves', () => {
    const random = rng('p');
    for (const d of ['easy', 'normal', 'hard'] as const) {
      let prev = { x: ANCHOR - 60, w: 60 };
      for (let k = 0; k < 200; k++) {
        const p = nextPillar(prev, k, d, random);
        expect(p.w).toBeGreaterThanOrEqual(12);
        expect(p.x - prev.x - prev.w).toBeGreaterThanOrEqual(30);
        expect(p.x + p.w - (prev.x + prev.w) + ANCHOR).toBeLessThanOrEqual(W);
        prev = p;
      }
    }
  });

  it('the autopilot walks a long way and a sloppy one falls', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(`a${d}`));
      s.autoPlay = true;
      runSteps(update, s, 120, () => emptyInput(), Math.random, step);
      expect(s.over, d).toBe(false);
      expect(s.crossed, d).toBeGreaterThan(30);
    }
    const sloppy = create('hard', rng('sloppy'));
    sloppy.autoPlay = true;
    sloppy.autoError = 200;
    runSteps(update, sloppy, 30, () => emptyInput(), Math.random, step);
    expect(sloppy.over).toBe(true);
  });

  it('renders cleanly and has a full definition', () => {
    const s = spec.create('normal', rng('r'));
    const ctx = fakeCtx();
    render(ctx, s);
    s.autoPlay = true;
    runSteps(update, s, 40, () => emptyInput(), Math.random, step);
    s.bannerT = 0.5;
    s.banner = 'Perfect!';
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(spec.result(s).score).toBe(s.score);
    expect(H).toBeGreaterThan(W);
    expect(game.achievements?.length).toBe(5);
  });
});
