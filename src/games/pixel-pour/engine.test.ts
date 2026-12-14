import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { emptyInput } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import {
  CONFIG,
  LAP,
  LEVEL_COUNT,
  N,
  beltSpot,
  canLaunch,
  create,
  firstOpen,
  laneX,
  peelOrder,
  sendLane,
  update,
} from './engine';
import type { State } from './engine';
import { PAINTS, PICTURES } from './pictures';
import { botPlay } from './bot';
import { render } from './draw';
import { makeSpec } from './spec';

const rng = (seed: string) => createRng(seed).next;

function tick(s: State, seconds: number) {
  const input = emptyInput();
  for (let t = 0; t < seconds; t += 1 / 60) {
    update(s, 1 / 60, input);
    s.events.length = 0;
  }
}

describe('pixel pour', () => {
  it('every picture is 12 x 12 and uses known paints', () => {
    expect(PICTURES).toHaveLength(LEVEL_COUNT);
    for (const p of PICTURES) {
      expect(p.rows).toHaveLength(N);
      for (const r of p.rows) {
        expect(r).toHaveLength(N);
        for (const ch of r) expect(PAINTS[ch], `${p.name} ${ch}`).toBeDefined();
      }
    }
  });

  it('deals exactly as much paint as the picture needs', () => {
    for (const d of ['easy', 'normal', 'hard'] as const)
      for (let lv = 0; lv < LEVEL_COUNT; lv++) {
        const s = create(d, rng(`${d}${lv}`), lv);
        expect(s.lanes).toHaveLength(CONFIG[d].lanes);
        const need = new Map<string, number>();
        for (const p of s.target) need.set(p, (need.get(p) ?? 0) + 1);
        const have = new Map<string, number>();
        for (const c of s.lanes.flat()) have.set(c.paint, (have.get(c.paint) ?? 0) + c.amount);
        expect(have).toEqual(need);
      }
  });

  it('peels every pixel and finds the first open one from each side', () => {
    const layer = peelOrder();
    expect(layer.every((v) => v >= 0)).toBe(true);
    const painted = new Array<boolean>(N * N).fill(false);
    expect(firstOpen(painted, 't', 3)).toBe(3);
    expect(firstOpen(painted, 'b', 3)).toBe((N - 1) * N + 3);
    expect(firstOpen(painted, 'l', 2)).toBe(2 * N);
    expect(firstOpen(painted, 'r', 2)).toBe(2 * N + N - 1);
    painted[3] = true;
    expect(firstOpen(painted, 't', 3)).toBe(N + 3);
  });

  it('the belt goes all the way round', () => {
    const a = beltSpot(0);
    const b = beltSpot(LAP);
    expect(a.x).toBeCloseTo(b.x);
    expect(a.y).toBeCloseTo(b.y);
    expect(beltSpot(LAP / 8).side).toBe('l');
    expect(beltSpot((LAP * 3) / 8).side).toBe('t');
  });

  it('a cup paints only its own colour and goes to the tray with paint left', () => {
    const s = create('normal', rng('paint'), 0);
    const lane = s.lanes.findIndex((l) => l[0].paint === 'w');
    const target = lane >= 0 ? lane : 0;
    const cup = s.lanes[target][0];
    const before = cup.amount;
    expect(sendLane(s, target)).toBe(true);
    tick(s, LAP / s.cfg.speed + 0.5);
    const painted = s.painted.filter(Boolean).length;
    expect(painted).toBe(before - cup.amount);
    s.painted.forEach((p, c) => p && expect(s.target[c]).toBe(cup.paint));
    if (cup.amount > 0) expect(s.tray).toContain(cup);
  });

  it('cups need space on the belt to launch', () => {
    const s = create('easy', rng('space'), 0);
    expect(sendLane(s, 0)).toBe(true);
    expect(canLaunch(s)).toBe(false);
    expect(sendLane(s, 1)).toBe(false);
    tick(s, 0.5);
    expect(canLaunch(s)).toBe(true);
  });

  it('tapping a lane sends its cup', () => {
    const s = create('easy', rng('tap'), 0);
    const input = emptyInput();
    input.pointer.pressed = true;
    input.pointer.x = laneX(s, 1);
    input.pointer.y = 580;
    update(s, 1 / 60, input);
    expect(s.belt).toHaveLength(1);
  });

  it('a full tray ends the run', () => {
    const s = create('hard', rng('full'), 0);
    // Fill the tray with cups that can paint nothing, then send one more.
    for (let i = 0; i < s.tray.length; i++) s.tray[i] = { id: 900 + i, paint: 'u', amount: 5, d: 0, used: new Set() };
    s.lanes[0].unshift({ id: 999, paint: 'u', amount: 5, d: 0, used: new Set() });
    sendLane(s, 0);
    tick(s, LAP / s.cfg.speed + 2);
    expect(s.over).toBe(true);
    expect(s.won).toBe(false);
    expect(s.cause).toMatch(/tray/i);
  });

  it('a sensible player can paint every picture on every difficulty', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      let wins = 0;
      for (let lv = 0; lv < LEVEL_COUNT; lv++) {
        const s = create(d, rng(`bot${d}${lv}`), lv);
        botPlay(s, 400, lv + 1);
        if (s.levelIndex > lv || s.won) wins++;
      }
      expect(wins, d).toBeGreaterThanOrEqual(LEVEL_COUNT - 1);
    }
  });

  it('finishing the last picture wins the run', () => {
    const s = create('easy', rng('win'), LEVEL_COUNT - 1);
    botPlay(s, 400);
    expect(s.won).toBe(true);
    expect(s.score).toBeGreaterThan(1000);
  });

  it('renders without bad numbers', () => {
    const spec = makeSpec(() => 2);
    const s = spec.create('normal', rng('draw'));
    expect(s.levelIndex).toBe(2);
    const ctx = fakeCtx();
    sendLane(s, 0);
    tick(s, 1);
    render(ctx, s);
    expect(ctx.calls).toBeGreaterThan(100);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s)).toHaveLength(4);
  });
});
