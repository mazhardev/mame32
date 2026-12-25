import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { runSteps } from '../_shared/arcade/campaign';
import { CELL, COLS, ROWS, TUNING, W, ZONE, at, create, stepSegment, update } from './engine';
import type { Segment, State } from './engine';
import { render } from './draw';
import { spec } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const step = 1 / 60;

const seg = (col: number, row: number, dir = 1): Segment => ({ col, row, pcol: col, prow: row, dir, vdir: 1, head: true });

function clear(s: State) {
  s.mush.fill(0);
  s.spiderT = 999;
}

describe('beetle barrage', () => {
  it('starts with a chain along the top and a scattered garden', () => {
    const s = create('normal', rng('a'));
    expect(s.segments.length).toBe(TUNING.normal.length);
    expect(s.segments.every((g) => g.row === 0)).toBe(true);
    expect(s.segments.filter((g) => g.head).length).toBe(1);
    let n = 0;
    for (let r = ROWS - 3; r < ROWS; r++) for (let c = 0; c < COLS; c++) n += s.mush[at(c, r)] ? 1 : 0;
    expect(s.mush.reduce((a, b) => a + (b ? 1 : 0), 0)).toBeGreaterThan(20);
    expect(n).toBe(0);
  });

  it('a segment drops a row and turns at walls and mushrooms', () => {
    const s = create('easy', rng('b'));
    clear(s);
    const g = seg(COLS - 1, 3);
    stepSegment(s, g);
    expect(g.row).toBe(4);
    expect(g.dir).toBe(-1);
    s.mush[at(5, 6)] = 3;
    const h = seg(4, 6);
    stepSegment(s, h);
    expect(h.row).toBe(7);
    expect(h.dir).toBe(-1);
  });

  it('bounces up and down inside the player zone once it reaches the bottom', () => {
    const s = create('easy', rng('c'));
    clear(s);
    const g = seg(COLS - 1, ROWS - 1);
    stepSegment(s, g);
    expect(g.row).toBe(ROWS - 2);
    for (let k = 0; k < 400; k++) stepSegment(s, g);
    expect(g.row).toBeGreaterThanOrEqual(ZONE);
  });

  it('a shot segment becomes a mushroom and splits the chain', () => {
    const s = create('normal', rng('d'));
    clear(s);
    s.segments = [seg(10, 5), { ...seg(9, 5), head: false }, { ...seg(8, 5), head: false }];
    s.stepT = 0;
    s.px = 9 * CELL + CELL / 2;
    s.bullet = { x: s.px, y: 6 * CELL + 2 };
    update(s, 0.005, emptyInput());
    expect(s.segments.length).toBe(2);
    expect(s.mush[at(9, 5)]).toBe(3);
    expect(s.segments[1].head).toBe(true);
    expect(s.score).toBe(10);
  });

  it('mushrooms take three shots', () => {
    const s = create('normal', rng('e'));
    clear(s);
    s.segments = [seg(0, 0)];
    s.mush[at(10, 10)] = 3;
    for (let k = 0; k < 3; k++) {
      s.bullet = { x: 10 * CELL + CELL / 2, y: 11 * CELL + 2 };
      update(s, 0.01, emptyInput());
    }
    expect(s.mush[at(10, 10)]).toBe(0);
    expect(s.score).toBe(1);
  });

  it('the shooter stays in its zone and is blocked by mushrooms', () => {
    const s = create('easy', rng('f'));
    clear(s);
    for (let k = 0; k < 200; k++) update(s, step, inputWith(['up']));
    expect(s.py).toBeGreaterThanOrEqual(ZONE * CELL);
    s.mush[at(Math.floor(s.px / CELL) + 1, Math.floor(s.py / CELL))] = 3;
    const x = s.px;
    for (let k = 0; k < 30; k++) update(s, step, inputWith(['right']));
    expect(s.px).toBeLessThan(x + CELL);
  });

  it('touching a beetle costs a life and resets the chain', () => {
    const s = create('normal', rng('g'));
    clear(s);
    s.segments = [seg(Math.floor(s.px / CELL), Math.floor(s.py / CELL))];
    update(s, step, emptyInput());
    expect(s.lives).toBe(2);
    runSteps(update, s, 2, () => emptyInput(), Math.random, step);
    expect(s.segments.length).toBe(TUNING.normal.length);
  });

  it('clearing the chain starts a new wave', () => {
    const s = create('normal', rng('h'));
    clear(s);
    s.segments = [];
    update(s, step, emptyInput());
    expect(s.wave).toBe(1);
    expect(s.score).toBe(500);
    expect(s.segments.length).toBe(TUNING.normal.length + 1);
  });

  it('the autopilot clears waves', () => {
    const s = create('easy', rng('auto'));
    s.autoPlay = true;
    runSteps(update, s, 120, () => emptyInput(), Math.random, step);
    expect(s.wave).toBeGreaterThanOrEqual(1);
    expect(s.px).toBeGreaterThan(0);
    expect(s.px).toBeLessThan(W);
  });

  it('renders cleanly and has a full definition', () => {
    const s = spec.create('normal', rng('r'));
    const ctx = fakeCtx();
    s.autoPlay = true;
    runSteps(update, s, 4, () => emptyInput(), Math.random, step);
    s.spider = { x: 100, y: ZONE * CELL + 30, vx: 50, vy: 50 };
    s.flea = { x: 50, y: 100, hp: 2 };
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(game.achievements?.length).toBe(5);
  });
});
