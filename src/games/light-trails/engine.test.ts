import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { emptyInput } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { runSteps, tapAt } from '../_shared/arcade/campaign';
import { GRID, ONE_BTN, TWO_BTN, WINS, chooseDir, create, floodSize, idx, pickMode, stepRiders, turn, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { spec } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;

function keys(...k: string[]) {
  const input = emptyInput();
  k.forEach((x) => input.keys.add(x));
  return input;
}

describe('light trails', () => {
  it('starts on a mode menu and picks a mode by tap or key', () => {
    const s = create('normal', rng('m'));
    expect(s.mode).toBe('pick');
    update(s, 0.016, tapAt(ONE_BTN.x + 5, ONE_BTN.y + 5));
    expect(s.mode).toBe('cpu');
    expect(s.riders.length).toBe(3);
    const t = create('hard', rng('m2'));
    update(t, 0.016, keys('2'));
    expect(t.mode).toBe('duo');
    expect(t.riders.length).toBe(2);
    expect(t.riders.every((r) => r.human)).toBe(true);
    const u = create('easy', rng('m3'));
    update(u, 0.016, tapAt(TWO_BTN.x + 5, TWO_BTN.y + 5));
    expect(u.mode).toBe('duo');
  });

  it('never turns straight back and queues at most two turns', () => {
    const s = create('normal', rng('t'));
    pickMode(s, 'cpu');
    const r = s.riders[0];
    expect(r.dir).toBe(0);
    turn(r, 2);
    expect(r.queue).toEqual([]);
    turn(r, 1);
    turn(r, 2);
    turn(r, 3);
    expect(r.queue).toEqual([1, 2]);
  });

  it('leaves a trail and crashes into walls and trails', () => {
    const s = create('normal', rng('c'));
    pickMode(s, 'duo');
    const [a, b] = s.riders;
    const ax = a.x;
    stepRiders(s);
    expect(s.grid[idx(ax, a.y + 1)]).toBe(1);
    expect(s.grid[idx(ax, a.y)]).toBe(1);
    // Drive player 2 straight into the bottom wall.
    b.x = 20;
    b.y = GRID - 1;
    b.dir = 2;
    stepRiders(s);
    expect(b.alive).toBe(false);
    // Player 1 turns back onto its own trail.
    a.queue = [1];
    stepRiders(s);
    a.queue = [2];
    stepRiders(s);
    a.queue = [3];
    stepRiders(s);
    expect(a.alive).toBe(false);
  });

  it('two bikes moving into the same cell both crash', () => {
    const s = create('normal', rng('h'));
    pickMode(s, 'duo');
    const [a, b] = s.riders;
    a.x = 10;
    a.y = 20;
    a.dir = 1;
    b.x = 12;
    b.y = 20;
    b.dir = 3;
    stepRiders(s);
    expect(a.alive).toBe(false);
    expect(b.alive).toBe(false);
  });

  it('computer riders avoid an obvious crash and choose open space', () => {
    const s = create('normal', rng('ai'));
    pickMode(s, 'cpu');
    const r = s.riders[1];
    r.x = 20;
    r.y = 0;
    r.dir = 0;
    const d = chooseDir(s, r, 'normal');
    expect(d === 1 || d === 3).toBe(true);
    expect(floodSize(s.grid, 0, 0, 5000)).toBeGreaterThan(GRID * GRID - 20);
  });

  it('plays whole matches to a winner, in both modes', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s: State = create(d, rng(`p${d}`));
      s.autoPlay = true;
      runSteps(update, s, 400, () => emptyInput(), Math.random, 1 / 30);
      expect(s.over, d).toBe(true);
      expect(s.matchWinner).not.toBeNull();
      expect(Math.max(...s.wins)).toBe(WINS);
    }
    const duo = create('normal', rng('duo'));
    pickMode(duo, 'duo');
    // Nobody steers: both riders hit the far walls and the rounds are draws until we steer.
    runSteps(update, duo, 10, () => emptyInput(), Math.random, 1 / 30);
    expect(duo.round).toBeGreaterThanOrEqual(2);
  });

  it('the hard computer beats the easy one most of the time', () => {
    let hardWins = 0;
    for (let k = 0; k < 6; k++) {
      const s = create('easy', rng(`v${k}`));
      pickMode(s, 'cpu');
      s.autoPlay = true; // the human rider uses the hard brain
      runSteps(update, s, 400, () => emptyInput(), Math.random, 1 / 30);
      if (s.matchWinner === 0) hardWins++;
    }
    expect(hardWins).toBeGreaterThanOrEqual(4);
  });

  it('renders cleanly and has a full definition', () => {
    const s = spec.create('normal', rng('r'));
    const ctx = fakeCtx();
    render(ctx, s);
    pickMode(s, 'cpu');
    render(ctx, s);
    s.autoPlay = true;
    runSteps(update, s, 5, () => emptyInput(), Math.random, 1 / 30);
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(game.multiplayer).toBe('local-multiplayer');
    expect(game.achievements?.length).toBe(5);
  });
});
