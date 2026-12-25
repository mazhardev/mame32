import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { COLORS, N, SPAWN, autoMove, create, freeCells, linesThrough, move, path, pointsFor, validState } from './engine';
import type { State } from './engine';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const blank = (): State => ({ cells: new Array(N * N).fill(-1), next: [0, 1, 2], score: 0, turns: 0, cleared: 0, bestLine: 0, colors: 6, over: false });

describe('five lines', () => {
  it('starts with five balls and three coming', () => {
    const s = create('normal', rng('a'));
    expect(N * N - freeCells(s)).toBe(5);
    expect(s.next.length).toBe(SPAWN);
    expect(s.cells.every((c) => c < COLORS.normal)).toBe(true);
  });

  it('moves only along a clear path of empty squares', () => {
    const s = blank();
    s.cells[0] = 1;
    // Wall off the corner.
    s.cells[1] = 2;
    s.cells[N] = 2;
    expect(path(s.cells, 0, 40)).toBeNull();
    expect(move(s, 0, 40, rng('x'))).toBeNull();
    s.cells[1] = -1;
    const p = path(s.cells, 0, 2);
    expect(p).toEqual([0, 1, 2]);
  });

  it('clears lines of five in every direction, more balls for more points', () => {
    const s = blank();
    for (let k = 0; k < 5; k++) s.cells[k * N + k] = 3;
    expect(linesThrough(s.cells, 2 * N + 2).length).toBe(5);
    s.cells.fill(-1);
    for (let k = 0; k < 4; k++) s.cells[4 * N + k] = 0;
    s.cells[8 * N + 8] = 0;
    const r = move(s, 8 * N + 8, 4 * N + 4, rng('y'));
    expect(r!.cleared.length).toBe(5);
    expect(s.score).toBe(10);
    expect(r!.spawned).toEqual([]);
    expect(freeCells(s)).toBe(N * N);
    expect(pointsFor(6)).toBe(15);
    expect(pointsFor(9)).toBe(30);
  });

  it('a move that clears nothing drops three new balls', () => {
    const s = blank();
    s.cells[0] = 1;
    const r = move(s, 0, 80, rng('z'))!;
    expect(r.spawned.length).toBe(3);
    expect(N * N - freeCells(s)).toBe(4);
    expect(s.turns).toBe(1);
  });

  it('ends when the board fills up', () => {
    const s = blank();
    // No two touching balls share a colour, so no line can ever form.
    for (let i = 0; i < N * N; i++) s.cells[i] = ((i % N) + 2 * Math.floor(i / N)) % 5;
    // Leave three free squares so the spawn after the move fills the board.
    const free = [10, 20, 40];
    free.forEach((i) => (s.cells[i] = -1));
    s.next = [5, 5, 5];
    const before = s.cells.slice();
    expect(before.filter((c) => c < 0).length).toBe(3);
    move(s, 41, 40, rng('f'));
    expect(s.over).toBe(true);
  });

  it('accepts its own saves and rejects bad ones', () => {
    const s = create('hard', rng('v'));
    expect(validState(JSON.parse(JSON.stringify(s)))).toBe(true);
    expect(validState({ ...s, cells: s.cells.slice(1) })).toBe(false);
    expect(validState({ ...s, colors: 99 })).toBe(false);
    expect(validState(null)).toBe(false);
  });

  it('a simple autopilot scores well before the board fills', () => {
    const s = create('easy', rng('auto'));
    const r = rng('auto2');
    for (let k = 0; k < 400 && !s.over; k++) {
      const m = autoMove(s);
      if (!m) break;
      move(s, m.from, m.to, r);
    }
    expect(s.score).toBeGreaterThanOrEqual(50);
    expect(game.achievements?.length).toBe(5);
  });
});
