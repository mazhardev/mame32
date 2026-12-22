import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import type { Card, Suit } from '../_shared/cards/deck';
import { chooseCard, chooseTrump, handOver, legal, nameTrump, newHand, playCard, scoreHand, teamTricks } from './engine';
import type { CPState } from './engine';
import { game } from './definition';

const c = (rank: number, suit: Suit): Card => ({ id: `${suit}-${rank}`, rank, suit, faceUp: true });

describe('court piece', () => {
  it('deals five cards first and the rest after trumps are named', () => {
    const s = newHand(2, createRng('d').next);
    expect(s.hands.map((h) => h.length)).toEqual([5, 5, 5, 5]);
    const t = nameTrump(s, 'hearts');
    expect(t.hands.map((h) => h.length)).toEqual([13, 13, 13, 13]);
    expect(t.leader).toBe(2);
    expect(nameTrump(t, 'clubs')).toBe(t);
  });

  it('names the longest suit as trumps', () => {
    expect(chooseTrump([c(2, 'clubs'), c(5, 'clubs'), c(9, 'clubs'), c(1, 'hearts'), c(13, 'spades')])).toBe('clubs');
  });

  it('must follow suit, and a trump beats the suit led', () => {
    let s: CPState = { ...newHand(0, createRng('f').next), trump: 'spades', rest: [[], [], [], []] };
    s.hands = [[c(5, 'hearts'), c(2, 'clubs')], [c(1, 'hearts'), c(3, 'clubs')], [c(9, 'diamonds'), c(2, 'spades')], [c(7, 'hearts'), c(4, 'clubs')]];
    s.leader = 0;
    s = playCard(s, c(5, 'hearts')).state;
    expect(legal(s, 1).map((x) => x.id)).toEqual(['hearts-1']);
    s = playCard(s, c(1, 'hearts')).state;
    expect(legal(s, 2)).toHaveLength(2);
    s = playCard(s, c(2, 'spades')).state;
    const r = playCard(s, c(7, 'hearts'));
    expect(r.winner).toBe(2);
    expect(teamTricks(r.state, 0)).toBe(1);
  });

  it('ends the hand at seven unless a Court is on, and scores it', () => {
    const s = newHand(1, createRng('h').next);
    s.tricksWon = [4, 0, 3, 0];
    s.tricks = 7;
    expect(handOver(s)).toBe(false);
    s.tricksWon = [4, 1, 3, 0];
    s.tricks = 8;
    expect(handOver(s)).toBe(true);
    expect(scoreHand(s)).toEqual({ team: 0, points: 2, court: false });
    s.tricksWon = [7, 0, 6, 0];
    s.tricks = 13;
    expect(scoreHand(s)).toEqual({ team: 0, points: 3, court: true });
  });

  it('computer hands play out with legal cards', () => {
    const random = createRng('g').next;
    for (let g = 0; g < 12; g++) {
      let s = newHand(g % 4, random);
      s = nameTrump(s, chooseTrump(s.hands[s.caller]));
      while (!handOver(s)) {
        const card = chooseCard(s, (['easy', 'normal', 'hard'] as const)[g % 3], random);
        const seat = (s.leader + s.trick.length) % 4;
        expect(legal(s, seat).some((x) => x.id === card.id)).toBe(true);
        s = playCard(s, card).state;
      }
      expect(teamTricks(s, 0) + teamTricks(s, 1)).toBe(s.tricks);
    }
  });

  it('a thinking team beats a random team over many hands', () => {
    const random = createRng('teams').next;
    let smart = 0;
    for (let g = 0; g < 40; g++) {
      let s = newHand(g % 4, random);
      s = nameTrump(s, chooseTrump(s.hands[s.caller]));
      while (!handOver(s)) {
        const seat = (s.leader + s.trick.length) % 4;
        const opts = legal(s, seat);
        s = playCard(s, seat % 2 === 0 ? chooseCard(s, 'hard', random) : opts[Math.floor(random() * opts.length)]).state;
      }
      if (scoreHand(s).team === 0) smart++;
    }
    expect(smart).toBeGreaterThanOrEqual(26);
  });

  it('has a full definition', () => {
    expect(game.achievements).toHaveLength(5);
  });
});
