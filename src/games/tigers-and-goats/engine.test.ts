import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { DIRS, EMPTY, GOAT, GOATS, SIZE, TIGER, apply, boardLines, chooseMove, initial, legalMoves, winner } from './engine';
import type { BCState, Level } from './engine';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const p = (x: number, y: number) => y * SIZE + x;
function board(tigers: number[], goats: number[], turn: 'G' | 'T', placed = GOATS, captured = 0): BCState {
  const b = new Array(SIZE * SIZE).fill(EMPTY);
  tigers.forEach((i) => (b[i] = TIGER));
  goats.forEach((i) => (b[i] = GOAT));
  return { board: b, turn, placed, captured };
}

describe('tigers and goats', () => {
  it('draws the traditional board: diagonals only through even points', () => {
    expect(DIRS[p(0, 0)].length).toBe(3);
    expect(DIRS[p(1, 0)].length).toBe(3);
    expect(DIRS[p(2, 2)].length).toBe(8);
    expect(DIRS[p(1, 2)].length).toBe(4);
    expect(boardLines().length).toBe(40 + 16);
  });

  it('starts with tigers in the corners and goats placed first', () => {
    const s = initial();
    expect([0, 4, 20, 24].every((i) => s.board[i] === TIGER)).toBe(true);
    expect(s.turn).toBe('G');
    const moves = legalMoves(s);
    expect(moves.length).toBe(21);
    expect(moves.every((m) => m.from === null)).toBe(true);
  });

  it('goats cannot move until all twenty are placed', () => {
    const s = board([0], [p(2, 2)], 'G', 5);
    expect(legalMoves(s).every((m) => m.from === null)).toBe(true);
    const t = board([0], [p(2, 2)], 'G', GOATS);
    expect(legalMoves(t).length).toBe(8);
  });

  it('tigers jump straight over one goat to capture it, along lines only', () => {
    const s = board([p(0, 0)], [p(1, 1)], 'T');
    const jump = legalMoves(s).find((m) => m.over !== undefined)!;
    expect(jump).toEqual({ from: p(0, 0), to: p(2, 2), over: p(1, 1) });
    const after = apply(s, jump);
    expect(after.captured).toBe(1);
    expect(after.board[p(1, 1)]).toBe(EMPTY);
    // No diagonal from an odd point.
    const odd = board([p(1, 0)], [p(2, 1)], 'T');
    expect(legalMoves(odd).some((m) => m.over !== undefined)).toBe(false);
    // Blocked landing point.
    const blocked = board([p(0, 0)], [p(1, 1), p(2, 2)], 'T');
    expect(legalMoves(blocked).some((m) => m.over !== undefined)).toBe(false);
  });

  it('tigers win at five captures; goats win when no tiger can move', () => {
    expect(winner(board([0], [], 'G', 10, 5))).toBe('T');
    // A tiger in the corner boxed in by goats with goats behind them.
    const trapped = board([p(0, 0)], [p(1, 0), p(0, 1), p(1, 1), p(2, 0), p(0, 2), p(2, 2)], 'T');
    expect(legalMoves(trapped).length).toBe(0);
    expect(winner(trapped)).toBe('G');
  });

  it('computer players only make legal moves and finish games', () => {
    const play = (goat: Level, tiger: Level, seed: string) => {
      const r = rng(seed);
      let s = initial();
      for (let k = 0; k < 160 && !winner(s); k++) {
        const m = chooseMove(s, s.turn === 'G' ? goat : tiger, r)!;
        expect(legalMoves(s)).toContainEqual(m);
        s = apply(s, m);
      }
      return s;
    };
    const a = play('easy', 'easy', 'a');
    expect(a.placed).toBe(GOATS);
    // Sensible goats hold off careless tigers.
    const b = play('normal', 'easy', 'b');
    expect(b.captured).toBeLessThan(5);
  });

  it('a tiger takes a free goat when one is offered', () => {
    const s = board([p(0, 0), p(4, 0), p(0, 4), p(4, 4)], [p(1, 1)], 'T', 1);
    const m = chooseMove(s, 'normal', rng('take'))!;
    expect(m.over).toBe(p(1, 1));
    expect(game.achievements?.length).toBe(5);
  });
});
