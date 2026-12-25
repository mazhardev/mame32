import type { DifficultySetting } from '@/types';

/**
 * Five Lines: move one ball per turn along a clear path. Five or more of a
 * colour in a straight line (across, down or diagonal) disappear. A turn that
 * clears nothing brings three new balls. The game ends when the board fills.
 */
export const N = 9;
export const SPAWN = 3;

export const COLORS: Record<DifficultySetting, number> = { easy: 5, normal: 6, hard: 7 };

export interface State {
  cells: number[];
  next: number[];
  score: number;
  turns: number;
  cleared: number;
  bestLine: number;
  colors: number;
  over: boolean;
}

const empties = (cells: number[]) => cells.map((c, i) => (c < 0 ? i : -1)).filter((i) => i >= 0);
const pickColors = (n: number, colors: number, random: () => number) => Array.from({ length: n }, () => Math.floor(random() * colors));

export function create(difficulty: DifficultySetting, random: () => number): State {
  const colors = COLORS[difficulty];
  const s: State = { cells: new Array(N * N).fill(-1), next: [], score: 0, turns: 0, cleared: 0, bestLine: 0, colors, over: false };
  drop(s, pickColors(5, colors, random), random);
  s.next = pickColors(SPAWN, colors, random);
  return s;
}

/** Cells reachable from `from` through empty cells, with the path to each. */
export function path(cells: number[], from: number, to: number): number[] | null {
  if (cells[to] >= 0) return null;
  const prev = new Map<number, number>([[from, -1]]);
  const queue = [from];
  for (let qi = 0; qi < queue.length; qi++) {
    const c = queue[qi];
    if (c === to) break;
    const x = c % N;
    const y = (c - x) / N;
    for (const [nx, ny] of [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ]) {
      if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      const n = ny * N + nx;
      if (prev.has(n) || cells[n] >= 0) continue;
      prev.set(n, c);
      queue.push(n);
    }
  }
  if (!prev.has(to)) return null;
  const out: number[] = [];
  for (let c = to; c !== -1; c = prev.get(c)!) out.unshift(c);
  return out;
}

/** Every cell in a line of five or more through `at`, in any of the four directions. */
export function linesThrough(cells: number[], at: number): number[] {
  const color = cells[at];
  if (color < 0) return [];
  const x0 = at % N;
  const y0 = (at - x0) / N;
  const hit = new Set<number>();
  for (const [dx, dy] of [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ]) {
    const run = [at];
    for (const sign of [1, -1]) {
      let x = x0 + dx * sign;
      let y = y0 + dy * sign;
      while (x >= 0 && y >= 0 && x < N && y < N && cells[y * N + x] === color) {
        run.push(y * N + x);
        x += dx * sign;
        y += dy * sign;
      }
    }
    if (run.length >= 5) run.forEach((c) => hit.add(c));
  }
  return [...hit];
}

/** Points for clearing `n` balls at once: 10 for five, then 5 more for each extra ball. */
export const pointsFor = (n: number) => (n < 5 ? 0 : 10 + (n - 5) * 5);

function clearAt(s: State, at: number): number[] {
  const line = linesThrough(s.cells, at);
  if (!line.length) return [];
  for (const c of line) s.cells[c] = -1;
  s.score += pointsFor(line.length);
  s.cleared += line.length;
  s.bestLine = Math.max(s.bestLine, line.length);
  return line;
}

/** Drops balls onto random empty cells, clearing any lines they make. */
function drop(s: State, colors: number[], random: () => number): number[] {
  const placed: number[] = [];
  for (const color of colors) {
    const free = empties(s.cells);
    if (!free.length) break;
    const at = free[Math.floor(random() * free.length)];
    s.cells[at] = color;
    placed.push(at);
  }
  for (const at of placed) if (s.cells[at] >= 0) clearAt(s, at);
  return placed;
}

export interface MoveResult {
  path: number[];
  cleared: number[];
  spawned: number[];
}

/** Moves a ball; returns null if there is no clear path. */
export function move(s: State, from: number, to: number, random: () => number): MoveResult | null {
  if (s.over || s.cells[from] < 0) return null;
  const p = path(s.cells, from, to);
  if (!p) return null;
  s.cells[to] = s.cells[from];
  s.cells[from] = -1;
  s.turns++;
  const cleared = clearAt(s, to);
  let spawned: number[] = [];
  if (!cleared.length) {
    spawned = drop(s, s.next, random);
    s.next = pickColors(SPAWN, s.colors, random);
    if (empties(s.cells).length === 0) s.over = true;
  }
  return { path: p, cleared, spawned };
}

export const freeCells = (s: State) => empties(s.cells).length;

export function validState(v: unknown): v is State {
  if (typeof v !== 'object' || v === null) return false;
  const s = v as Record<string, unknown>;
  const colors = s.colors;
  return (
    Number.isInteger(colors) &&
    (colors as number) >= 5 &&
    (colors as number) <= 7 &&
    Array.isArray(s.cells) &&
    s.cells.length === N * N &&
    s.cells.every((c) => Number.isInteger(c) && c >= -1 && c < (colors as number)) &&
    Array.isArray(s.next) &&
    s.next.length === SPAWN &&
    s.next.every((c) => Number.isInteger(c) && c >= 0 && c < (colors as number)) &&
    [s.score, s.turns, s.cleared, s.bestLine].every((n) => Number.isInteger(n) && (n as number) >= 0) &&
    s.over === false
  );
}

/** Autopilot for tests: the move that clears the most, else the one that builds the longest line. */
export function autoMove(s: State): { from: number; to: number } | null {
  let best: { from: number; to: number } | null = null;
  let bestV = -Infinity;
  const balls = s.cells.map((c, i) => (c >= 0 ? i : -1)).filter((i) => i >= 0);
  const free = empties(s.cells);
  for (const from of balls) {
    for (const to of free) {
      if (!path(s.cells, from, to)) continue;
      const cells = s.cells.slice();
      cells[to] = cells[from];
      cells[from] = -1;
      const line = linesThrough(cells, to).length;
      let v = line * 100;
      if (!line) {
        // Longest same-colour run through the target.
        const x0 = to % N;
        const y0 = (to - x0) / N;
        for (const [dx, dy] of [
          [1, 0],
          [0, 1],
          [1, 1],
          [1, -1],
        ]) {
          let run = 1;
          for (const sign of [1, -1]) {
            let x = x0 + dx * sign;
            let y = y0 + dy * sign;
            while (x >= 0 && y >= 0 && x < N && y < N && cells[y * N + x] === cells[to]) {
              run++;
              x += dx * sign;
              y += dy * sign;
            }
          }
          v = Math.max(v, run * run);
        }
      }
      if (v > bestV) {
        bestV = v;
        best = { from, to };
      }
    }
  }
  return best;
}
