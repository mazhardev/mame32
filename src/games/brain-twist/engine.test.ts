import { describe, expect, it } from 'vitest';
import { emptyInput } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { HINT_BTN, LEVEL_COUNT, LIMITS, bounds, create, dropAt, hit, tap, update, takeHint } from './engine';
import type { State } from './engine';
import { PUZZLES } from './puzzles';
import { render } from './draw';
import { makeSpec } from './spec';

type Step = ['tap', string] | ['drop', string, number, number];

/** A way through every puzzle, in order. */
const SOLUTIONS: Step[][] = [
  [['tap', 'a:-4']],
  [['tap', 'a:4']],
  [['drop', 'rock', 300, 480], ['drop', 'key', 320, 260]],
  [['drop', 'plug', 210, 255]],
  [['tap', 'a:1']],
  [['tap', 'a:blue']],
  [['tap', 'a:same']],
  [['drop', 'fish', 95, 330]],
  [['tap', 'a:12']],
  [['drop', 'sun', 210, 560]],
  [['tap', 'a:incorrectly']],
  [['drop', 'water', 210, 380]],
  [['tap', 'a:piano']],
  [['drop', 'weed', 380, 520], ['tap', 'a:6']],
  [['tap', 'a:same']],
  [['drop', 'onion', 380, 560]],
  [['drop', 'question', 210, 300], ['tap', 'tick']],
  [['tap', 'a:9.5']],
  [['drop', 'door', 100, 520], ['drop', 'elephant', 300, 330]],
  [['tap', 'w:win']],
];

const dt = 1 / 60;

function wait(s: State, seconds: number) {
  const input = emptyInput();
  for (let t = 0; t < seconds && !s.over; t += dt) update(s, dt, input);
}

function play(s: State, steps: Step[]) {
  for (const st of steps) {
    if (st[0] === 'tap') tap(s, st[1]);
    else dropAt(s, st[1], st[2], st[3]);
  }
}

function pointer(s: State, x: number, y: number, toX = x, toY = y) {
  const i = emptyInput();
  Object.assign(i.pointer, { x, y, down: true, pressed: true, active: true });
  update(s, dt, i);
  Object.assign(i.pointer, { x: toX, y: toY, pressed: false });
  update(s, dt, i);
  Object.assign(i.pointer, { down: false, released: true });
  update(s, dt, i);
}

describe('brain twist', () => {
  it('has a solution for every puzzle and each one solves it', () => {
    expect(SOLUTIONS).toHaveLength(LEVEL_COUNT);
    PUZZLES.forEach((_p, i) => {
      const s = create('hard', Math.random, i);
      play(s, SOLUTIONS[i]);
      expect(s.phase, `puzzle ${i + 1}`).toBe('solved');
      expect(s.mistakes, `puzzle ${i + 1}`).toBe(0);
    });
  });

  it('solving all twenty in a row wins the run', () => {
    const s = create('normal', Math.random, 0);
    for (let i = 0; i < LEVEL_COUNT; i++) {
      expect(s.levelIndex).toBe(i);
      play(s, SOLUTIONS[i]);
      wait(s, 1.5);
    }
    expect(s.won).toBe(true);
    expect(s.solved).toBe(LEVEL_COUNT);
    expect(s.score).toBe(LEVEL_COUNT * 120);
  });

  it('the obvious answers are wrong and count as mistakes', () => {
    const s = create('normal', Math.random, 5);
    tap(s, 'a:red');
    expect(s.mistakes).toBe(1);
    expect(s.phase).toBe('play');
    const t = create('normal', Math.random, 18);
    dropAt(t, 'elephant', 300, 330);
    expect(t.mistakes).toBe(1);
  });

  it('runs out on hard after six mistakes', () => {
    const s = create('hard', Math.random, 0);
    for (let i = 0; i < LIMITS.hard.mistakes; i++) tap(s, 'a:8');
    wait(s, 1.5);
    expect(s.over).toBe(true);
    expect(s.won).toBe(false);
  });

  it('things on top hide what is underneath', () => {
    const s = create('normal', Math.random, 2);
    expect(hit(s, 110, 400)?.id).toBe('rock');
    const q = create('normal', Math.random, 16);
    expect(hit(q, 210, 70)?.id).toBe('question');
  });

  it('taps and drags work with the pointer, words included', () => {
    const s = create('normal', Math.random, 7);
    pointer(s, 330, 330, 95, 330);
    expect(s.phase).toBe('solved');
    const w = create('normal', Math.random, 19);
    const win = w.words.find((o) => o.id === 'w:win')!;
    const go = w.scene.objs[0];
    const start = [go.x, go.y];
    pointer(w, go.x, go.y);
    expect([go.x, go.y]).not.toEqual(start);
    expect(w.phase).toBe('play');
    pointer(w, win.x, win.y);
    expect(w.phase).toBe('solved');
  });

  it('hints are limited by difficulty', () => {
    const s = create('hard', Math.random, 0);
    expect(takeHint(s)).toBe(true);
    expect(takeHint(s)).toBe(false);
    wait(s, 0.1);
    play(s, SOLUTIONS[0]);
    wait(s, 1.5);
    pointer(s, HINT_BTN.x, HINT_BTN.y);
    expect(s.hintsLeft).toBe(0);
    expect(takeHint(s)).toBe(false);
    expect(create('easy', Math.random).hintsLeft).toBe(Infinity);
  });

  it('every object and word fits on screen', () => {
    PUZZLES.forEach((_p, i) => {
      const s = create('normal', Math.random, i);
      for (const o of [...s.words, ...s.scene.objs]) {
        const b = bounds(o);
        expect(b.x, `${i} ${o.id}`).toBeGreaterThanOrEqual(-2);
        expect(b.x + b.w, `${i} ${o.id}`).toBeLessThanOrEqual(422);
        expect(b.y + b.h, `${i} ${o.id}`).toBeLessThanOrEqual(600);
      }
    });
  });

  it('renders every puzzle cleanly', () => {
    const spec = makeSpec(() => 0);
    const ctx = fakeCtx();
    for (let i = 0; i < LEVEL_COUNT; i++) {
      const s = create('normal', Math.random, i);
      takeHint(s);
      render(ctx, s);
    }
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(spec.create('easy', Math.random))).toHaveLength(3);
  });
});
