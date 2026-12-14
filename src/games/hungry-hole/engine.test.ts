import { describe, expect, it } from 'vitest';
import { emptyInput, inputWith, simulate } from '../_shared/arcade/kit';
import { createRng } from '@/utils/random';
import { CONFIG, KINDS, PLACE_BONUS, START_R, canEat, create, update, you, zoomFor } from './engine';
import type { KindId, State } from './engine';
import { spec } from './spec';
import { render } from './draw';
import { fakeCtx } from '../_shared/arcade/fakeCtx';

/** A state with every rival parked far away and switched off. */
function solo(seed = 'solo'): State {
  const s = create('easy', createRng(seed).next);
  for (const h of s.holes.slice(1)) {
    h.alive = false;
    h.respawn = 9999;
  }
  // No fresh street furniture popping up mid-test.
  s.smallTarget = 0;
  return s;
}

function putThing(s: State, kind: KindId, x: number, y: number) {
  s.things.push({ id: s.nextId++, kind, x, y, dir: 0, turn: 99, look: 0 });
}

describe('hungry hole', () => {
  it('sets up the town and one rival per difficulty level', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, createRng(d).next);
      expect(s.holes).toHaveLength(CONFIG[d].bots + 1);
      expect(you(s).r).toBe(START_R);
      expect(s.things.length).toBeGreaterThan(200);
      expect(s.things.some((t) => t.kind === 'tower')).toBe(true);
      expect(s.left).toBe(CONFIG[d].time);
    }
  });

  it('only fits things clearly smaller than the hole', () => {
    expect(canEat(START_R, KINDS.cone.size)).toBe(true);
    expect(canEat(START_R, KINDS.bush.size)).toBe(true);
    expect(canEat(START_R, KINDS.car.size)).toBe(false);
    expect(canEat(START_R, KINDS.house.size)).toBe(false);
    expect(canEat(200, KINDS.tower.size)).toBe(true);
  });

  it('swallows a small thing under the hole and grows', () => {
    const s = solo();
    const me = you(s);
    s.things = [];
    putThing(s, 'bench', me.x + 3, me.y);
    update(s, 1 / 60, emptyInput(), Math.random);
    expect(s.things.find((t) => t.kind === 'bench')).toBeUndefined();
    expect(me.r).toBeGreaterThan(START_R);
    expect(me.eaten).toBe(1);
    expect(s.score).toBe(KINDS.bench.points);
    expect(s.falling).toHaveLength(1);
  });

  it('leaves things that are too big standing', () => {
    const s = solo();
    const me = you(s);
    s.things = [];
    putThing(s, 'house', me.x, me.y);
    update(s, 1 / 60, emptyInput(), Math.random);
    expect(s.things).toHaveLength(1);
    expect(me.r).toBe(START_R);
  });

  it('needs a thing to be mostly over the hole', () => {
    const s = solo();
    const me = you(s);
    s.things = [];
    putThing(s, 'bush', me.x + me.r, me.y);
    update(s, 1 / 60, emptyInput(), Math.random);
    expect(s.things).toHaveLength(1);
  });

  it('moves with the arrow keys and with a held pointer', () => {
    const s = solo();
    const me = you(s);
    const x = me.x;
    simulate(spec, s, 1, inputWith(['right']));
    expect(me.x).toBeGreaterThan(x + 60);
    const y = me.y;
    const input = emptyInput();
    input.pointer = { x: s.camX, y: 0, down: true, pressed: false, released: false, active: true, type: 'touch' };
    // Pointer at the top of the screen: the hole heads up.
    input.pointer.x = 210;
    simulate(spec, s, 1, input);
    expect(me.y).toBeLessThan(y - 60);
  });

  it('stops when a finger lifts, but follows a hovering mouse', () => {
    const s = solo();
    const me = you(s);
    const touch = emptyInput();
    touch.pointer = { x: 400, y: 320, down: false, pressed: false, released: false, active: true, type: 'touch' };
    const x = me.x;
    simulate(spec, s, 1, touch);
    expect(Math.abs(me.x - x)).toBeLessThan(1);
    const mouse = emptyInput();
    mouse.pointer = { x: 400, y: 320, down: false, pressed: false, released: false, active: true, type: 'mouse' };
    simulate(spec, s, 1, mouse);
    expect(me.x).toBeGreaterThan(x + 60);
  });

  it('lets a clearly bigger hole swallow a smaller one, which comes back later', () => {
    const s = create('normal', createRng('swallow').next);
    const me = you(s);
    const rival = s.holes[1];
    rival.r = 60;
    rival.x = me.x + 5;
    rival.y = me.y;
    update(s, 1 / 60, emptyInput(), Math.random);
    expect(me.alive).toBe(false);
    expect(me.timesSwallowed).toBe(1);
    expect(rival.swallowed).toBe(1);
    expect(rival.r).toBeGreaterThan(60);
    simulate(spec, s, 3.2, emptyInput());
    expect(me.alive).toBe(true);
    expect(me.r).toBe(START_R);
  });

  it('scores a rival you swallow', () => {
    const s = create('easy', createRng('hunt').next);
    const me = you(s);
    me.r = 60;
    const rival = s.holes[1];
    rival.x = me.x;
    rival.y = me.y + 4;
    const before = s.score;
    update(s, 1 / 60, emptyInput(), Math.random);
    expect(rival.alive).toBe(false);
    expect(me.swallowed).toBe(1);
    expect(s.score).toBeGreaterThan(before + 50);
  });

  it('does not let holes of similar size swallow each other', () => {
    const s = create('normal', createRng('even').next);
    const me = you(s);
    const rival = s.holes[1];
    rival.r = START_R * 1.1;
    rival.x = me.x + 2;
    rival.y = me.y;
    update(s, 1 / 60, emptyInput(), Math.random);
    expect(me.alive).toBe(true);
    expect(rival.alive).toBe(true);
  });

  it('ends the round on time and ranks the holes', () => {
    const s = create('easy', createRng('end').next);
    const me = you(s);
    me.r = 500;
    s.left = 0.01;
    update(s, 0.05, emptyInput(), Math.random);
    expect(s.over).toBe(true);
    expect(s.rank).toBe(1);
    expect(s.won).toBe(true);
    expect(s.score).toBeGreaterThanOrEqual(PLACE_BONUS[0]);

    const t = create('easy', createRng('end2').next);
    t.holes[1].r = 500;
    t.left = 0.01;
    update(t, 0.05, emptyInput(), Math.random);
    expect(t.won).toBe(false);
    expect(t.rank).toBeGreaterThan(1);
  });

  it('computer holes find food and grow on every difficulty', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, createRng(`bots-${d}`).next);
      const rng = createRng(`run-${d}`).next;
      simulate(spec, s, 40, emptyInput(), rng);
      const bots = s.holes.slice(1);
      expect(bots.some((b) => b.eaten > 20), d).toBe(true);
      expect(Math.max(...bots.map((b) => b.r)), d).toBeGreaterThan(START_R * 1.5);
    }
  });

  it('plays a full round to the end with a wandering player', () => {
    const s = create('hard', createRng('full').next);
    const rng = createRng('full-run').next;
    const dirs = ['left', 'up', 'right', 'down'] as const;
    for (let k = 0; k < 24 && !s.over; k++) simulate(spec, s, 5, inputWith([dirs[k % 4]]), rng);
    expect(s.over).toBe(true);
    expect(s.rank).toBeGreaterThanOrEqual(1);
    for (const h of s.holes) {
      expect(Number.isFinite(h.x) && Number.isFinite(h.y) && Number.isFinite(h.r)).toBe(true);
    }
  });

  it('zooms out as the hole grows', () => {
    expect(zoomFor(START_R)).toBeGreaterThan(zoomFor(80));
    expect(zoomFor(1000)).toBeGreaterThan(0.3);
  });

  it('is deterministic for the same seed', () => {
    const run = () => {
      const s = create('normal', createRng('same').next);
      simulate(spec, s, 10, inputWith(['right']), createRng('same-run').next);
      return [you(s).x, you(s).r, s.score, s.holes.map((h) => h.r).join(',')];
    };
    expect(run()).toEqual(run());
  });

  it('draws every frame of a round without errors', () => {
    const s = create('hard', createRng('draw').next);
    const ctx = fakeCtx();
    const rng = createRng('draw-run').next;
    for (let k = 0; k < 30; k++) {
      simulate(spec, s, 1, inputWith(['right', 'down']), rng);
      render(ctx, s);
    }
    expect(ctx.calls).toBeGreaterThan(1000);
    expect(ctx.bad).toEqual([]);
  });
});
