import type { DifficultySetting } from '@/types';

/** An exact fraction, always stored in lowest terms with a positive denominator. */
export interface Frac {
  n: number;
  d: number;
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
export function frac(n: number, d = 1): Frac {
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d) || 1;
  return { n: n / g, d: d / g };
}

export type Op = '+' | '−' | '×' | '÷';
export const OPS: Op[] = ['+', '−', '×', '÷'];

export function apply(a: Frac, op: Op, b: Frac): Frac | null {
  switch (op) {
    case '+':
      return frac(a.n * b.d + b.n * a.d, a.d * b.d);
    case '−':
      return frac(a.n * b.d - b.n * a.d, a.d * b.d);
    case '×':
      return frac(a.n * b.n, a.d * b.d);
    case '÷':
      return b.n === 0 ? null : frac(a.n * b.d, a.d * b.n);
  }
}

export const show = (f: Frac) => (f.d === 1 ? String(f.n) : `${f.n}/${f.d}`);
export const is24 = (f: Frac) => f.d === 1 && f.n === 24;

interface Item {
  v: Frac;
  e: string;
}

/**
 * Every way to reach 24 with all the numbers, as expressions. `integersOnly`
 * rejects routes through fractions; `limit` stops early.
 */
export function solutions(nums: number[], integersOnly = false, limit = 50): string[] {
  const out = new Set<string>();
  const go = (items: Item[]) => {
    if (out.size >= limit) return;
    if (items.length === 1) {
      if (is24(items[0].v)) out.add(items[0].e);
      return;
    }
    for (let i = 0; i < items.length; i++) {
      for (let j = 0; j < items.length; j++) {
        if (i === j) continue;
        const rest = items.filter((_, k) => k !== i && k !== j);
        for (const op of OPS) {
          // + and × are symmetric: try each pair once.
          if ((op === '+' || op === '×') && j < i) continue;
          const v = apply(items[i].v, op, items[j].v);
          if (!v || (integersOnly && v.d !== 1) || (integersOnly && v.n < 0)) continue;
          go([...rest, { v, e: `(${items[i].e} ${op} ${items[j].e})` }]);
        }
      }
    }
  };
  go(nums.map((n) => ({ v: frac(n), e: String(n) })));
  return [...out].map((e) => e.slice(1, -1));
}

export const MAX: Record<DifficultySetting, number> = { easy: 9, normal: 10, hard: 13 };
export const PUZZLES = 10;

/** A solvable hand of four numbers for the difficulty. */
export function makePuzzle(difficulty: DifficultySetting, random: () => number): number[] {
  for (let tries = 0; tries < 500; tries++) {
    const nums = Array.from({ length: 4 }, () => 1 + Math.floor(random() * MAX[difficulty])).sort((a, b) => a - b);
    const easyWays = solutions(nums, true, 6).length;
    if (difficulty === 'easy' && easyWays >= 3) return nums;
    if (difficulty === 'normal' && easyWays >= 1) return nums;
    if (difficulty === 'hard') {
      const all = solutions(nums, false, 4).length;
      if (all >= 1 && (easyWays <= 1 || random() < 0.15)) return nums;
    }
  }
  return [4, 6, 1, 1];
}

/** Points for a solve: quicker is better, never below 50. */
export const pointsFor = (seconds: number, difficulty: DifficultySetting) => Math.max(50, Math.round((difficulty === 'hard' ? 400 : difficulty === 'normal' ? 300 : 250) - seconds * 8));
