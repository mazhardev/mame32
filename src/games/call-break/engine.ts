import type { Card } from '../_shared/cards/deck';
import { dealHands, high, trickWinner, unseenHigher } from '../_shared/cards/tricks';
import type { Play } from '../_shared/cards/tricks';

/**
 * Call Break, the trick-taking game of Nepal, India and Bangladesh. Four
 * players, every one for themselves, spades always trump. Each player calls
 * how many tricks they will take; making the call scores it, missing it costs
 * it. Players must follow suit and beat the trick if they can, and must trump
 * when out of the suit led.
 */
export type Level = 'easy' | 'normal' | 'hard';
export const ROUNDS = 5;
export const MAX_BID = 8;

export interface CBState {
  hands: Card[][];
  bids: (number | null)[];
  trick: Play[];
  leader: number;
  tricksWon: number[];
  played: Card[];
  tricks: number;
}

export function newRound(leader: number, rand: () => number = Math.random): CBState {
  return { hands: dealHands(rand), bids: [null, null, null, null], trick: [], leader, tricksWon: [0, 0, 0, 0], played: [], tricks: 0 };
}

export const turnOf = (s: CBState) => (s.leader + s.trick.length) % 4;

/** Cards a seat may play under Call Break's follow, beat and trump rules. */
export function legalCards(hand: Card[], trick: Play[]): Card[] {
  if (!trick.length) return hand;
  const led = trick[0].card.suit;
  const best = trickWinner(trick, 'spades').card;
  const follow = hand.filter((c) => c.suit === led);
  if (follow.length) {
    // Once someone has trumped a side suit, no card of that suit can win.
    if (best.suit === 'spades' && led !== 'spades') return follow;
    const higher = follow.filter((c) => high(c) > high(best));
    return higher.length ? higher : follow;
  }
  const spades = hand.filter((c) => c.suit === 'spades');
  if (!spades.length) return hand;
  if (best.suit !== 'spades') return spades;
  const over = spades.filter((c) => high(c) > high(best));
  return over.length ? over : hand;
}

export const legal = (s: CBState, seat: number) => legalCards(s.hands[seat], s.trick);

export function playCard(s: CBState, card: Card): { state: CBState; winner: number | null } {
  const seat = turnOf(s);
  const hands = s.hands.map((h, i) => (i === seat ? h.filter((c) => c.id !== card.id) : h));
  const trick = [...s.trick, { seat, card }];
  if (trick.length < 4) return { state: { ...s, hands, trick }, winner: null };
  const w = trickWinner(trick, 'spades').seat;
  const tricksWon = [...s.tricksWon];
  tricksWon[w]++;
  return { state: { ...s, hands, trick: [], leader: w, tricksWon, played: [...s.played, ...trick.map((p) => p.card)], tricks: s.tricks + 1 }, winner: w };
}

/** Tricks a hand should take: top cards in side suits plus spade strength. */
export function suggestBid(hand: Card[]): number {
  let t = 0;
  const bySuit = (suit: string) => hand.filter((c) => c.suit === suit);
  for (const suit of ['clubs', 'diamonds', 'hearts']) {
    const cards = bySuit(suit);
    if (cards.some((c) => c.rank === 1)) t += cards.length <= 5 ? 1 : 0.6;
    if (cards.some((c) => c.rank === 13) && cards.length >= 2 && cards.length <= 4) t += 0.6;
    // Short side suits let spades trump in.
    if (cards.length <= 1) t += 0.5;
  }
  const spades = bySuit('spades');
  for (const c of spades) if (high(c) >= 11) t += high(c) === 14 ? 1 : high(c) === 13 ? 0.85 : high(c) === 12 ? 0.6 : 0.35;
  t += Math.max(0, spades.length - 3) * 0.7;
  return Math.max(1, Math.min(MAX_BID, Math.round(t)));
}

export function computerBid(hand: Card[], level: Level, rand: () => number): number {
  const b = suggestBid(hand);
  if (level === 'easy') return Math.max(1, Math.min(MAX_BID, b + Math.floor(rand() * 3) - 1));
  return b;
}

/** Round score in tenths: the bid plus 0.1 per extra trick if made, minus the bid if not. */
export function roundPoints(bid: number, took: number): number {
  return took >= bid ? bid * 10 + (took - bid) : -bid * 10;
}

export const showPoints = (tenths: number) => (tenths / 10).toFixed(1);

export function chooseCard(s: CBState, level: Level, rand: () => number = Math.random): Card {
  const seat = turnOf(s);
  const options = legal(s, seat);
  if (options.length === 1 || level === 'easy') return options[Math.floor(rand() * options.length)];
  const hand = s.hands[seat];
  const byHigh = [...options].sort((a, b) => high(a) - high(b) || (a.suit === 'spades' ? 1 : 0) - (b.suit === 'spades' ? 1 : 0));
  const need = (s.bids[seat] ?? 0) - s.tricksWon[seat];
  const sure = (c: Card) => unseenHigher(c, s.played, hand) === 0;
  const lowest = (cards: Card[]) => {
    const side = cards.filter((c) => c.suit !== 'spades');
    return (side.length ? side : cards)[0];
  };

  if (!s.trick.length) {
    const sideWinner = byHigh.filter((c) => c.suit !== 'spades' && sure(c)).pop();
    if (sideWinner && (need > 0 || level === 'normal')) return sideWinner;
    if (level === 'hard' && need > 0) {
      // Draw trumps with the top spade when holding plenty of them.
      const spades = byHigh.filter((c) => c.suit === 'spades');
      if (spades.length >= 4 && sure(spades[spades.length - 1])) return spades[spades.length - 1];
    }
    // Lead low from the shortest side suit, to get out of it and trump later.
    const sideSuits = ['clubs', 'diamonds', 'hearts'].map((suit) => byHigh.filter((c) => c.suit === suit)).filter((g) => g.length);
    if (level === 'hard' && sideSuits.length) return sideSuits.sort((a, b) => a.length - b.length)[0][0];
    return lowest(byHigh);
  }

  const last = s.trick.length === 3;
  const beats = (c: Card) => trickWinner([...s.trick, { seat, card: c }], 'spades').seat === seat;
  const winners = byHigh.filter(beats);
  if (!winners.length) return lowest(byHigh);
  if (need <= 0 && level === 'hard') {
    // Bid made: take extras only cheaply, keep big cards to block others.
    const cheap = winners.filter((c) => c.suit !== 'spades' && high(c) <= 11);
    return cheap.length ? cheap[0] : lowest(byHigh.filter((c) => !beats(c)).length ? byHigh.filter((c) => !beats(c)) : byHigh);
  }
  if (last) return winners[0];
  const sureWinners = winners.filter((c) => (c.suit === 'spades' ? sure(c) || s.trick[0].card.suit !== 'spades' : sure(c)));
  if (sureWinners.length) return sureWinners[0];
  return s.trick.length === 2 ? winners[0] : winners[winners.length - 1];
}
