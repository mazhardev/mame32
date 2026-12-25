import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { OFF, PIECES, ROLL_ODDS, SAFE, applyMove, chooseMove, initial, legalMoves, pass, rollDice, square } from './engine';
import type { Level, UrState } from './engine';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const withPos = (a: number[], b: number[], turn: 0 | 1 = 0): UrState => ({
  pos: [a.concat(new Array(PIECES - a.length).fill(0)), b.concat(new Array(PIECES - b.length).fill(0))],
  turn,
  winner: null,
});

describe('royal game of ur', () => {
  it('rolls four two-sided dice with the right odds', () => {
    expect(ROLL_ODDS.reduce((a, b) => a + b)).toBeCloseTo(1, 10);
    const r = rng('dice');
    const counts = [0, 0, 0, 0, 0];
    for (let k = 0; k < 8000; k++) counts[rollDice(r).total]++;
    expect(counts[2] / 8000).toBeGreaterThan(0.33);
    expect(counts[2] / 8000).toBeLessThan(0.42);
    expect(counts[0] / 8000).toBeLessThan(0.09);
  });

  it('maps every route square onto the board with shared squares in the middle', () => {
    expect(square(0, 1)).toEqual([2, 3]);
    expect(square(1, 1)).toEqual([0, 3]);
    expect(square(0, 8)).toEqual(square(1, 8));
    expect(square(0, 8)).toEqual([1, 3]);
    expect(square(0, 14)).toEqual([2, 6]);
    expect(square(0, 0)).toBeNull();
    expect(square(0, OFF)).toBeNull();
    const seen = new Set<string>();
    for (let p = 1; p < OFF; p++) seen.add(square(0, p)!.join(','));
    expect(seen.size).toBe(14);
  });

  it('offers one waiting piece, never lands on your own piece, and needs an exact roll off', () => {
    const s = initial(0);
    expect(legalMoves(s, 2)).toEqual([0]);
    expect(legalMoves(s, 0)).toEqual([]);
    const t = withPos([3, 5], []);
    expect(legalMoves(t, 2)).not.toContain(0);
    const u = withPos([13, 14], []);
    expect(legalMoves(u, 2)).toEqual([0, 2]);
    expect(legalMoves(u, 1)).toEqual([1, 2]);
  });

  it('captures in the middle row but not on the middle rosette', () => {
    const s = withPos([4], [6]);
    const r = applyMove(s, 0, 2);
    expect(r.captured).toBe(true);
    expect(r.state.pos[1][0]).toBe(0);
    expect(r.state.turn).toBe(1);
    const safe = withPos([6], [SAFE]);
    expect(legalMoves(safe, 2)).not.toContain(0);
    // Own lanes are separate: no capture there.
    const lanes = withPos([1], [3]);
    expect(applyMove(lanes, 0, 2).captured).toBe(false);
  });

  it('a rosette gives another turn and bearing all seven off wins', () => {
    const s = withPos([2], []);
    const r = applyMove(s, 0, 2);
    expect(r.rosette).toBe(true);
    expect(r.state.turn).toBe(0);
    const end = withPos([OFF, OFF, OFF, OFF, OFF, OFF, 12], [1]);
    const w = applyMove(end, 6, 3);
    expect(w.state.winner).toBe(0);
    expect(pass(withPos([], [])).turn).toBe(1);
  });

  it('computer players finish whole games with legal moves, and hard beats easy', () => {
    const play = (levels: [Level, Level], seed: string) => {
      const r = rng(seed);
      let s = initial(0);
      for (let k = 0; k < 2000 && s.winner === null; k++) {
        const roll = rollDice(r).total;
        const m = chooseMove(s, roll, levels[s.turn], r);
        if (m === null) {
          expect(legalMoves(s, roll)).toEqual([]);
          s = pass(s);
          continue;
        }
        expect(legalMoves(s, roll)).toContain(m);
        s = applyMove(s, m, roll).state;
      }
      expect(s.winner).not.toBeNull();
      return s.winner;
    };
    let hardWins = 0;
    for (let k = 0; k < 30; k++) if (play(k % 2 ? ['hard', 'easy'] : ['easy', 'hard'], `g${k}`) === (k % 2 ? 0 : 1)) hardWins++;
    expect(hardWins).toBeGreaterThanOrEqual(20);
    play(['normal', 'normal'], 'nn');
    expect(game.achievements?.length).toBe(5);
  });
});
