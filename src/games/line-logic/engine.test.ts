import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { LEVELS } from './levels';
import { CLEAR_BTN, GO_BTN, LEVEL_COUNT, create, drawStroke, drop, inkFor, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;

function solver(st: State) {
  if (st.bannerT <= 0 && st.phase === 'draw') {
    st.strokes = [];
    st.inkUsed = 0;
    for (const p of LEVELS[st.levelIndex].solution) drawStroke(st, p);
    drop(st);
  }
  return emptyInput();
}

describe('line logic', () => {
  it('every level has a working drawing within Hard ink', () => {
    for (let i = 0; i < LEVEL_COUNT; i++) {
      const s = create('hard', rng('l'), i);
      s.bannerT = 0;
      for (const p of LEVELS[i].solution) expect(drawStroke(s, p)).toBe(true);
      expect(s.inkUsed).toBeLessThanOrEqual(inkFor(i, 'hard'));
      drop(s);
      for (let t = 0; t < 300 && s.phase === 'roll'; t++) update(s, 1 / 30, emptyInput());
      expect(s.phase, LEVELS[i].name).toBe('done');
      expect(s.failed, LEVELS[i].name).toBe(false);
    }
  });

  it('drawing with the pointer makes a stroke and spends ink', () => {
    const s = create('normal', rng('d'));
    s.bannerT = 0;
    update(s, 1 / 30, inputWith([], [], { x: 60, y: 200, down: true, pressed: true, active: true }));
    for (let k = 1; k <= 10; k++) update(s, 1 / 30, inputWith([], [], { x: 60 + k * 15, y: 200 + k * 10, down: true, active: true }));
    update(s, 1 / 30, inputWith([], [], { x: 210, y: 300, down: false, released: true, active: true }));
    expect(s.strokes.length).toBe(1);
    expect(s.inkUsed).toBeGreaterThan(100);
    update(s, 1 / 30, inputWith([], [], { x: CLEAR_BTN.x + 4, y: CLEAR_BTN.y + 4, down: true, pressed: true, active: true }));
    expect(s.strokes.length).toBe(0);
    update(s, 1 / 30, inputWith([], [], { x: GO_BTN.x + 4, y: GO_BTN.y + 4, down: true, pressed: true, active: true }));
    expect(s.phase).toBe('roll');
  });

  it('ink runs out', () => {
    const s = create('hard', rng('i'));
    s.bannerT = 0;
    drawStroke(s, [[20, 60], [340, 60], [340, 500], [20, 500], [20, 100]]);
    expect(s.inkUsed).toBeLessThanOrEqual(s.inkMax);
  });

  it('a miss costs a try and Hard ends after three', () => {
    const s = create('hard', rng('m'));
    s.bannerT = 0;
    for (let k = 0; k < 3; k++) {
      drop(s);
      runSteps(update, s, 12, () => emptyInput());
      if (s.over) break;
    }
    expect(s.over).toBe(true);
    expect(s.cause).toMatch(/tries/);
  });

  it('easy allows endless tries', () => {
    const s = create('easy', rng('e'));
    s.bannerT = 0;
    for (let k = 0; k < 6; k++) {
      drop(s);
      runSteps(update, s, 4, () => emptyInput());
    }
    expect(s.over).toBe(false);
    expect(s.tries).toBe(6);
  });

  it('a solver clears all twelve levels', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(d));
      runSteps(update, s, 200, solver);
      expect(s.won, d).toBe(true);
      expect(s.firstTry).toBe(LEVEL_COUNT);
    }
  });

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('easy', rng('r'));
    const ctx = fakeCtx();
    render(ctx, s);
    s.bannerT = 0;
    s.tries = 1;
    drawStroke(s, LEVELS[0].solution[0]);
    render(ctx, s);
    s.phase = 'done';
    s.failed = true;
    s.message = 'Popped';
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 4, 8]);
    expect(game.achievements?.length).toBe(4);
  });
});
