import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { A, C, E, H, K, P, R, bestMove, chooseMove, inCheck, initial, legalMoves, play, pseudoMoves, result } from './engine';
import type { XState } from './engine';
import { game } from './definition';

const at = (r: number, c: number) => r * 9 + c;
function empty(): XState {
  const b = new Array(90).fill(0);
  b[at(9, 4)] = K;
  b[at(0, 3)] = -K;
  return { board: b, turn: 1, ply: 0, history: [] };
}
const targets = (s: XState, from: number) => legalMoves(s).filter((m) => m.from === from).map((m) => m.to).sort((a, b) => a - b);

describe('xiangqi', () => {
  it('starts with 44 legal moves for Red', () => {
    expect(legalMoves(initial())).toHaveLength(44);
  });

  it('keeps the general and advisors in the palace', () => {
    const s = empty();
    // (9, 3) would put the generals face to face on an open file.
    expect(targets(s, at(9, 4))).toEqual([at(8, 4), at(9, 5)]);
    s.board[at(9, 3)] = A;
    expect(targets(s, at(9, 3))).toEqual([at(8, 4)]);
  });

  it('blocks the elephant eye and the horse leg, and stops elephants at the river', () => {
    const s = empty();
    s.board[at(5, 2)] = E;
    expect(targets(s, at(5, 2))).toEqual([at(7, 0), at(7, 4)].sort((a, b) => a - b));
    s.board[at(6, 1)] = P;
    expect(targets(s, at(5, 2))).toEqual([at(7, 4)]);
    const h = empty();
    h.board[at(7, 6)] = H;
    expect(targets(h, at(7, 6))).toHaveLength(8);
    h.board[at(6, 6)] = P;
    expect(targets(h, at(7, 6))).not.toContain(at(5, 5));
    expect(targets(h, at(7, 6))).not.toContain(at(5, 7));
  });

  it('cannons capture only by jumping one piece', () => {
    const s = empty();
    s.board[at(7, 1)] = C;
    s.board[at(4, 1)] = P;
    s.board[at(2, 1)] = -R;
    const t = targets(s, at(7, 1));
    expect(t).toContain(at(2, 1));
    expect(t).not.toContain(at(4, 1));
    expect(t).not.toContain(at(3, 1));
  });

  it('soldiers move sideways only after crossing the river', () => {
    const s = empty();
    s.board[at(6, 0)] = P;
    expect(targets(s, at(6, 0))).toEqual([at(5, 0)]);
    s.board[at(4, 6)] = P;
    expect(targets(s, at(4, 6))).toEqual([at(3, 6), at(4, 5), at(4, 7)].sort((a, b) => a - b));
  });

  it('the two generals may not face each other', () => {
    const s = empty();
    s.board[at(0, 3)] = 0;
    s.board[at(0, 4)] = -K;
    s.board[at(5, 4)] = R;
    expect(inCheck(s.board, 1)).toBe(false);
    // Moving the chariot off the file would leave the generals facing.
    expect(targets(s, at(5, 4)).every((t) => t % 9 === 4)).toBe(true);
  });

  it('detects checkmate as a loss for the side to move', () => {
    // Black general in the palace corner, one chariot on its row, one guarding the row below.
    const s = empty();
    s.board[at(0, 0)] = R;
    s.board[at(1, 8)] = R;
    s.turn = -1;
    expect(inCheck(s.board, -1)).toBe(true);
    expect(legalMoves(s)).toEqual([]);
    const r = result(s);
    expect(r.over).toBe(true);
    if (r.over) expect(r.winner).toBe(1);
  });

  it('the computer finds a winning capture and a mate in one', () => {
    const s = empty();
    s.board[at(5, 0)] = R;
    s.board[at(5, 8)] = -R;
    expect(bestMove(s, 2, 500)).toEqual({ from: at(5, 0), to: at(5, 8) });
    const m = empty();
    m.board[at(1, 8)] = R;
    m.board[at(5, 0)] = R;
    const mv = bestMove(m, 3, 800)!;
    const after = play(m, mv);
    expect(result(after).over).toBe(true);
  });

  it('plays legal moves from the opening on every level', () => {
    const random = createRng('x').next;
    let s = initial();
    for (let k = 0; k < 8; k++) {
      const m = chooseMove(s, (['easy', 'normal', 'hard'] as const)[k % 3], random)!;
      expect(legalMoves(s)).toContainEqual(m);
      s = play(s, m);
    }
    expect(pseudoMoves(s.board, s.turn).length).toBeGreaterThan(0);
  });

  it('has a full definition', () => {
    expect(game.multiplayer).toBe('local-multiplayer');
    expect(game.achievements?.length).toBeGreaterThanOrEqual(4);
  });
});
