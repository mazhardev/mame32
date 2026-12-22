import type { DifficultySetting } from '@/types';

/**
 * Liar's Dice with wild ones: every player hides five dice, bids claim how
 * many dice on the whole table show a face (2 to 6, ones count as any face),
 * and the next player either raises or calls the bid a lie.
 */
export interface Bid {
  q: number;
  f: number;
}

export interface LDState {
  dice: number[][];
  counts: number[];
  /** Whose turn it is to bid or call. */
  turn: number;
  bid: Bid | null;
  bidder: number;
}

export const START_DICE = 5;
export const FACES = [2, 3, 4, 5, 6];

export function rollAll(counts: number[], random: () => number): number[][] {
  return counts.map((n) => Array.from({ length: n }, () => 1 + Math.floor(random() * 6)).sort());
}

export const totalDice = (counts: number[]) => counts.reduce((a, b) => a + b, 0);

/** How many dice on the table match a face, ones included. */
export function countFace(dice: number[][], f: number): number {
  let n = 0;
  for (const hand of dice) for (const d of hand) if (d === f || d === 1) n++;
  return n;
}

export function isRaise(prev: Bid | null, next: Bid, total: number): boolean {
  if (next.q < 1 || next.q > total || next.f < 2 || next.f > 6) return false;
  if (!prev) return true;
  return next.q > prev.q || (next.q === prev.q && next.f > prev.f);
}

/** The smallest legal bid after `prev` for a face. */
export function minQuantity(prev: Bid | null, f: number): number {
  if (!prev) return 1;
  return f > prev.f ? prev.q : prev.q + 1;
}

export function nextActive(counts: number[], from: number): number {
  for (let k = 1; k <= counts.length; k++) {
    const i = (from + k) % counts.length;
    if (counts[i] > 0) return i;
  }
  return from;
}

/** Resolves a call: who loses a die, and how many dice really matched. */
export function resolve(s: LDState, caller: number): { loser: number; actual: number } {
  const bid = s.bid!;
  const actual = countFace(s.dice, bid.f);
  return { loser: actual >= bid.q ? caller : s.bidder, actual };
}

/** P(at least k successes in n tries with chance p). */
export function atLeast(k: number, n: number, p = 1 / 3): number {
  if (k <= 0) return 1;
  if (k > n) return 0;
  let prob = 0;
  let term = Math.pow(1 - p, n);
  for (let i = 0; i <= n; i++) {
    if (i >= k) prob += term;
    term = (term * (n - i) * p) / ((i + 1) * (1 - p));
  }
  return Math.min(1, prob);
}

/** Chance a bid is true as seen by a player who knows only their own dice. */
export function chanceTrue(own: number[], total: number, bid: Bid, bidderBoost = 0): number {
  const known = own.filter((d) => d === bid.f || d === 1).length;
  return atLeast(bid.q - known - bidderBoost, total - own.length);
}

export type Action = { kind: 'bid'; bid: Bid } | { kind: 'call' };

const CALL_BELOW: Record<DifficultySetting, number> = { easy: 0.22, normal: 0.38, hard: 0.45 };

/** The computer's move. */
export function decide(s: LDState, me: number, difficulty: DifficultySetting, random: () => number): Action {
  const own = s.dice[me];
  const total = totalDice(s.counts);
  if (s.bid) {
    // Hard players assume a bidder holds a little of what they bid.
    const boost = difficulty === 'hard' ? 0.7 : 0;
    const p = chanceTrue(own, total, s.bid, boost);
    const noRaise = s.bid.q >= total && s.bid.f === 6;
    if (noRaise || p < CALL_BELOW[difficulty] + (difficulty === 'easy' ? (random() - 0.5) * 0.3 : 0)) return { kind: 'call' };
  }
  let best: Bid | null = null;
  let bestV = -Infinity;
  for (const f of FACES) {
    const lo = minQuantity(s.bid, f);
    for (let q = lo; q <= Math.min(total, lo + 3); q++) {
      const bid = { q, f };
      if (!isRaise(s.bid, bid, total)) continue;
      const p = chanceTrue(own, total, bid);
      // Prefer bids likely to be true, small steps, and a touch of bluff.
      const v = p - (q - lo) * 0.05 + (random() - 0.5) * (difficulty === 'easy' ? 0.5 : difficulty === 'normal' ? 0.2 : 0.12);
      if (v > bestV) {
        bestV = v;
        best = bid;
      }
    }
  }
  if (!best || (s.bid && bestV < 0.15 && difficulty !== 'easy')) return s.bid ? { kind: 'call' } : { kind: 'bid', bid: { q: 1, f: 6 } };
  return { kind: 'bid', bid: best };
}
