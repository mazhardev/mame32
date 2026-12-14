import { describe, expect, it } from 'vitest';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { SOLID } from '../_shared/platform/tiles';
import { LIVES, create, update } from './game';
import type { State } from './game';
import { COLS, LEVELS, LEVEL_COUNT, T } from './levels';
import { replay } from './replay';
import { SOLUTIONS } from './solutions';
import { render } from './draw';
import { makeSpec } from './spec';

const rng = () => 0.5;
const step = 1 / 60;

/** Holds the input until the player dies (or time runs out) and returns why. */
function untilDeath(s: State, seconds: number, input = emptyInput()): string {
  for (let t = 0; t < seconds; t += step) {
    update(s, step, input);
    input.pressed.clear();
    if (s.phase === 'dead') return s.cause;
  }
  return '';
}

function run(s: State, seconds: number, input = emptyInput()) {
  for (let t = 0; t < seconds; t += step) {
    update(s, step, input);
    input.pressed.clear();
  }
}

describe('trap trek levels', () => {
  it('has a written-down way through every room', () => {
    expect(SOLUTIONS).toHaveLength(LEVEL_COUNT);
    LEVELS.forEach((_lv, i) => {
      const r = replay(i, SOLUTIONS[i]);
      expect(r.died, `room ${i + 1} ${r.trace.join(' | ')}`).toBe(false);
      expect(r.cleared, `room ${i + 1} ${r.trace.join(' | ')}`).toBe(true);
    });
  });

  it('every room has a door, a start and a hint', () => {
    for (const lv of LEVELS) {
      expect(lv.rows).toHaveLength(14);
      for (const row of lv.rows) expect(row).toHaveLength(COLS);
      expect(lv.doors.length).toBeGreaterThan(0);
      expect(lv.hint.length).toBeGreaterThan(5);
      expect((lv.moves ?? []).length).toBe(lv.doors.length - 1);
    }
  });

  it('just walking right in the first room drops you into the pit', () => {
    const r = replay(0, 'R3');
    expect(r.died).toBe(true);
    expect(r.cleared).toBe(false);
  });

  it('the fake floor in room 2 lets you fall through', () => {
    const r = replay(1, 'R2');
    expect(r.died).toBe(true);
  });

  it('the shy door runs away when you get close', () => {
    const s = create('normal', rng, 2);
    expect(s.door).toBe(0);
    run(s, 2.6, inputWith(['right']));
    expect(s.door).toBe(1);
  });

  it('a crusher falls on you and lands for good', () => {
    const s = create('normal', rng, 3);
    expect(untilDeath(s, 1.5, inputWith(['right'])) || untilDeath(s, 1.5)).toMatch(/squash/i);
    const crusher = s.traps.find((t) => t.spec.kind === 'crusher')!;
    run(s, 1);
    expect(crusher.landed).toBe(true);
  });

  it('a hidden block appears when bumped from below', () => {
    const s = create('normal', rng, 4);
    const k = 9 * COLS + 10;
    expect(s.grid.cells[k]).not.toBe(SOLID);
    s.p.x = 10 * T + 4;
    s.p.y = 12 * T - s.p.h;
    s.p.ground = true;
    run(s, 0.5, inputWith([], ['action']));
    expect(s.revealed.has(k)).toBe(true);
    expect(s.grid.cells[k]).toBe(SOLID);
  });

  it('mirror rooms swap left and right', () => {
    const s = create('normal', rng, 5);
    const x0 = s.p.x;
    run(s, 0.3, inputWith(['left']));
    expect(s.p.x).toBeGreaterThan(x0);
  });

  it('touching the fake door kills you', () => {
    const s = create('normal', rng, 8);
    expect(untilDeath(s, 5, inputWith(['right']))).toMatch(/fake/i);
  });

  it('dying resets the room and losing every life ends the game', () => {
    const s = create('hard', rng, 0);
    expect(s.lives).toBe(LIVES.hard);
    for (let i = 0; i < LIVES.hard + 1 && !s.over; i++) run(s, 3, inputWith(['right']));
    expect(s.over).toBe(true);
    expect(s.won).toBe(false);
    expect(s.deaths).toBe(LIVES.hard);
  });

  it('easy mode never runs out of lives', () => {
    const s = create('easy', rng, 0);
    for (let i = 0; i < 15; i++) run(s, 3, inputWith(['right']));
    expect(s.over).toBe(false);
    expect(s.deaths).toBeGreaterThanOrEqual(15);
  });

  it('clearing the last room wins the run', () => {
    const r = replay(LEVEL_COUNT - 1, SOLUTIONS[LEVEL_COUNT - 1]);
    expect(r.state.won).toBe(true);
    expect(r.state.over).toBe(true);
    expect(r.state.score).toBeGreaterThan(0);
  });

  it('starts at the chosen world and renders cleanly', () => {
    const spec = makeSpec(() => 4);
    const s = spec.create('normal', rng);
    expect(s.levelIndex).toBe(4);
    const ctx = fakeCtx();
    for (let i = 0; i < LEVEL_COUNT; i++) {
      const st = create('normal', rng, i);
      run(st, 1.2, inputWith(['right']));
      render(ctx, st);
    }
    expect(ctx.calls).toBeGreaterThan(100);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(4);
  });
});
