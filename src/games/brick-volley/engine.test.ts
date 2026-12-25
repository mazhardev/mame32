import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { runSteps } from '../_shared/arcade/campaign';
import { BALL_R, CELL, COLS, FLOOR, ROWS, TOP, W, aimAt, create, stepBall, update } from './engine';
import type { Ball, State } from './engine';
import { render } from './draw';
import { spec } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const step = 1 / 60;

function volley(s: State, angle: number) {
  s.angle = angle;
  update(s, step, inputWith([], ['action']));
  for (let k = 0; k < 4000 && s.phase !== 'aim' && !s.over; k++) update(s, step, emptyInput());
}

describe('brick volley', () => {
  it('starts with one row of bricks worth 1 and one ring', () => {
    const s = create('normal', rng('a'));
    expect(s.bricks.length).toBeGreaterThanOrEqual(2);
    expect(s.bricks.every((b) => b.hp === 1 && b.row === 0)).toBe(true);
    expect(s.rings.length).toBe(1);
    expect(s.bricks.some((b) => b.col === s.rings[0].col)).toBe(false);
    expect(s.score).toBe(1);
  });

  it('only aims upward from the launcher', () => {
    const s = create('normal', rng('b'));
    expect(aimAt(s, s.launchX, FLOOR + 20)).toBeNull();
    expect(aimAt(s, W, TOP)).toBeGreaterThan(0);
    expect(aimAt(s, 0, TOP)).toBeLessThan(Math.PI);
  });

  it('bounces off walls and the faces of bricks', () => {
    const b: Ball = { x: W - BALL_R - 1, y: 300, vx: 300, vy: -100, done: false };
    stepBall(b, [], [], 0.02, () => undefined, () => undefined);
    expect(b.vx).toBeLessThan(0);
    const brick = { col: 3, row: 4, hp: 3, flash: 0 };
    const below: Ball = { x: 3 * CELL + CELL / 2, y: TOP + 5 * CELL + BALL_R - 1, vx: 0, vy: -200, done: false };
    let hits = 0;
    stepBall(below, [brick], [], 0.01, () => hits++, () => undefined);
    expect(hits).toBe(1);
    expect(below.vy).toBeGreaterThan(0);
  });

  it('breaks bricks, collects rings and moves rows down after a volley', () => {
    const s = create('easy', rng('c'));
    s.bricks = [{ col: 3, row: 2, hp: 1, flash: 0 }];
    s.rings = [{ col: 3, row: 5 }];
    volley(s, Math.PI / 2);
    expect(s.broken).toBe(1);
    expect(s.ballCount).toBe(2);
    expect(s.turn).toBe(2);
    expect(s.bricks.every((b) => b.row === 0 && b.hp === 2)).toBe(true);
    expect(s.phase).toBe('aim');
  });

  it('launches from where the first ball landed', () => {
    const s = create('easy', rng('d'));
    s.bricks = [];
    s.rings = [];
    volley(s, 1.1);
    expect(s.launchX).not.toBe(W / 2);
    expect(s.launchX).toBeGreaterThan(0);
    expect(s.launchX).toBeLessThan(W);
  });

  it('ends the game when a brick reaches the floor row', () => {
    const s = create('normal', rng('e'));
    s.bricks = [{ col: 0, row: ROWS - 2, hp: 999, flash: 0 }];
    volley(s, Math.PI / 2);
    expect(s.over).toBe(true);
  });

  it('keeps every brick and ring inside the grid', () => {
    const s = create('hard', rng('f'));
    s.autoPlay = true;
    runSteps(update, s, 120, () => emptyInput(), Math.random, step);
    for (const b of s.bricks) {
      expect(b.col).toBeGreaterThanOrEqual(0);
      expect(b.col).toBeLessThan(COLS);
      expect(b.row).toBeLessThan(ROWS);
    }
  });

  it('the autopilot survives a good while on easy', () => {
    const s = create('easy', rng('auto'));
    s.autoPlay = true;
    runSteps(update, s, 600, () => emptyInput(), Math.random, step);
    expect(s.turn).toBeGreaterThanOrEqual(15);
    expect(s.ballCount).toBeGreaterThan(5);
  });

  it('renders cleanly and has a full definition', () => {
    const s = spec.create('normal', rng('r'));
    const ctx = fakeCtx();
    render(ctx, s);
    s.autoPlay = true;
    runSteps(update, s, 3, () => emptyInput(), Math.random, step);
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(spec.result(s).score).toBe(s.turn);
    expect(game.achievements?.length).toBe(6);
  });
});
