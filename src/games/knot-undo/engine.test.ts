import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { HINT_BTN, LEVEL_COUNT, create, crossingPairs, makePuzzle, movePin, takeHint, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;

function solver(st: State) {
  if (st.bannerT > 0 || st.doneT > 0) return emptyInput();
  const k = st.pins.findIndex((p, i) => Math.hypot(p.x - st.puzzle.solution[i].x, p.y - st.puzzle.solution[i].y) > 0.5);
  if (k >= 0) movePin(st, k, st.puzzle.solution[k].x, st.puzzle.solution[k].y);
  return emptyInput();
}

describe('knot undo', () => {
  it('every knot starts tangled and its solution has no crossings', () => {
    for (let i = 0; i < LEVEL_COUNT; i++) {
      const p = makePuzzle(i);
      expect(crossingPairs(p.start, p.edges).length).toBeGreaterThanOrEqual(2);
      expect(crossingPairs(p.solution, p.edges)).toEqual([]);
      expect(p.edges.length).toBeGreaterThan(p.solution.length - 2);
    }
  });

  it('ropes that share a pin do not count as crossing', () => {
    const pins = [{ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }, { x: 10, y: 0 }];
    expect(crossingPairs(pins, [[0, 1], [2, 3]]).length).toBe(1);
    expect(crossingPairs(pins, [[0, 1], [1, 2]]).length).toBe(0);
  });

  it('dragging a pin moves it and counts a move', () => {
    const s = create('normal', rng('d'));
    s.bannerT = 0;
    const p = s.pins[0];
    update(s, 1 / 30, inputWith([], [], { x: p.x, y: p.y, down: true, pressed: true, active: true }));
    expect(s.drag).toBe(0);
    update(s, 1 / 30, inputWith([], [], { x: 180, y: 300, down: true, active: true }));
    update(s, 1 / 30, inputWith([], [], { x: 180, y: 300, down: false, released: true, active: true }));
    expect(s.pins[0].x).toBeCloseTo(180, 0);
    expect(s.moves).toBe(1);
  });

  it('hints put a pin home and run out', () => {
    const s = create('easy', rng('h'), 5);
    s.bannerT = 0;
    update(s, 1 / 30, inputWith([], [], { x: HINT_BTN.x + 5, y: HINT_BTN.y + 5, down: true, pressed: true, active: true }));
    expect(s.hintsLeft).toBe(2);
    const hard = create('hard', rng('h'));
    expect(takeHint(hard)).toBe(false);
  });

  it('hard runs out of time', () => {
    const s = create('hard', rng('t'));
    runSteps(update, s, 120);
    expect(s.over).toBe(true);
    expect(s.cause).toMatch(/Time/);
  });

  it('a solver untangles all twelve knots on every difficulty', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(d));
      runSteps(update, s, 200, solver);
      expect(s.won, d).toBe(true);
      expect(s.cleared).toBe(LEVEL_COUNT);
    }
  });

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('r'));
    const ctx = fakeCtx();
    render(ctx, s);
    s.bannerT = 0;
    s.drag = 1;
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 4, 8]);
    expect(game.achievements?.length).toBe(4);
  });
});
