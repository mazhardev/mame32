import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { runSteps } from '../_shared/arcade/campaign';
import { CELL, COLS, ROWS, TARGET, W, H, building, capture, cellAt, create, filledPercent, startWall, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { spec } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const step = 1 / 60;

function freeze(s: State, x: number, y: number) {
  s.balls = [{ x, y, vx: 0, vy: 0 }];
}

describe('wall trap', () => {
  it('starts each level with one more ball and one more life', () => {
    const s = create('normal', rng('a'));
    expect(s.balls.length).toBe(2);
    expect(s.lives).toBe(2);
    expect(filledPercent(s)).toBe(0);
  });

  it('builds a wall both ways and fills the side with no ball', () => {
    const s = create('easy', rng('b'));
    freeze(s, 300, 160);
    expect(startWall(s, 10, 10, true)).toBe(true);
    expect(building(s)).toBe(true);
    runSteps(update, s, 4, () => emptyInput(), Math.random, step);
    // Column 10 is solid and everything left of it is captured.
    for (let y = 0; y < ROWS; y++) {
      expect(s.cells[cellAt(10, y)]).toBe(1);
      expect(s.cells[cellAt(3, y)]).toBe(1);
      expect(s.cells[cellAt(30, y)]).toBe(0);
    }
    expect(s.score).toBeGreaterThan(0);
  });

  it('a ball touching a growing half breaks it and costs a life', () => {
    const s = create('normal', rng('c'));
    // A ball sitting right in the path of the lower half.
    s.balls = [{ x: 10 * CELL + 5, y: 25 * CELL + 5, vx: 0, vy: 0 }];
    startWall(s, 10, 5, true);
    runSteps(update, s, 3, () => emptyInput(), Math.random, step);
    expect(s.lives).toBe(1);
    expect(s.cells[cellAt(10, 28)]).toBe(0);
    // The upper half still finished.
    expect(s.cells[cellAt(10, 0)]).toBe(1);
  });

  it('cannot start a wall on a solid cell or on a ball', () => {
    const s = create('normal', rng('d'));
    freeze(s, 55, 55);
    expect(startWall(s, 5, 5, true)).toBe(false);
    s.cells[cellAt(20, 20)] = 1;
    expect(startWall(s, 20, 20, false)).toBe(false);
  });

  it('balls bounce off walls and stay in the open', () => {
    const s = create('hard', rng('e'));
    for (let x = 0; x < COLS; x++) s.cells[cellAt(x, 16)] = 1;
    s.balls = [{ x: 100, y: 100, vx: 0, vy: 160 }];
    runSteps(update, s, 3, () => emptyInput(), Math.random, step);
    expect(s.balls[0].y).toBeLessThan(16 * CELL);
    expect(s.balls[0].x).toBeGreaterThan(0);
    expect(s.balls[0].x).toBeLessThan(W);
  });

  it('a tap or swipe builds a wall where the pointer went down', () => {
    const s = create('easy', rng('f'));
    freeze(s, 350, 250);
    update(s, step, inputWith([], [], { x: 55, y: 105, down: true, pressed: true, active: true, type: 'touch' }));
    update(s, step, inputWith([], [], { x: 95, y: 108, down: false, released: true, active: true, type: 'touch' }));
    expect(building(s)).toBe(true);
    expect(s.vertical).toBe(false);
    expect(s.halves[0].cy).toBe(10);
  });

  it('clears a level at 75% and moves on', () => {
    const s = create('normal', rng('g'));
    freeze(s, 205, 315);
    for (let i = 0; i < s.cells.length * (TARGET - 0.02); i++) s.cells[i] = 1;
    capture(s);
    startWall(s, 35, 30, false);
    runSteps(update, s, 3.5, () => emptyInput(), Math.random, step);
    expect(s.cleared).toBe(1);
    runSteps(update, s, 3, () => emptyInput(), Math.random, step);
    expect(s.level).toBe(1);
    expect(s.balls.length).toBe(3);
    expect(filledPercent(s)).toBe(0);
  });

  it('the autopilot clears levels on every difficulty', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(`auto${d}`));
      s.autoPlay = true;
      runSteps(update, s, 40, () => emptyInput(), Math.random, 1 / 30);
      expect(s.cleared, d).toBeGreaterThanOrEqual(1);
    }
  });

  it('renders cleanly and has a full definition', () => {
    const s = spec.create('normal', rng('r'));
    const ctx = fakeCtx();
    render(ctx, s);
    startWall(s, 3, 3, true);
    runSteps(update, s, 0.3, () => emptyInput(), Math.random, step);
    s.banner = 'Level 1 cleared!';
    s.bannerT = 1;
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(4);
    expect(H).toBe(ROWS * CELL);
    expect(game.achievements?.length).toBe(5);
  });

  it('ignores clicks that do not map to a cell', () => {
    const s = create('normal', createRng('nan').next);
    expect(startWall(s, Number.NaN, 4, true)).toBe(false);
    expect(startWall(s, 2.5, 4, true)).toBe(false);
    const tap = emptyInput();
    tap.pointer = { ...tap.pointer, x: Number.NaN, y: Number.NaN, active: true, pressed: true };
    update(s, 1 / 60, tap);
    const up = emptyInput();
    up.pointer = { ...up.pointer, x: Number.NaN, y: Number.NaN, active: true, released: true };
    update(s, 1 / 60, up);
    expect(building(s)).toBe(false);
  });
});
