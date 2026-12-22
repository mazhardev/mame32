import type { DifficultySetting } from '@/types';
import { SUITS, buildDeck, shuffleDeck } from '../_shared/cards/deck';
import type { Card, Suit } from '../_shared/cards/deck';
import { high, legalPlays, sortHand, trickWinner, unseenHigher } from '../_shared/cards/tricks';
import type { Play } from '../_shared/cards/tricks';

/**
 * Court Piece (Rang): four players in two partnerships, you (0) and North
 * (2) against West (1) and East (3). The caller sees five cards and names
 * trumps, then the rest are dealt. The first team to seven tricks wins the
 * hand; a team that wins the first seven may play on for a Court, all
 * thirteen tricks.
 */
export const teamOf = (seat: number) => seat % 2;
export const TARGET = 5;

export interface CPState {
  hands: Card[][];
  /** Cards still to be dealt once trumps are named. */
  rest: Card[][];
  caller: number;
  trump: Suit | null;
  trick: Play[];
  leader: number;
  tricksWon: number[];
  played: Card[];
  tricks: number;
}

export function newHand(caller: number, random: () => number = Math.random): CPState {
  const d = shuffleDeck(buildDeck(1, true), random);
  const hands = [0, 1, 2, 3].map((p) => sortHand(d.slice(p * 13, p * 13 + 5)));
  const rest = [0, 1, 2, 3].map((p) => d.slice(p * 13 + 5, p * 13 + 13));
  return { hands, rest, caller, trump: null, trick: [], leader: caller, tricksWon: [0, 0, 0, 0], played: [], tricks: 0 };
}

/** The caller names trumps and everyone gets the rest of their cards. */
export function nameTrump(s: CPState, trump: Suit): CPState {
  if (s.trump) return s;
  return { ...s, trump, hands: s.hands.map((h, p) => sortHand([...h, ...s.rest[p]])), rest: [[], [], [], []] };
}

/** The suit a caller with these five cards should name: length first, then high cards. */
export function chooseTrump(five: Card[]): Suit {
  let best: Suit = 'spades';
  let bestV = -1;
  for (const suit of SUITS) {
    const cards = five.filter((c) => c.suit === suit);
    const v = cards.length * 10 + cards.reduce((n, c) => n + high(c), 0) / 3;
    if (v > bestV) {
      bestV = v;
      best = suit;
    }
  }
  return best;
}

export const turnOf = (s: CPState) => (s.leader + s.trick.length) % 4;
export const teamTricks = (s: CPState, team: number) => s.tricksWon[team] + s.tricksWon[team + 2];

export function legal(s: CPState, seat: number): Card[] {
  return legalPlays(s.hands[seat], s.trick, { locked: null, broken: true });
}

/** The hand is over: a team has seven while the other has some, or all thirteen are played. */
export function handOver(s: CPState): boolean {
  const a = teamTricks(s, 0);
  const b = teamTricks(s, 1);
  return s.tricks === 13 || (a >= 7 && b > 0) || (b >= 7 && a > 0);
}

export function playCard(s: CPState, card: Card): { state: CPState; winner: number | null } {
  const seat = turnOf(s);
  if (!s.trump || !legal(s, seat).some((c) => c.id === card.id)) return { state: s, winner: null };
  const hands = s.hands.map((h, i) => (i === seat ? h.filter((c) => c.id !== card.id) : h));
  const trick = [...s.trick, { seat, card }];
  if (trick.length < 4) return { state: { ...s, hands, trick }, winner: null };
  const w = trickWinner(trick, s.trump).seat;
  const tricksWon = [...s.tricksWon];
  tricksWon[w]++;
  return { state: { ...s, hands, trick: [], leader: w, tricksWon, played: [...s.played, ...trick.map((p) => p.card)], tricks: s.tricks + 1 }, winner: w };
}

export interface HandScore {
  team: 0 | 1;
  points: number;
  court: boolean;
}

/** One point for the hand; two if the callers lost it; three for a Court. */
export function scoreHand(s: CPState): HandScore {
  const team: 0 | 1 = teamTricks(s, 0) > teamTricks(s, 1) ? 0 : 1;
  const court = teamTricks(s, team) === 13;
  const points = court ? 3 : team !== teamOf(s.caller) ? 2 : 1;
  return { team, points, court };
}

/** A computer card: lead sure winners, help a winning partner, trump in when it pays. */
export function chooseCard(s: CPState, level: DifficultySetting, random: () => number = Math.random): Card {
  const seat = turnOf(s);
  const trump = s.trump!;
  const options = legal(s, seat);
  if (options.length === 1 || (level === 'easy' && random() < 0.6)) return options[Math.floor(random() * options.length)];
  const hand = s.hands[seat];
  const byHigh = [...options].sort((a, b) => high(a) - high(b));
  const team = teamOf(seat);
  const sure = (c: Card) => unseenHigher(c, s.played, hand) === 0;

  if (!s.trick.length) {
    const winner = byHigh.filter((c) => c.suit !== trump && sure(c)).pop();
    if (winner) return winner;
    // Draw trumps out when holding the top one.
    const topTrump = byHigh.filter((c) => c.suit === trump && sure(c)).pop();
    if (topTrump && level === 'hard' && trumpsOut(s, hand) > 0) return topTrump;
    const nonTrump = byHigh.filter((c) => c.suit !== trump);
    return (nonTrump.length ? nonTrump : byHigh)[0];
  }

  const best = trickWinner(s.trick, trump);
  const partnerWinning = teamOf(best.seat) === team;
  const last = s.trick.length === 3;
  const beats = (c: Card) => trickWinner([...s.trick, { seat, card: c }], trump).seat === seat;
  const winners = byHigh.filter(beats);
  const safePartner = partnerWinning && (last || (best.card.suit === trump ? true : unseenHigher(best.card, s.played, hand) === 0 || high(best.card) >= 13));
  if (safePartner) {
    const losing = byHigh.filter((c) => !beats(c));
    const pool = losing.length ? losing : byHigh;
    const nonTrump = pool.filter((c) => c.suit !== trump);
    return (nonTrump.length ? nonTrump : pool)[0];
  }
  if (winners.length) {
    // Win as cheaply as possible, unless a later player could still overtake.
    if (last) return winners[0];
    const top = winners[winners.length - 1];
    return top.suit === trump ? winners[0] : top;
  }
  const nonTrump = byHigh.filter((c) => c.suit !== trump);
  return (nonTrump.length ? nonTrump : byHigh)[0];
}

/** Trumps not yet seen by this player. */
function trumpsOut(s: CPState, hand: Card[]): number {
  const trump = s.trump!;
  const seen = s.played.filter((c) => c.suit === trump).length + hand.filter((c) => c.suit === trump).length + s.trick.filter((p) => p.card.suit === trump).length;
  return 13 - seen;
}
