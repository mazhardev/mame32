import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import type { Card, Suit } from '../_shared/cards/deck';
import { ROUNDS, chooseCard, computerBid, legal, legalCards, newRound, playCard, roundPoints, showPoints, suggestBid, turnOf } from './engine';
import type { CBState, Level } from './engine';
import { game } from './definition';

const card = (suit: Suit, rank: number): Card => ({ id: `${suit}-${rank}`, suit, rank, faceUp: true });

describe('call break', () => {
  it('makes players beat the trick when they can follow suit', () => {
    const hand = [card('hearts', 4), card('hearts', 12), card('hearts', 1), card('spades', 2)];
    const trick = [{ seat: 1, card: card('hearts', 10) }];
    expect(legalCards(hand, trick).map((c) => c.id).sort()).toEqual(['hearts-1', 'hearts-12']);
    // Unable to beat: any card of the suit.
    const low = [card('hearts', 4), card('hearts', 5), card('clubs', 9)];
    expect(legalCards(low, trick).map((c) => c.id).sort()).toEqual(['hearts-4', 'hearts-5']);
  });

  it('makes players trump when void, and overtrump when they can', () => {
    const hand = [card('clubs', 3), card('spades', 5), card('spades', 11)];
    expect(legalCards(hand, [{ seat: 0, card: card('hearts', 9) }]).every((c) => c.suit === 'spades')).toBe(true);
    const trumped = [
      { seat: 0, card: card('hearts', 9) },
      { seat: 1, card: card('spades', 8) },
    ];
    expect(legalCards(hand, trumped).map((c) => c.id)).toEqual(['spades-11']);
    // Cannot overtrump: anything goes.
    const weak = [card('clubs', 3), card('spades', 5)];
    expect(legalCards(weak, trumped).length).toBe(2);
    // Following a trumped suit: any card of that suit.
    const follow = [card('hearts', 2), card('hearts', 13)];
    expect(legalCards(follow, trumped).length).toBe(2);
  });

  it('scores the call: made bids earn a tenth per extra trick, missed bids cost the bid', () => {
    expect(roundPoints(3, 3)).toBe(30);
    expect(roundPoints(3, 5)).toBe(32);
    expect(roundPoints(4, 2)).toBe(-40);
    expect(showPoints(32)).toBe('3.2');
    expect(showPoints(-40)).toBe('-4.0');
  });

  it('bids between one and eight', () => {
    for (let i = 0; i < 40; i++) {
      const s = newRound(0, createRng(`bid${i}`).next);
      for (const h of s.hands) {
        const b = suggestBid(h);
        expect(b).toBeGreaterThanOrEqual(1);
        expect(b).toBeLessThanOrEqual(8);
      }
    }
  });

  it('plays legal full rounds at every level, and smarter players score more', () => {
    const totals: Record<Level, number> = { easy: 0, normal: 0, hard: 0 };
    for (let g = 0; g < 60; g++) {
      const r = createRng(`round${g}`).next;
      // Seat 0 plays the level under test; the others play Normal.
      for (const level of ['easy', 'hard'] as Level[]) {
        let s: CBState = newRound(g % 4, createRng(`deal${g}`).next);
        s = { ...s, bids: s.hands.map((h, i) => computerBid(h, i === 0 ? level : 'normal', r)) };
        while (s.tricks < 13) {
          const seat = turnOf(s);
          const c = chooseCard(s, seat === 0 ? level : 'normal', r);
          expect(legal(s, seat).map((x) => x.id)).toContain(c.id);
          s = playCard(s, c).state;
        }
        expect(s.tricksWon.reduce((a, b) => a + b, 0)).toBe(13);
        totals[level] += roundPoints(s.bids[0] as number, s.tricksWon[0]);
      }
    }
    expect(totals.hard).toBeGreaterThan(totals.easy);
    expect(ROUNDS).toBe(5);
    expect(game.achievements?.length).toBe(5);
  });
});
