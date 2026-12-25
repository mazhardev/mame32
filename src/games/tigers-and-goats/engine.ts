/**
 * Tigers and Goats (Bagh-Chal), the traditional hunt game of Nepal.
 *
 * Twenty-five points in a 5 × 5 grid. Every point joins its neighbours
 * across and down; points where x + y is even also join diagonally. Four
 * tigers start in the corners. Goats are placed one per turn (goats move
 * first), and only once all twenty are on the board may they move. Tigers
 * move one step along a line or jump over a goat to the empty point beyond,
 * capturing it. Tigers win by capturing five goats; goats win by leaving
 * the tigers no move.
 */
export const SIZE = 5;
export const GOATS = 20;
export const TO_WIN = 5;
export const EMPTY = 0;
export const GOAT = 1;
export const TIGER = 2;

export type Side = 'G' | 'T';

export interface BCState {
  board: number[];
  turn: Side;
  placed: number;
  captured: number;
}

export interface Move {
  from: number | null;
  to: number;
  /** The goat a tiger jumps over. */
  over?: number;
}

const xy = (i: number) => [i % SIZE, Math.floor(i / SIZE)] as const;
const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < SIZE && y < SIZE;

/** Directions each point can move along. */
export const DIRS: [number, number][][] = Array.from({ length: SIZE * SIZE }, (_, i) => {
  const [x, y] = xy(i);
  const out: [number, number][] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  if ((x + y) % 2 === 0)
    out.push(
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    );
  return out.filter(([dx, dy]) => inside(x + dx, y + dy));
});

export function initial(): BCState {
  const board = new Array(SIZE * SIZE).fill(EMPTY);
  for (const i of [0, 4, 20, 24]) board[i] = TIGER;
  return { board, turn: 'G', placed: 0, captured: 0 };
}

export function legalMoves(s: BCState): Move[] {
  const out: Move[] = [];
  if (s.turn === 'G') {
    if (s.placed < GOATS) {
      s.board.forEach((v, i) => v === EMPTY && out.push({ from: null, to: i }));
      return out;
    }
    s.board.forEach((v, i) => {
      if (v !== GOAT) return;
      const [x, y] = xy(i);
      for (const [dx, dy] of DIRS[i]) {
        const t = (y + dy) * SIZE + x + dx;
        if (s.board[t] === EMPTY) out.push({ from: i, to: t });
      }
    });
    return out;
  }
  s.board.forEach((v, i) => {
    if (v !== TIGER) return;
    const [x, y] = xy(i);
    for (const [dx, dy] of DIRS[i]) {
      const t = (y + dy) * SIZE + x + dx;
      if (s.board[t] === EMPTY) out.push({ from: i, to: t });
      else if (s.board[t] === GOAT && inside(x + 2 * dx, y + 2 * dy)) {
        // A jump follows the same line, so the landing point must also be joined in that direction.
        const land = (y + 2 * dy) * SIZE + x + 2 * dx;
        if (s.board[land] === EMPTY) out.push({ from: i, to: land, over: t });
      }
    }
  });
  return out;
}

export function apply(s: BCState, m: Move): BCState {
  const board = s.board.slice();
  let { placed, captured } = s;
  if (s.turn === 'G') {
    if (m.from === null) placed++;
    else board[m.from] = EMPTY;
    board[m.to] = GOAT;
  } else {
    board[m.from!] = EMPTY;
    board[m.to] = TIGER;
    if (m.over !== undefined) {
      board[m.over] = EMPTY;
      captured++;
    }
  }
  return { board, turn: s.turn === 'G' ? 'T' : 'G', placed, captured };
}

/** 'T' or 'G' once someone has won, else null. */
export function winner(s: BCState): Side | null {
  if (s.captured >= TO_WIN) return 'T';
  if (s.turn === 'T' && legalMoves(s).length === 0) return 'G';
  // Goats with no move at all (very rare) hand the game to the tigers.
  if (s.turn === 'G' && legalMoves(s).length === 0) return 'T';
  return null;
}

export const key = (s: BCState) => `${s.board.join('')}${s.turn}${s.placed}`;

/** Score from the tigers' point of view. */
export function evaluate(s: BCState): number {
  const w = winner(s);
  if (w === 'T') return 100000;
  if (w === 'G') return -100000;
  let tigerMoves = 0;
  let jumps = 0;
  let trapped = 0;
  const asTiger: BCState = { ...s, turn: 'T' };
  const moves = legalMoves(asTiger);
  for (let i = 0; i < SIZE * SIZE; i++) {
    if (s.board[i] !== TIGER) continue;
    const mine = moves.filter((m) => m.from === i);
    if (!mine.length) trapped++;
    tigerMoves += mine.length;
    jumps += mine.filter((m) => m.over !== undefined).length;
  }
  return s.captured * 1200 + jumps * 60 + tigerMoves * 12 - trapped * 150;
}

/** Alpha-beta minimax: tigers maximise, goats minimise. */
function search(s: BCState, depth: number, alpha: number, beta: number): number {
  const w = winner(s);
  if (depth === 0 || w) return evaluate(s) * (1 + depth * 0.001);
  const moves = order(s, legalMoves(s));
  if (s.turn === 'T') {
    let best = -Infinity;
    for (const m of moves) {
      best = Math.max(best, search(apply(s, m), depth - 1, alpha, beta));
      alpha = Math.max(alpha, best);
      if (alpha >= beta) break;
    }
    return best;
  }
  let best = Infinity;
  for (const m of moves) {
    best = Math.min(best, search(apply(s, m), depth - 1, alpha, beta));
    beta = Math.min(beta, best);
    if (alpha >= beta) break;
  }
  return best;
}

/** Captures first for tigers; for goats, moves next to other goats first. */
function order(s: BCState, moves: Move[]): Move[] {
  if (s.turn === 'T') return [...moves].sort((a, b) => (b.over !== undefined ? 1 : 0) - (a.over !== undefined ? 1 : 0));
  const near = (m: Move) => DIRS[m.to].filter(([dx, dy]) => s.board[m.to + dy * SIZE + dx] !== EMPTY).length;
  return [...moves].sort((a, b) => near(b) - near(a));
}

export type Level = 'easy' | 'normal' | 'hard';
const DEPTH: Record<Level, number> = { easy: 1, normal: 3, hard: 4 };

export function chooseMove(s: BCState, level: Level, random: () => number): Move | null {
  const moves = legalMoves(s);
  if (!moves.length) return null;
  if (level === 'easy' && random() < 0.35) return moves[Math.floor(random() * moves.length)];
  const depth = DEPTH[level] - 1;
  let best: Move[] = [];
  let bestV = s.turn === 'T' ? -Infinity : Infinity;
  for (const m of order(s, moves)) {
    const v = search(apply(s, m), depth, -Infinity, Infinity);
    if ((s.turn === 'T' && v > bestV) || (s.turn === 'G' && v < bestV)) {
      bestV = v;
      best = [m];
    } else if (v === bestV) best.push(m);
  }
  return best[Math.floor(random() * best.length)];
}

/** Lines to draw on the board, as pairs of point indices. */
export function boardLines(): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < SIZE * SIZE; i++) {
    const [x, y] = xy(i);
    for (const [dx, dy] of DIRS[i]) {
      const j = (y + dy) * SIZE + x + dx;
      if (j > i) out.push([i, j]);
    }
  }
  return out;
}
