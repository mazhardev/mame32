import type { DifficultySetting } from '@/types';
import { shuffleWith } from '@/utils/random';

/**
 * 75-ball bingo. A card is 25 numbers in five columns (B 1–15, I 16–30,
 * N 31–45, G 46–60, O 61–75) with a free space in the middle, stored row
 * by row; the free space is 0.
 */
export const FREE = 12;
export const LETTERS = ['B', 'I', 'N', 'G', 'O'];

export type Pattern = 'line' | 'corners' | 'full';
export const ROUNDS: { pattern: Pattern; name: string; points: number }[] = [
  { pattern: 'line', name: 'Any line', points: 200 },
  { pattern: 'corners', name: 'Four corners', points: 300 },
  { pattern: 'full', name: 'Full house', points: 500 },
];

export function makeCard(random: () => number): number[] {
  const card = new Array(25).fill(0);
  for (let col = 0; col < 5; col++) {
    const pool = Array.from({ length: 15 }, (_, i) => col * 15 + i + 1);
    const picks = shuffleWith(pool, random).slice(0, 5);
    for (let row = 0; row < 5; row++) card[row * 5 + col] = picks[row];
  }
  card[FREE] = 0;
  return card;
}

export const letterFor = (n: number) => LETTERS[Math.floor((n - 1) / 15)];

export function callOrder(random: () => number): number[] {
  return shuffleWith(
    Array.from({ length: 75 }, (_, i) => i + 1),
    random,
  );
}

const LINES: number[][] = [
  ...[0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4].map((c) => r * 5 + c)),
  ...[0, 1, 2, 3, 4].map((c) => [0, 1, 2, 3, 4].map((r) => r * 5 + c)),
  [0, 6, 12, 18, 24],
  [4, 8, 12, 16, 20],
];

/** Whether the marked squares (index set) make the pattern. The free space always counts. */
export function complete(marked: boolean[], pattern: Pattern): boolean {
  const on = (i: number) => i === FREE || marked[i];
  if (pattern === 'line') return LINES.some((l) => l.every(on));
  if (pattern === 'corners') return [0, 4, 20, 24].every(on);
  return marked.every((_, i) => on(i));
}

/** How many more squares a card needs for the pattern. */
export function toGo(marked: boolean[], pattern: Pattern): number {
  const off = (i: number) => (i === FREE || marked[i] ? 0 : 1);
  if (pattern === 'line') return Math.min(...LINES.map((l) => l.reduce((n, i) => n + off(i), 0)));
  if (pattern === 'corners') return [0, 4, 20, 24].reduce((n, i) => n + off(i), 0);
  return marked.reduce((n, _, i) => n + off(i), 0);
}

/** Squares a perfect player would have marked after these calls. */
export function autoMarks(card: number[], called: Set<number>): boolean[] {
  return card.map((n, i) => i === FREE || called.has(n));
}

/** A claim is good only if every marked square really was called and the pattern is made. */
export function validClaim(card: number[], marked: boolean[], called: Set<number>, pattern: Pattern): boolean {
  if (marked.some((m, i) => m && i !== FREE && !called.has(card[i]))) return false;
  return complete(marked, pattern);
}

export const SETTINGS: Record<DifficultySetting, { yourCards: number; rivals: number; rivalCards: number; delay: number; interval: number }> = {
  easy: { yourCards: 1, rivals: 3, rivalCards: 1, delay: 2, interval: 4500 },
  normal: { yourCards: 2, rivals: 4, rivalCards: 2, delay: 1, interval: 3600 },
  hard: { yourCards: 3, rivals: 5, rivalCards: 3, delay: 0, interval: 2900 },
};
