import { describe, expect, it } from 'vitest';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { LEVEL_COUNT, START_COUNT, TRACK, TRACK_X, applyOp, buildLevel, create, crowdRadius, update } from './engine';
import type { Gate, Rival, Saw, State } from './engine';
import { botPlay } from './bot';
import { render } from './draw';
import { makeSpec } from './spec';

const dt = 1 / 60;

function run(s: State, seconds: number, input = emptyInput()) {
  for (let t = 0; t < seconds && !s.over; t += dt) {
    s.time += dt;
    update(s, dt, input);
    s.events.length = 0;
  }
}

function only(s: State, ...things: State['level']['things']) {
  s.level.things = things;
  s.level.fortZ = 1e9;
}

describe('crowd surge', () => {
  it('does the gate maths', () => {
    expect(applyOp(10, ['+', 5])).toBe(15);
    expect(applyOp(10, ['-', 12])).toBe(-2);
    expect(applyOp(10, ['x', 3])).toBe(30);
    expect(applyOp(11, ['÷', 2])).toBe(5);
  });

  it('builds the same level every time, with a better side on every gate', () => {
    const a = buildLevel(4, 'normal');
    const b = buildLevel(4, 'normal');
    expect(a).toEqual(b);
    for (let i = 0; i < LEVEL_COUNT; i++)
      for (const d of ['easy', 'normal', 'hard'] as const) {
        const lv = buildLevel(i, d);
        expect(lv.fort).toBeLessThan(lv.best);
        for (const t of lv.things) if (t.kind === 'gate') expect(applyOp(50, t.left)).not.toBe(applyOp(50, t.right));
      }
  });

  it('the side you are on picks the gate', () => {
    const s = create('normal', Math.random);
    const gate: Gate = { kind: 'gate', z: 100, left: ['+', 10], right: ['x', 3], used: false, picked: -1 };
    only(s, gate);
    run(s, 1, inputWith(['right']));
    expect(gate.picked).toBe(1);
    expect(s.count).toBe(START_COUNT * 3);
  });

  it('a rival crowd fights one for one', () => {
    const s = create('normal', Math.random);
    s.count = 30;
    const rival: Rival = { kind: 'rival', z: 50, count: 12, start: 12 };
    only(s, rival);
    run(s, 0.3);
    expect(s.phase).toBe('fight');
    run(s, 3);
    expect(s.phase).toBe('run');
    expect(s.count).toBe(18);
  });

  it('losing a fight ends the run', () => {
    const s = create('normal', Math.random);
    only(s, { kind: 'rival', z: 50, count: 40, start: 40 });
    run(s, 6);
    expect(s.over).toBe(true);
    expect(s.won).toBe(false);
  });

  it('a saw cuts the crowd only if it touches it', () => {
    const s = create('normal', Math.random);
    s.count = 40;
    const saw: Saw = { kind: 'saw', z: 80, x: 40, swing: 0, speed: 0, phase: 0, w: 60, hit: false };
    only(s, saw);
    s.x = TRACK - crowdRadius(40);
    run(s, 0.6, inputWith(['right']));
    expect(s.count).toBe(40);
    const s2 = create('normal', Math.random);
    s2.count = 40;
    const saw2: Saw = { ...saw, hit: false };
    only(s2, saw2);
    s2.x = 40;
    run(s2, 0.6);
    expect(saw2.hit).toBe(true);
    expect(s2.count).toBeLessThan(40);
  });

  it('dragging steers toward the pointer', () => {
    const s = create('normal', Math.random);
    const input = emptyInput();
    input.pointer.down = true;
    input.pointer.x = TRACK_X + 20;
    run(s, 1, input);
    expect(s.x).toBeLessThan(TRACK / 3);
  });

  it('a sensible player can clear every level on every difficulty', () => {
    for (const d of ['easy', 'normal', 'hard'] as const)
      for (let i = 0; i < LEVEL_COUNT; i++) {
        const s = create(d, Math.random, i);
        botPlay(s, 120, i + 1);
        expect(s.levelIndex > i || s.won, `${d} level ${i + 1}`).toBe(true);
      }
  });

  it('taking the last fort wins the run', () => {
    const s = create('easy', Math.random, LEVEL_COUNT - 1);
    botPlay(s, 120);
    expect(s.won).toBe(true);
    expect(s.score).toBeGreaterThan(500);
  });

  it('renders cleanly', () => {
    const spec = makeSpec(() => 3);
    const s = spec.create('hard', Math.random);
    expect(s.levelIndex).toBe(3);
    const ctx = fakeCtx();
    botPlay(s, 4);
    render(ctx, s);
    s.dist = s.level.fortZ - 100;
    render(ctx, s);
    expect(ctx.calls).toBeGreaterThan(100);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s)).toHaveLength(3);
  });
});
