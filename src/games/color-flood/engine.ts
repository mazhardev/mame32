import type { DifficultySetting } from '@/types';

/**
 * Color Flood: the top-left cell starts a flood. Each move paints the whole
 * flooded area one colour, swallowing every touching cell of that colour.
 * Fill the board with one colour within the move limit.
 */
export interface Board {
  n: number;
  colors: number;
  cells: number[];
}

interface Tuning {
  n: number;
  colors: number;
  /** Moves allowed beyond what a good look-ahead player needs. */
  slack: number;
}

export const TUNING: Record<DifficultySetting, Tuning> = {
  easy: { n: 10, colors: 5, slack: 5 },
  normal: { n: 14, colors: 6, slack: 3 },
  hard: { n: 18, colors: 6, slack: 1 },
};

export function generate(n: number, colors: number, random: () => number): Board {
  return { n, colors, cells: Array.from({ length: n * n }, () => Math.floor(random() * colors)) };
}

/** Indices of the flooded area: everything joined to the top-left cell by its colour. */
export function region(b: Board): Set<number> {
  const start = b.cells[0];
  const seen = new Set<number>([0]);
  const stack = [0];
  while (stack.length) {
    const i = stack.pop()!;
    const x = i % b.n;
    const y = (i - x) / b.n;
    for (const [nx, ny] of [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ]) {
      if (nx < 0 || ny < 0 || nx >= b.n || ny >= b.n) continue;
      const j = ny * b.n + nx;
      if (!seen.has(j) && b.cells[j] === start) {
        seen.add(j);
        stack.push(j);
      }
    }
  }
  return seen;
}

export function flood(b: Board, color: number): Board {
  if (color === b.cells[0]) return b;
  const cells = b.cells.slice();
  for (const i of region(b)) cells[i] = color;
  return { ...b, cells };
}

export const done = (b: Board) => b.cells.every((c) => c === b.cells[0]);

/** Colours that would grow the flood right now. */
export function usefulColors(b: Board): Set<number> {
  const r = region(b);
  const out = new Set<number>();
  for (const i of r) {
    const x = i % b.n;
    const y = (i - x) / b.n;
    for (const [nx, ny] of [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ]) {
      if (nx < 0 || ny < 0 || nx >= b.n || ny >= b.n) continue;
      const j = ny * b.n + nx;
      if (!r.has(j)) out.add(b.cells[j]);
    }
  }
  return out;
}

/**
 * A strong look-ahead player: picks the colour that floods the most after
 * two moves, preferring to finish off a colour completely. Used to set a
 * fair move limit, and for hints.
 */
export function bestColor(b: Board): number {
  let best = -1;
  let bestV = -1;
  for (const c of usefulColors(b)) {
    const one = flood(b, c);
    if (done(one)) return c;
    // Wiping a colour off the board entirely is worth a lot.
    let v = region(one).size + (b.colors - new Set(one.cells).size) * 6;
    let second = 0;
    for (const d of usefulColors(one)) second = Math.max(second, region(flood(one, d)).size);
    v = v * 0.5 + second;
    if (v > bestV) {
      bestV = v;
      best = c;
    }
  }
  return best < 0 ? b.cells[0] : best;
}

export function solveGreedy(b: Board, cap = 200): number[] {
  const moves: number[] = [];
  let cur = b;
  while (!done(cur) && moves.length < cap) {
    const c = bestColor(cur);
    moves.push(c);
    cur = flood(cur, c);
  }
  return moves;
}

export function moveLimit(b: Board, d: DifficultySetting): number {
  return solveGreedy(b).length + TUNING[d].slack;
}

export function scoreFor(movesLeft: number, n: number): number {
  return n * 30 + movesLeft * 100;
}
