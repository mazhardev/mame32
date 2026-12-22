import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { chooseMove, initial, legalMoves, mcts, play } from './engine';
import type { UState } from './engine';
import { game } from './definition';

function seq(moves: number[]): UState {
  let s = initial();
  for (const m of moves) {
    const next = play(s, m);
    expect(next, `move ${m}`).not.toBe(s);
    s = next;
  }
  return s;
}

describe('ultimate tic-tac-toe', () => {
  it('starts anywhere, then sends the opponent to the matching board', () => {
    const s = initial();
    expect(legalMoves(s)).toHaveLength(81);
    const t = play(s, 0 * 9 + 5);
    expect(t.next).toBe(5);
    expect(legalMoves(t).every((m) => Math.floor(m / 9) === 5)).toBe(true);
    expect(play(t, 0)).toBe(t);
  });

  it('wins a small board with three in a row', () => {
    // X takes board 4's top row while O answers in board 0, 1 and 2.
    const s = seq([4 * 9 + 0, 0 * 9 + 4, 4 * 9 + 1, 1 * 9 + 4, 4 * 9 + 2]);
    expect(s.small[4]).toBe(1);
    expect(s.next).toBe(2);
  });

  it('lets you play anywhere when sent to a decided board', () => {
    const s = seq([4 * 9 + 0, 0 * 9 + 4, 4 * 9 + 1, 1 * 9 + 4, 4 * 9 + 2, 2 * 9 + 4]);
    expect(s.small[4]).toBe(1);
    expect(s.next).toBe(-1);
    expect(legalMoves(s).some((m) => Math.floor(m / 9) === 0)).toBe(true);
    expect(legalMoves(s).some((m) => Math.floor(m / 9) === 4)).toBe(false);
  });

  it('three small boards in a row win the game', () => {
    const s = initial();
    s.small = [1, 1, 0, 0, 0, 0, 0, 0, 0];
    // Board 2 needs one more cell for X.
    s.cells[2 * 9 + 0] = 1;
    s.cells[2 * 9 + 1] = 1;
    s.next = 2;
    const t = play(s, 2 * 9 + 2);
    expect(t.small[2]).toBe(1);
    expect(t.winner).toBe(1);
    expect(legalMoves(t)).toEqual([]);
  });

  it('the computer only plays legal moves and takes a winning move', () => {
    const random = createRng('legal').next;
    let s = initial();
    for (let k = 0; k < 20 && !s.winner; k++) {
      const m = chooseMove(s, 'easy', random);
      expect(legalMoves(s)).toContain(m);
      s = play(s, m);
    }
    const w = initial();
    w.small = [2, 2, 0, 0, 0, 0, 0, 0, 0];
    w.cells[2 * 9 + 3] = 2;
    w.cells[2 * 9 + 4] = 2;
    w.turn = 2;
    w.next = 2;
    expect(mcts(w, 50, 200, random)).toBe(2 * 9 + 5);
  });

  it('a thinking computer beats a random one', () => {
    const random = createRng('match').next;
    let wins = 0;
    for (let g = 0; g < 6; g++) {
      let s = initial();
      const smart = g % 2 ? 1 : 2;
      while (!s.winner) {
        const ms = legalMoves(s);
        const m = s.turn === smart ? mcts(s, 1000, 600, random) : ms[Math.floor(random() * ms.length)];
        s = play(s, m);
      }
      if (s.winner === smart) wins++;
    }
    expect(wins).toBeGreaterThanOrEqual(5);
  });

  it('has a full definition', () => {
    expect(game.achievements).toHaveLength(5);
    expect(game.multiplayer).toBe('local-multiplayer');
  });
});
