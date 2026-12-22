import type { DifficultySetting } from '@/types';
import { shuffleWith } from '@/utils/random';

/**
 * Calcudoku: fill an n × n grid so every row and column holds 1 to n once,
 * and the numbers in each outlined cage make its target with its operation.
 * Cells are numbered row by row.
 */
export type CageOp = '+' | '−' | '×' | '÷' | '=';

export interface Cage {
  cells: number[];
  op: CageOp;
  target: number;
}

export interface Puzzle {
  n: number;
  solution: number[];
  cages: Cage[];
  /** Cage index for every cell. */
  cageOf: number[];
}

export const SIZES: Record<DifficultySetting, number> = { easy: 4, normal: 5, hard: 6 };

export function latinSquare(n: number, random: () => number): number[] {
  const rows = shuffleWith(
    Array.from({ length: n }, (_, i) => i),
    random,
  );
  const cols = shuffleWith(
    Array.from({ length: n }, (_, i) => i),
    random,
  );
  const sym = shuffleWith(
    Array.from({ length: n }, (_, i) => i + 1),
    random,
  );
  const out: number[] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) out.push(sym[(rows[r] + cols[c]) % n]);
  return out;
}

const neighbours = (i: number, n: number) => {
  const r = Math.floor(i / n);
  const c = i % n;
  const out: number[] = [];
  if (r > 0) out.push(i - n);
  if (r < n - 1) out.push(i + n);
  if (c > 0) out.push(i - 1);
  if (c < n - 1) out.push(i + 1);
  return out;
};

export function cageValue(op: CageOp, values: number[]): number | null {
  switch (op) {
    case '=':
      return values[0];
    case '+':
      return values.reduce((a, b) => a + b, 0);
    case '×':
      return values.reduce((a, b) => a * b, 1);
    case '−':
      return values.length === 2 ? Math.abs(values[0] - values[1]) : null;
    case '÷': {
      if (values.length !== 2) return null;
      const [a, b] = [Math.max(...values), Math.min(...values)];
      return a % b === 0 ? a / b : null;
    }
  }
}

function makeCages(solution: number[], n: number, random: () => number): Cage[] {
  const owner = new Array(n * n).fill(-1);
  const cages: Cage[] = [];
  const order = shuffleWith(
    solution.map((_, i) => i),
    random,
  );
  let singles = 0;
  for (const start of order) {
    if (owner[start] >= 0) continue;
    const roll = random();
    let size = roll < 0.08 ? 1 : roll < 0.5 ? 2 : roll < 0.85 ? 3 : 4;
    if (size === 1 && singles >= Math.max(1, Math.floor(n / 2))) size = 2;
    const cells = [start];
    owner[start] = cages.length;
    while (cells.length < size) {
      const options = cells.flatMap((c) => neighbours(c, n)).filter((x) => owner[x] < 0);
      if (!options.length) break;
      const next = options[Math.floor(random() * options.length)];
      owner[next] = cages.length;
      cells.push(next);
    }
    if (cells.length === 1) singles++;
    const values = cells.map((c) => solution[c]);
    let op: CageOp;
    if (cells.length === 1) op = '=';
    else if (cells.length === 2) {
      const [a, b] = [Math.max(...values), Math.min(...values)];
      const r = random();
      op = a % b === 0 && r < 0.45 ? '÷' : r < 0.75 ? '−' : r < 0.88 ? '+' : '×';
    } else {
      const product = values.reduce((x, y) => x * y, 1);
      op = random() < 0.55 || product > 400 ? '+' : '×';
    }
    cages.push({ cells: cells.sort((x, y) => x - y), op, target: cageValue(op, values)! });
  }
  return cages;
}

/** Counts solutions (stopping at `limit`), using rows, columns and cage arithmetic. */
export function countSolutions(n: number, cages: Cage[], limit = 2): number {
  const grid = new Array(n * n).fill(0);
  const cageOf = new Array(n * n).fill(0);
  cages.forEach((cage, k) => cage.cells.forEach((c) => (cageOf[c] = k)));
  const rowUsed = Array.from({ length: n }, () => new Array(n + 1).fill(false));
  const colUsed = Array.from({ length: n }, () => new Array(n + 1).fill(false));

  const cageOk = (k: number): boolean => {
    const cage = cages[k];
    const vals = cage.cells.map((c) => grid[c]);
    const filled = vals.filter(Boolean);
    const left = vals.length - filled.length;
    if (!left) return cageValue(cage.op, filled) === cage.target;
    switch (cage.op) {
      case '+': {
        const sum = filled.reduce((a, b) => a + b, 0);
        return sum + left <= cage.target && sum + left * n >= cage.target;
      }
      case '×': {
        const p = filled.reduce((a, b) => a * b, 1);
        return cage.target % p === 0;
      }
      case '−':
        return filled.every((a) => a + cage.target <= n || a - cage.target >= 1);
      case '÷':
        return filled.every((a) => a * cage.target <= n || a % cage.target === 0);
      default:
        return true;
    }
  };

  let found = 0;
  const solve = (): void => {
    if (found >= limit) return;
    // Most constrained empty cell first.
    let best = -1;
    let bestOpts: number[] = [];
    for (let i = 0; i < n * n; i++) {
      if (grid[i]) continue;
      const r = Math.floor(i / n);
      const c = i % n;
      const opts: number[] = [];
      for (let v = 1; v <= n; v++) {
        if (rowUsed[r][v] || colUsed[c][v]) continue;
        grid[i] = v;
        if (cageOk(cageOf[i])) opts.push(v);
        grid[i] = 0;
      }
      if (!opts.length) return;
      if (best < 0 || opts.length < bestOpts.length) {
        best = i;
        bestOpts = opts;
        if (opts.length === 1) break;
      }
    }
    if (best < 0) {
      found++;
      return;
    }
    const r = Math.floor(best / n);
    const c = best % n;
    for (const v of bestOpts) {
      grid[best] = v;
      rowUsed[r][v] = colUsed[c][v] = true;
      solve();
      rowUsed[r][v] = colUsed[c][v] = false;
      grid[best] = 0;
      if (found >= limit) return;
    }
  };
  solve();
  return found;
}

/** A puzzle with exactly one solution. */
export function generate(n: number, random: () => number): Puzzle {
  for (let tries = 0; tries < 400; tries++) {
    const solution = latinSquare(n, random);
    const cages = makeCages(solution, n, random);
    if (countSolutions(n, cages) === 1) {
      const cageOf = new Array(n * n).fill(0);
      cages.forEach((cage, k) => cage.cells.forEach((c) => (cageOf[c] = k)));
      return { n, solution, cages, cageOf };
    }
  }
  // Fall back to single cells, which is always unique.
  const solution = latinSquare(n, random);
  const cages = solution.map((v, i) => ({ cells: [i], op: '=' as const, target: v }));
  return { n, solution, cages, cageOf: solution.map((_, i) => i) };
}

export const cageLabel = (c: Cage) => (c.op === '=' ? String(c.target) : `${c.target}${c.op}`);

/** Cells that clash: the same number twice in a row or column. */
export function clashes(n: number, entries: number[]): Set<number> {
  const bad = new Set<number>();
  for (let i = 0; i < n * n; i++) {
    const v = entries[i];
    if (!v) continue;
    const r = Math.floor(i / n);
    const c = i % n;
    for (let k = 0; k < n; k++) {
      const a = r * n + k;
      const b = k * n + c;
      if (a !== i && entries[a] === v) bad.add(i);
      if (b !== i && entries[b] === v) bad.add(i);
    }
  }
  return bad;
}

/** Cages that are full but do not make their target. */
export function wrongCages(p: Puzzle, entries: number[]): Set<number> {
  const bad = new Set<number>();
  p.cages.forEach((cage, k) => {
    const vals = cage.cells.map((c) => entries[c]);
    if (vals.every(Boolean) && cageValue(cage.op, vals) !== cage.target) bad.add(k);
  });
  return bad;
}

export const isSolved = (p: Puzzle, entries: number[]) => entries.every((v, i) => v === p.solution[i]);

export function scoreFor(n: number, ms: number): number {
  const base = n === 4 ? 300 : n === 5 ? 550 : 900;
  return Math.max(100, Math.round(base - ms / 1000));
}

/* ------------------------------------------------------------ saves */

export interface Save {
  n: number;
  solution: number[];
  cages: Cage[];
  entries: number[];
  ms: number;
}

const OPS: CageOp[] = ['+', '−', '×', '÷', '='];

export function validSave(v: unknown): v is Save {
  if (!v || typeof v !== 'object') return false;
  const s = v as Save;
  if (!Number.isInteger(s.n) || s.n < 3 || s.n > 9) return false;
  const cells = s.n * s.n;
  const okArr = (a: unknown, lo: number) => Array.isArray(a) && a.length === cells && a.every((x) => Number.isInteger(x) && x >= lo && x <= s.n);
  if (!okArr(s.solution, 1) || !okArr(s.entries, 0)) return false;
  if (typeof s.ms !== 'number' || !Number.isFinite(s.ms) || s.ms < 0) return false;
  if (!Array.isArray(s.cages) || !s.cages.length) return false;
  const seen = new Set<number>();
  for (const c of s.cages) {
    if (!c || !Array.isArray(c.cells) || !c.cells.length || !OPS.includes(c.op) || !Number.isInteger(c.target)) return false;
    for (const x of c.cells) {
      if (!Number.isInteger(x) || x < 0 || x >= cells || seen.has(x)) return false;
      seen.add(x);
    }
  }
  return seen.size === cells;
}

export function fromSave(s: Save): Puzzle {
  const cageOf = new Array(s.n * s.n).fill(0);
  s.cages.forEach((cage, k) => cage.cells.forEach((c) => (cageOf[c] = k)));
  return { n: s.n, solution: s.solution, cages: s.cages, cageOf };
}
