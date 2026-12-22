import type { DifficultySetting } from '@/types';
import { buildDeck, shuffleDeck } from '../_shared/cards/deck';
import type { Card, Suit } from '../_shared/cards/deck';

/**
 * Durak for two players with a 36-card deck (6 to Ace). The bottom card of
 * the stock shows the trump suit. The attacker leads, the defender must beat
 * every card or take them all, and the attacker may add cards whose rank is
 * already on the table. The last player left holding cards is the durak.
 */
export interface Pair {
  attack: Card;
  defense: Card | null;
}

export interface DurakState {
  hands: [Card[], Card[]];
  stock: Card[];
  trump: Suit;
  /** The card under the stock that shows the trump suit. */
  trumpCard: Card;
  attacker: 0 | 1;
  table: Pair[];
  /** The defender has given up this bout and will take the cards. */
  taking: boolean;
  discarded: number;
  /** -1 while playing, 0 or 1 for the player who got rid of all cards, 2 for a draw. */
  winner: number;
}

export const power = (c: Card) => (c.rank === 1 ? 14 : c.rank);
export const MAX_ATTACKS = 6;

export function sortHand(h: Card[], trump: Suit): Card[] {
  const key = (c: Card) => (c.suit === trump ? 100 : ['clubs', 'diamonds', 'spades', 'hearts'].indexOf(c.suit) * 20) + power(c);
  return [...h].sort((a, b) => key(a) - key(b));
}

export function canBeat(attack: Card, defense: Card, trump: Suit): boolean {
  if (defense.suit === attack.suit) return power(defense) > power(attack);
  return defense.suit === trump && attack.suit !== trump;
}

export function deal(random: () => number): DurakState {
  const deck = shuffleDeck(
    buildDeck(1, true).filter((c) => c.rank === 1 || c.rank >= 6),
    random,
  );
  const trumpCard = deck[deck.length - 1];
  const trump = trumpCard.suit;
  const hands: [Card[], Card[]] = [sortHand(deck.slice(0, 6), trump), sortHand(deck.slice(6, 12), trump)];
  // The player with the lowest trump attacks first.
  const low = (h: Card[]) => Math.min(...h.filter((c) => c.suit === trump).map(power), 99);
  const attacker: 0 | 1 = low(hands[1]) < low(hands[0]) ? 1 : 0;
  return { hands, stock: deck.slice(12), trump, trumpCard, attacker, table: [], taking: false, discarded: 0, winner: -1 };
}

export const defender = (s: DurakState): 0 | 1 => (s.attacker === 0 ? 1 : 0);
export const uncovered = (s: DurakState) => s.table.filter((p) => !p.defense).length;

/** Who has to act now. */
export function toAct(s: DurakState): 0 | 1 {
  if (s.taking) return s.attacker;
  return uncovered(s) > 0 ? defender(s) : s.attacker;
}

function clone(s: DurakState): DurakState {
  return { ...s, hands: [s.hands[0].slice(), s.hands[1].slice()], stock: s.stock.slice(), table: s.table.map((p) => ({ ...p })) };
}

/** Cards the attacker may play now. */
export function attackOptions(s: DurakState): Card[] {
  const hand = s.hands[s.attacker];
  if (!s.table.length) return hand;
  const room = Math.min(MAX_ATTACKS - s.table.length, s.hands[defender(s)].length - uncovered(s));
  if (room <= 0) return [];
  const ranks = new Set(s.table.flatMap((p) => (p.defense ? [p.attack.rank, p.defense.rank] : [p.attack.rank])));
  return hand.filter((c) => ranks.has(c.rank));
}

export function attack(s: DurakState, id: string): DurakState {
  if (s.winner >= 0 || toAct(s) !== s.attacker) return s;
  const card = attackOptions(s).find((c) => c.id === id);
  if (!card) return s;
  const t = clone(s);
  t.hands[t.attacker] = t.hands[t.attacker].filter((c) => c.id !== id);
  t.table.push({ attack: card, defense: null });
  return t;
}

export function defend(s: DurakState, pairIndex: number, id: string): DurakState {
  const d = defender(s);
  if (s.winner >= 0 || s.taking || toAct(s) !== d) return s;
  const pair = s.table[pairIndex];
  const card = s.hands[d].find((c) => c.id === id);
  if (!pair || pair.defense || !card || !canBeat(pair.attack, card, s.trump)) return s;
  const t = clone(s);
  t.hands[d] = t.hands[d].filter((c) => c.id !== id);
  t.table[pairIndex].defense = card;
  return t;
}

/** The defender gives up: the attacker may still add cards, then the defender takes them all. */
export function take(s: DurakState): DurakState {
  if (s.winner >= 0 || s.taking || toAct(s) !== defender(s)) return s;
  return { ...clone(s), taking: true };
}

function drawUp(t: DurakState, p: 0 | 1) {
  while (t.hands[p].length < 6 && t.stock.length) t.hands[p].push(t.stock.shift()!);
  t.hands[p] = sortHand(t.hands[p], t.trump);
}

function checkEnd(t: DurakState) {
  if (t.stock.length) return;
  const a = t.hands[0].length === 0;
  const b = t.hands[1].length === 0;
  if (a && b) t.winner = 2;
  else if (a) t.winner = 0;
  else if (b) t.winner = 1;
}

/** The attacker stops: either the bout was beaten off, or the taker picks everything up. */
export function endBout(s: DurakState): DurakState {
  if (s.winner >= 0 || toAct(s) !== s.attacker || !s.table.length) return s;
  const t = clone(s);
  const d = defender(t);
  const att = t.attacker;
  if (t.taking) {
    t.hands[d] = sortHand([...t.hands[d], ...t.table.flatMap((p) => (p.defense ? [p.attack, p.defense] : [p.attack]))], t.trump);
  } else {
    t.discarded += t.table.length * 2;
  }
  const beaten = !t.taking;
  t.table = [];
  t.taking = false;
  drawUp(t, att);
  drawUp(t, d);
  if (beaten) t.attacker = d;
  checkEnd(t);
  return t;
}

/* ------------------------------------------------------------ computer */

export type Move = { kind: 'attack'; id: string } | { kind: 'defend'; pair: number; id: string } | { kind: 'take' } | { kind: 'end' };

const cheapest = (cards: Card[], trump: Suit) =>
  cards.reduce<Card | undefined>((best, c) => {
    if (!best) return c;
    const cost = (x: Card) => power(x) + (x.suit === trump ? 20 : 0);
    return cost(c) < cost(best) ? c : best;
  }, undefined);

export function chooseMove(s: DurakState, difficulty: DifficultySetting, random: () => number): Move {
  const me = toAct(s);
  const hand = s.hands[me];
  if (me === s.attacker) {
    const opts = attackOptions(s);
    if (!s.table.length) {
      const pick = difficulty === 'easy' && random() < 0.4 ? opts[Math.floor(random() * opts.length)] : cheapest(opts, s.trump)!;
      return { kind: 'attack', id: pick.id };
    }
    const late = s.stock.length === 0;
    const pool = opts.filter((c) => {
      if (s.taking) return c.suit !== s.trump && (power(c) <= 11 || late);
      if (difficulty === 'easy') return random() < 0.5;
      if (c.suit === s.trump) return late && difficulty === 'hard';
      return power(c) <= (late ? 14 : difficulty === 'hard' ? 11 : 10);
    });
    const pick = cheapest(pool, s.trump);
    return pick ? { kind: 'attack', id: pick.id } : { kind: 'end' };
  }
  // Defending: beat the first uncovered card as cheaply as possible.
  const i = s.table.findIndex((p) => !p.defense);
  const target = s.table[i].attack;
  const beaters = hand.filter((c) => canBeat(target, c, s.trump));
  if (!beaters.length) return { kind: 'take' };
  const pick = difficulty === 'easy' ? beaters[Math.floor(random() * beaters.length)] : cheapest(beaters, s.trump)!;
  if (difficulty !== 'easy' && pick.suit === s.trump && target.suit !== s.trump) {
    // Spending a big trump on a small card early is rarely worth it.
    const onTable = s.table.length;
    if (s.stock.length > 8 && power(pick) >= (difficulty === 'hard' ? 12 : 13) && onTable <= 2) return { kind: 'take' };
  }
  return { kind: 'defend', pair: i, id: pick.id };
}

export function apply(s: DurakState, m: Move): DurakState {
  switch (m.kind) {
    case 'attack':
      return attack(s, m.id);
    case 'defend':
      return defend(s, m.pair, m.id);
    case 'take':
      return take(s);
    case 'end':
      return endBout(s);
  }
}
