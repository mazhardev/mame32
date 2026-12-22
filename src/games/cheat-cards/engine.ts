import type { DifficultySetting } from '@/types';
import { buildDeck, shuffleDeck } from '../_shared/cards/deck';
import type { Card } from '../_shared/cards/deck';

/**
 * Cheat (also called Bluff or I Doubt It) for four players. Players take
 * turns putting one to four cards face down, claiming they are the next rank
 * in order (Aces, then 2s, up to Kings and round again). Anyone may call
 * "Cheat!": if the claim was false the player takes the whole pile, if it was
 * true the caller does. The first player to empty their hand wins.
 */
export interface Claim {
  player: number;
  rank: number;
  cards: Card[];
}

export interface CheatState {
  hands: Card[][];
  pile: Card[];
  /** The rank the next play must claim. */
  rank: number;
  turn: number;
  last: Claim | null;
  winner: number;
}

export const sortHand = (h: Card[]) => [...h].sort((a, b) => a.rank - b.rank || a.suit.localeCompare(b.suit));

export function deal(players: number, random: () => number): CheatState {
  const deck = shuffleDeck(buildDeck(1, true), random);
  const hands = Array.from({ length: players }, (_, p) => sortHand(deck.filter((_, i) => i % players === p)));
  return { hands, pile: [], rank: 1, turn: 0, last: null, winner: -1 };
}

const nextRank = (r: number) => (r % 13) + 1;
export const nextPlayer = (s: CheatState, from: number) => (from + 1) % s.hands.length;

export function play(s: CheatState, player: number, ids: string[]): CheatState {
  if (s.winner >= 0 || player !== s.turn || ids.length < 1 || ids.length > 4) return s;
  const cards = s.hands[player].filter((c) => ids.includes(c.id));
  if (cards.length !== ids.length) return s;
  const hands = s.hands.map((h, p) => (p === player ? h.filter((c) => !ids.includes(c.id)) : h));
  return { ...s, hands, pile: [...s.pile, ...cards], last: { player, rank: s.rank, cards }, rank: nextRank(s.rank), turn: nextPlayer(s, player) };
}

export const wasLie = (claim: Claim) => claim.cards.some((c) => c.rank !== claim.rank);

/** Someone calls the last claim. The loser takes the pile. */
export function challenge(s: CheatState, caller: number): { state: CheatState; lie: boolean; loser: number } {
  const claim = s.last!;
  const lie = wasLie(claim);
  const loser = lie ? claim.player : caller;
  const hands = s.hands.map((h, p) => (p === loser ? sortHand([...h, ...s.pile]) : h));
  return { state: { ...s, hands, pile: [], last: null }, lie, loser };
}

/** Nobody called: a player who emptied their hand has won. */
export function settle(s: CheatState): CheatState {
  const p = s.last?.player ?? -1;
  if (p >= 0 && s.hands[p].length === 0) return { ...s, winner: p };
  return s;
}

/* ------------------------------------------------------------ computer */

/** The computer's cards for this turn: the truth if it can, else a small bluff. */
export function choosePlay(hand: Card[], rank: number, difficulty: DifficultySetting, random: () => number): string[] {
  const real = hand.filter((c) => c.rank === rank);
  if (real.length) {
    const ids = real.map((c) => c.id);
    // A sly player sometimes slips an extra card in with the truth.
    if (difficulty === 'hard' && real.length < 4 && hand.length > real.length + 2 && random() < 0.25) {
      const extra = farthest(hand.filter((c) => c.rank !== rank), rank);
      if (extra) ids.push(extra.id);
    }
    return ids;
  }
  const lie = difficulty === 'easy' ? hand[Math.floor(random() * hand.length)] : farthest(hand, rank)!;
  return [lie.id];
}

/** The card whose rank comes up last in the order, so it is least useful soon. */
function farthest(cards: Card[], rank: number): Card | undefined {
  const dist = (c: Card) => (c.rank - rank + 13) % 13;
  return cards.reduce<Card | undefined>((best, c) => (!best || dist(c) > dist(best) ? c : best), undefined);
}

/** Whether a computer player calls "Cheat!" on the last claim. */
export function shouldCall(s: CheatState, me: number, difficulty: DifficultySetting, random: () => number): boolean {
  const claim = s.last;
  if (!claim || claim.player === me) return false;
  const mine = s.hands[me].filter((c) => c.rank === claim.rank).length;
  if (mine + claim.cards.length > 4) return difficulty === 'easy' ? random() < 0.7 : true;
  if (s.hands[claim.player].length === 0) return difficulty === 'easy' ? random() < 0.5 : true;
  if (difficulty === 'easy') return random() < 0.12;
  const base = [0, 0.08, 0.18, 0.35, 0.6][claim.cards.length] + mine * 0.12;
  const risk = Math.min(0.5, s.pile.length / 40);
  const sharp = difficulty === 'hard' ? 1.1 : 0.85;
  return random() < (base - risk * 0.5) * sharp;
}
