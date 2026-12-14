import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import type { Action, Input } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { MAX_HP, ROUND_TIME, create, doPunch, gap, headPos, torsoPos, update } from './game';
import type { State } from './game';
import { render } from './draw';
import { spec } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const dt = 1 / 30;

function run(s: State, seconds: number, input: (s: State) => Input = () => emptyInput()) {
  for (let t = 0; t < seconds && !s.over; t += dt) {
    s.time += dt;
    update(s, dt, input(s));
    s.events.length = 0;
  }
}

/** A fight with a bot that never acts. */
function calm(seed = 'calm'): State {
  const s = create('normal', rng(seed));
  s.thinkT = 1e9;
  run(s, 1.5);
  expect(s.phase).toBe('fight');
  return s;
}

/** Walks in and swings, like a simple player. */
function brawler(s: State): Input {
  if (s.phase !== 'fight') return emptyInput();
  const d = torsoPos(s.f[1]).x - torsoPos(s.f[0]).x;
  const held: Action[] = [];
  const pressed: Action[] = [];
  if (Math.abs(d) > 1.2) held.push(d > 0 ? 'right' : 'left');
  if (Math.abs(d) < 1.8) pressed.push(Math.floor(s.time * 3) % 3 === 0 ? 'action2' : 'action');
  return inputWith(held, pressed);
}

describe('flop fighters', () => {
  it('starts round one with two fighters standing apart at full health', () => {
    const s = create('normal', rng('start'));
    expect(s.round).toBe(1);
    expect(s.phase).toBe('between');
    expect(s.f.map((f) => f.hp)).toEqual([MAX_HP, MAX_HP]);
    expect(gap(s)).toBeGreaterThan(4);
    run(s, 1.5);
    expect(s.phase).toBe('fight');
  });

  it('keeps an idle fighter standing upright', () => {
    const s = calm();
    run(s, 4);
    for (const f of s.f) {
      expect(headPos(f).y).toBeGreaterThan(torsoPos(f).y);
      expect(Math.abs(f.doll.bodies.torso.getAngle())).toBeLessThan(0.3);
    }
  });

  it('walks toward the bot with the arrow keys', () => {
    const s = calm();
    const before = gap(s);
    run(s, 1.5, () => inputWith(['right']));
    expect(gap(s)).toBeLessThan(before - 1);
  });

  it('punches have a cooldown and fast hits do damage', () => {
    const s = calm();
    expect(doPunch(s, 0)).toBe(true);
    expect(doPunch(s, 0)).toBe(false);
    run(s, 8, brawler);
    expect(s.f[1].hp).toBeLessThan(MAX_HP);
    expect(s.dealt).toBeGreaterThan(0);
    expect(s.score).toBeGreaterThan(0);
  });

  it('just standing next to each other does no damage', () => {
    const s = calm();
    run(s, 2, () => inputWith(['right']));
    run(s, 2);
    expect(s.f[1].hp).toBe(MAX_HP);
  });

  it('a knockout ends the round and starts the next one', () => {
    const s = calm();
    s.f[1].hp = 0;
    run(s, 0.1);
    expect(s.phase).toBe('ko');
    expect(s.f[0].wins).toBe(1);
    run(s, 3.5);
    expect(s.round).toBe(2);
    expect(s.f[0].wins).toBe(1);
    expect(s.f[1].hp).toBe(MAX_HP);
  });

  it('the clock gives the round to whoever has more health', () => {
    const s = calm();
    s.f[0].hp = 40;
    s.roundClock = 0.05;
    run(s, 0.1);
    expect(s.f[1].wins).toBe(1);
    expect(ROUND_TIME).toBe(60);
  });

  it('two round wins end the match', () => {
    const s = calm();
    s.f[0].wins = 1;
    s.f[1].hp = 0;
    run(s, 3);
    expect(s.over).toBe(true);
    expect(s.won).toBe(true);
    expect(spec.result(s).won).toBe(true);
  });

  it('a simple brawler beats the easy bot and an idle player loses to it', () => {
    const a = create('easy', rng('brawl'));
    run(a, 300, brawler);
    expect(a.over).toBe(true);
    expect(a.won).toBe(true);
    const b = create('normal', rng('idle'));
    run(b, 300);
    expect(b.over).toBe(true);
    expect(b.won).toBe(false);
  });

  it('renders every phase without bad numbers', () => {
    const s = create('hard', rng('draw'));
    const ctx = fakeCtx();
    for (let i = 0; i < 6; i++) {
      run(s, 2, brawler);
      render(ctx, s);
    }
    expect(ctx.calls).toBeGreaterThan(50);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s)).toHaveLength(4);
  });

  it('has a full definition', () => {
    expect(game.id).toBe('flop-fighters');
    expect(game.achievements?.length ?? 0).toBeGreaterThanOrEqual(5);
  });
});
