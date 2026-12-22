import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import type { Card, Suit } from '../_shared/cards/deck';
import { apply, attack, attackOptions, canBeat, chooseMove, deal, defend, endBout, take, toAct } from './engine';
import type { DurakState } from './engine';
import { game } from './definition';

const c = (rank: number, suit: Suit): Card => ({ id: `${suit}-${rank}`, rank, suit, faceUp: true });

function position(): DurakState {
  return {
    hands: [
      [c(7, 'clubs'), c(9, 'clubs'), c(7, 'hearts'), c(12, 'spades')],
      [c(10, 'clubs'), c(8, 'spades'), c(6, 'diamonds'), c(1, 'spades')],
    ],
    stock: [c(11, 'hearts'), c(13, 'diamonds')],
    trump: 'spades',
    trumpCard: c(13, 'diamonds'),
    attacker: 0,
    table: [],
    taking: false,
    discarded: 0,
    winner: -1,
  };
}

describe('durak', () => {
  it('deals a 36-card game with six cards each', () => {
    const s = deal(createRng('d').next);
    expect(s.hands[0]).toHaveLength(6);
    expect(s.hands[1]).toHaveLength(6);
    expect(s.stock).toHaveLength(24);
    expect(s.stock[s.stock.length - 1]).toBe(s.trumpCard);
    expect([...s.hands[0], ...s.hands[1], ...s.stock].every((x) => x.rank === 1 || x.rank >= 6)).toBe(true);
  });

  it('beats with a higher card of the suit or any trump', () => {
    expect(canBeat(c(7, 'clubs'), c(10, 'clubs'), 'spades')).toBe(true);
    expect(canBeat(c(7, 'clubs'), c(6, 'clubs'), 'spades')).toBe(false);
    expect(canBeat(c(1, 'clubs'), c(6, 'spades'), 'spades')).toBe(true);
    expect(canBeat(c(9, 'spades'), c(8, 'spades'), 'spades')).toBe(false);
    expect(canBeat(c(9, 'spades'), c(1, 'spades'), 'spades')).toBe(true);
    expect(canBeat(c(9, 'hearts'), c(10, 'clubs'), 'spades')).toBe(false);
  });

  it('lets the attacker add only ranks already on the table', () => {
    let s = attack(position(), 'clubs-7');
    expect(toAct(s)).toBe(1);
    s = defend(s, 0, 'clubs-10');
    expect(toAct(s)).toBe(0);
    expect(attackOptions(s).map((x) => x.id).sort()).toEqual(['hearts-7']);
    expect(attack(s, 'clubs-9')).toBe(s);
  });

  it('a beaten bout is discarded and the defender attacks next', () => {
    let s = attack(position(), 'clubs-7');
    s = defend(s, 0, 'clubs-10');
    s = endBout(s);
    expect(s.discarded).toBe(2);
    expect(s.attacker).toBe(1);
    expect(s.hands[0]).toHaveLength(5);
    expect(s.hands[1]).toHaveLength(3);
  });

  it('a defender who takes picks up every card and attacks again later', () => {
    let s = attack(position(), 'clubs-7');
    s = take(s);
    expect(toAct(s)).toBe(0);
    s = attack(s, 'hearts-7');
    s = endBout(s);
    expect(s.attacker).toBe(0);
    expect(s.hands[1].map((x) => x.id)).toEqual(expect.arrayContaining(['clubs-7', 'hearts-7']));
  });

  it('the player who runs out with an empty stock wins', () => {
    const s = position();
    s.stock = [];
    s.hands[0] = [c(7, 'clubs')];
    let t = attack(s, 'clubs-7');
    t = defend(t, 0, 'clubs-10');
    t = endBout(t);
    expect(t.winner).toBe(0);
  });

  it('computer games end and every move is legal', () => {
    const random = createRng('g').next;
    for (let g = 0; g < 30; g++) {
      let s = deal(random);
      let steps = 0;
      while (s.winner < 0 && steps++ < 2000) {
        const m = chooseMove(s, (['easy', 'normal', 'hard'] as const)[g % 3], random);
        const next = apply(s, m);
        expect(next, JSON.stringify(m)).not.toBe(s);
        s = next;
      }
      expect(s.winner).toBeGreaterThanOrEqual(0);
    }
  });

  it('has a full definition', () => {
    expect(game.achievements?.length).toBeGreaterThanOrEqual(4);
  });
});
