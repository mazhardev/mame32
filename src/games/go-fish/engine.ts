import type { DifficultySetting } from '@/types';
import { buildDeck, shuffleDeck } from '../_shared/cards/deck';
import type { Card } from '../_shared/cards/deck';

/**
 * Go Fish for four players. Ask one player for a rank you hold; they hand
 * over every card of it and you ask again. If they have none, you "go
 * fish" from the pond, and if you draw the rank you asked for you go again.
 * Four of a rank make a book. Most books when all thirteen are made wins.
 */
export interface GFState {
  hands: Card[][];
  pond: Card[];
  books: number[][];
  turn: number;
  /** What everyone has seen: known[p][rank] = p is known to hold that rank. */
  known: boolean[][];
}

export const HAND_SIZE = 5;

export const sortHand = (h: Card[]) => [...h].sort((a, b) => a.rank - b.rank || a.suit.localeCompare(b.suit));
export const ranksIn = (h: Card[]) => [...new Set(h.map((c) => c.rank))];

export function deal(players: number, random: () => number): GFState {
  const deck = shuffleDeck(buildDeck(1, true), random);
  const hands = Array.from({ length: players }, (_, p) => sortHand(deck.slice(p * HAND_SIZE, (p + 1) * HAND_SIZE)));
  const s: GFState = {
    hands,
    pond: deck.slice(players * HAND_SIZE),
    books: hands.map(() => []),
    turn: 0,
    known: hands.map(() => new Array(14).fill(false)),
  };
  for (let p = 0; p < players; p++) collectBooks(s, p);
  return s;
}

/** Lays down any complete books in a player's hand. */
export function collectBooks(s: GFState, p: number): number[] {
  const made: number[] = [];
  for (const r of ranksIn(s.hands[p])) {
    if (s.hands[p].filter((c) => c.rank === r).length === 4) {
      s.hands[p] = s.hands[p].filter((c) => c.rank !== r);
      s.books[p].push(r);
      for (const k of s.known) k[r] = false;
      made.push(r);
    }
  }
  return made;
}

export const totalBooks = (s: GFState) => s.books.reduce((n, b) => n + b.length, 0);
export const isOver = (s: GFState) => totalBooks(s) === 13;

/** A player with an empty hand draws one card if the pond has any. */
function refill(s: GFState, p: number) {
  if (!s.hands[p].length && s.pond.length) s.hands[p] = [s.pond.shift()!];
}

export function nextTurn(s: GFState, from: number): number {
  for (let k = 1; k <= s.hands.length; k++) {
    const p = (from + k) % s.hands.length;
    refill(s, p);
    if (s.hands[p].length) return p;
  }
  return from;
}

export interface AskResult {
  state: GFState;
  got: number;
  drew: Card | null;
  /** The drawn card matched the rank asked for. */
  lucky: boolean;
  books: number[];
  again: boolean;
}

export function ask(s0: GFState, asker: number, target: number, rank: number): AskResult {
  const s: GFState = {
    hands: s0.hands.map((h) => h.slice()),
    pond: s0.pond.slice(),
    books: s0.books.map((b) => b.slice()),
    turn: s0.turn,
    known: s0.known.map((k) => k.slice()),
  };
  s.known[asker][rank] = true;
  const given = s.hands[target].filter((c) => c.rank === rank);
  let drew: Card | null = null;
  let lucky = false;
  if (given.length) {
    s.hands[target] = s.hands[target].filter((c) => c.rank !== rank);
    s.hands[asker] = sortHand([...s.hands[asker], ...given]);
    s.known[target][rank] = false;
  } else if (s.pond.length) {
    drew = s.pond.shift()!;
    lucky = drew.rank === rank;
    s.hands[asker] = sortHand([...s.hands[asker], drew]);
  }
  const books = collectBooks(s, asker);
  refill(s, asker);
  refill(s, target);
  const again = (given.length > 0 || lucky) && s.hands[asker].length > 0 && !isOver(s);
  s.turn = again ? asker : nextTurn(s, asker);
  return { state: s, got: given.length, drew, lucky, books, again };
}

/** The computer's question: who to ask, and for which rank. */
export function chooseAsk(s: GFState, me: number, difficulty: DifficultySetting, random: () => number): { target: number; rank: number } {
  const mine = ranksIn(s.hands[me]);
  const others = s.hands.map((_, p) => p).filter((p) => p !== me && s.hands[p].length);
  const memory = difficulty === 'hard' ? 1 : difficulty === 'normal' ? 0.6 : 0.15;
  const leads: { target: number; rank: number }[] = [];
  for (const r of mine) for (const p of others) if (s.known[p][r]) leads.push({ target: p, rank: r });
  if (leads.length && random() < memory) {
    // Prefer the rank we hold most of.
    leads.sort((a, b) => s.hands[me].filter((c) => c.rank === b.rank).length - s.hands[me].filter((c) => c.rank === a.rank).length);
    return leads[0];
  }
  let rank = mine[Math.floor(random() * mine.length)];
  if (difficulty !== 'easy') {
    const count = (r: number) => s.hands[me].filter((c) => c.rank === r).length;
    rank = mine.reduce((a, b) => (count(b) > count(a) ? b : a), rank);
  }
  // Ask whoever holds the most cards when nothing is known.
  let target = others[Math.floor(random() * others.length)];
  if (difficulty === 'hard') target = others.reduce((a, b) => (s.hands[b].length > s.hands[a].length ? b : a), target);
  return { target, rank };
}

export function winners(s: GFState): number[] {
  const most = Math.max(...s.books.map((b) => b.length));
  return s.books.flatMap((b, p) => (b.length === most ? [p] : []));
}
