import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import type { Card, Suit } from '../_shared/cards/deck';
import { challenge, choosePlay, deal, play, settle, shouldCall, wasLie } from './engine';
import type { CheatState } from './engine';
import { game } from './definition';

const c = (rank: number, suit: Suit): Card => ({ id: `${suit}-${rank}`, rank, suit, faceUp: true });

describe('cheat', () => {
  it('deals the whole deck evenly', () => {
    const s = deal(4, createRng('d').next);
    expect(s.hands.map((h) => h.length)).toEqual([13, 13, 13, 13]);
  });

  it('plays face down, moves the rank on and passes the turn', () => {
    const s = deal(4, createRng('p').next);
    const ids = s.hands[0].slice(0, 2).map((x) => x.id);
    const t = play(s, 0, ids);
    expect(t.pile).toHaveLength(2);
    expect(t.rank).toBe(2);
    expect(t.turn).toBe(1);
    expect(t.hands[0]).toHaveLength(11);
    expect(play(t, 0, ids)).toBe(t);
    expect(play(s, 0, s.hands[0].slice(0, 5).map((x) => x.id))).toBe(s);
  });

  it('the liar or the wrong caller takes the pile', () => {
    const base: CheatState = { hands: [[c(1, 'spades'), c(9, 'clubs')], [c(4, 'hearts')], [], []], pile: [], rank: 1, turn: 0, last: null, winner: -1 };
    const honest = play(base, 0, ['spades-1']);
    expect(wasLie(honest.last!)).toBe(false);
    const r1 = challenge(honest, 1);
    expect(r1.loser).toBe(1);
    expect(r1.state.hands[1]).toHaveLength(2);
    const lie = play(base, 0, ['clubs-9']);
    const r2 = challenge(lie, 1);
    expect(r2.lie).toBe(true);
    expect(r2.loser).toBe(0);
    expect(r2.state.pile).toEqual([]);
  });

  it('emptying your hand wins once the play stands', () => {
    const s: CheatState = { hands: [[c(1, 'spades')], [c(4, 'hearts')], [c(5, 'hearts')], [c(6, 'hearts')]], pile: [], rank: 1, turn: 0, last: null, winner: -1 };
    const t = settle(play(s, 0, ['spades-1']));
    expect(t.winner).toBe(0);
  });

  it('the computer tells the truth when it can and calls impossible claims', () => {
    const random = createRng('ai').next;
    const hand = [c(3, 'spades'), c(3, 'hearts'), c(9, 'clubs'), c(12, 'clubs')];
    expect(choosePlay(hand, 3, 'normal', random).sort()).toEqual(['hearts-3', 'spades-3']);
    const lie = choosePlay(hand, 5, 'normal', random);
    expect(lie).toHaveLength(1);
    expect(lie[0]).toBe('spades-3');
    const s: CheatState = {
      hands: [[c(7, 'spades'), c(7, 'hearts')], [c(7, 'clubs'), c(7, 'diamonds'), c(2, 'clubs')], [], []],
      pile: [c(1, 'clubs'), c(1, 'hearts'), c(1, 'spades')],
      rank: 8,
      turn: 2,
      last: { player: 0, rank: 7, cards: [c(1, 'clubs'), c(1, 'hearts'), c(1, 'spades')] },
      winner: -1,
    };
    expect(shouldCall(s, 1, 'normal', random)).toBe(true);
  });

  it('computer games end with a winner', () => {
    const random = createRng('games').next;
    for (let g = 0; g < 10; g++) {
      let s = deal(4, random);
      let steps = 0;
      while (s.winner < 0 && steps++ < 3000) {
        s = play(s, s.turn, choosePlay(s.hands[s.turn], s.rank, (['easy', 'normal', 'hard'] as const)[g % 3], random));
        const claimant = s.last!.player;
        let caller = -1;
        for (let k = 1; k < 4 && caller < 0; k++) {
          const p = (claimant + k) % 4;
          if (shouldCall(s, p, 'normal', random)) caller = p;
        }
        if (caller >= 0) {
          const claim = s.last!;
          const r = challenge(s, caller);
          s = r.lie ? r.state : settle({ ...r.state, last: claim });
        } else s = settle(s);
      }
      expect(s.winner).toBeGreaterThanOrEqual(0);
      expect(s.hands[s.winner]).toHaveLength(0);
    }
  });

  it('has a full definition', () => {
    expect(game.achievements).toHaveLength(5);
  });
});
