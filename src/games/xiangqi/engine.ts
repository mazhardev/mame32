import type { DifficultySetting } from '@/types';

/**
 * Xiangqi (Chinese chess) on a 9 × 10 board, indexed r * 9 + c with row 0
 * at the top (Black) and row 9 at the bottom (Red). Pieces are signed:
 * positive for Red, negative for Black. Red moves first.
 */
export const K = 1; // general
export const A = 2; // advisor
export const E = 3; // elephant
export const H = 4; // horse
export const R = 5; // chariot
export const C = 6; // cannon
export const P = 7; // soldier

export type Side = 1 | -1;

export interface XState {
  board: number[];
  turn: Side;
  ply: number;
  /** Position keys seen so far, for repetition. */
  history: string[];
}

export interface Move {
  from: number;
  to: number;
}

export const MAX_PLY = 300;
const BACK = [R, H, E, A, K, A, E, H, R];

export function initial(): XState {
  const b = new Array(90).fill(0);
  BACK.forEach((p, c) => {
    b[c] = -p;
    b[81 + c] = p;
  });
  b[2 * 9 + 1] = -C;
  b[2 * 9 + 7] = -C;
  b[7 * 9 + 1] = C;
  b[7 * 9 + 7] = C;
  for (const c of [0, 2, 4, 6, 8]) {
    b[3 * 9 + c] = -P;
    b[6 * 9 + c] = P;
  }
  return { board: b, turn: 1, ply: 0, history: [] };
}

const rc = (i: number) => [Math.floor(i / 9), i % 9];
const on = (r: number, c: number) => r >= 0 && r < 10 && c >= 0 && c < 9;
const inPalace = (r: number, c: number, side: Side) => c >= 3 && c <= 5 && (side === 1 ? r >= 7 : r <= 2);
const ownHalf = (r: number, side: Side) => (side === 1 ? r >= 5 : r <= 4);

/** Moves that follow each piece's pattern, ignoring whether the general is left in check. */
export function pseudoMoves(b: number[], side: Side): Move[] {
  const out: Move[] = [];
  const add = (from: number, r: number, c: number) => {
    if (!on(r, c)) return;
    const t = b[r * 9 + c];
    if (t * side > 0) return;
    out.push({ from, to: r * 9 + c });
  };
  for (let i = 0; i < 90; i++) {
    const piece = b[i] * side;
    if (piece <= 0) continue;
    const [r, c] = rc(i);
    switch (piece) {
      case K:
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inPalace(r + dr, c + dc, side)) add(i, r + dr, c + dc);
        break;
      case A:
        for (const [dr, dc] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (inPalace(r + dr, c + dc, side)) add(i, r + dr, c + dc);
        break;
      case E:
        for (const [dr, dc] of [[2, 2], [2, -2], [-2, 2], [-2, -2]]) {
          const nr = r + dr;
          const nc = c + dc;
          if (on(nr, nc) && ownHalf(nr, side) && !b[(r + dr / 2) * 9 + c + dc / 2]) add(i, nr, nc);
        }
        break;
      case H:
        for (const [dr, dc, lr, lc] of [
          [2, 1, 1, 0],
          [2, -1, 1, 0],
          [-2, 1, -1, 0],
          [-2, -1, -1, 0],
          [1, 2, 0, 1],
          [-1, 2, 0, 1],
          [1, -2, 0, -1],
          [-1, -2, 0, -1],
        ]) {
          if (on(r + lr, c + lc) && !b[(r + lr) * 9 + c + lc]) add(i, r + dr, c + dc);
        }
        break;
      case R:
      case C:
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          let nr = r + dr;
          let nc = c + dc;
          let jumped = false;
          while (on(nr, nc)) {
            const t = b[nr * 9 + nc];
            if (piece === R) {
              if (t * side > 0) break;
              out.push({ from: i, to: nr * 9 + nc });
              if (t) break;
            } else if (!jumped) {
              if (t) jumped = true;
              else out.push({ from: i, to: nr * 9 + nc });
            } else if (t) {
              if (t * side < 0) out.push({ from: i, to: nr * 9 + nc });
              break;
            }
            nr += dr;
            nc += dc;
          }
        }
        break;
      case P: {
        const fwd = side === 1 ? -1 : 1;
        add(i, r + fwd, c);
        if (!ownHalf(r, side)) {
          add(i, r, c - 1);
          add(i, r, c + 1);
        }
        break;
      }
    }
  }
  return out;
}

export const findGeneral = (b: number[], side: Side) => b.indexOf(K * side);

/** Is the side's general attacked (including the two generals facing each other)? */
export function inCheck(b: number[], side: Side): boolean {
  const g = findGeneral(b, side);
  if (g < 0) return true;
  const [r, c] = rc(g);
  const enemy = -side as Side;
  // Lines: chariots, cannons and the flying general.
  for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    let nr = r + dr;
    let nc = c + dc;
    let screens = 0;
    while (on(nr, nc)) {
      const t = b[nr * 9 + nc];
      if (t) {
        const p = t * enemy;
        if (screens === 0 && p > 0 && (p === R || (p === K && dc === 0))) return true;
        if (screens === 1 && p === C) return true;
        screens++;
        if (screens > 1) break;
      }
      nr += dr;
      nc += dc;
    }
  }
  // Horses: the leg square is next to the horse, on the general's side.
  for (const [dr, dc, lr, lc] of [
    [2, 1, 1, 1],
    [2, -1, 1, -1],
    [-2, 1, -1, 1],
    [-2, -1, -1, -1],
    [1, 2, 1, 1],
    [-1, 2, -1, 1],
    [1, -2, 1, -1],
    [-1, -2, -1, -1],
  ]) {
    const hr = r + dr;
    const hc = c + dc;
    if (on(hr, hc) && b[hr * 9 + hc] === H * enemy && !b[(r + lr) * 9 + c + lc]) return true;
  }
  // Soldiers attack forwards and, across the river, sideways.
  const fwd = enemy === 1 ? 1 : -1;
  if (on(r + fwd, c) && b[(r + fwd) * 9 + c] === P * enemy) return true;
  for (const dc of [-1, 1]) if (on(r, c + dc) && b[r * 9 + c + dc] === P * enemy) return true;
  return false;
}

export function legalMoves(s: XState): Move[] {
  const out: Move[] = [];
  for (const m of pseudoMoves(s.board, s.turn)) {
    const cap = s.board[m.to];
    s.board[m.to] = s.board[m.from];
    s.board[m.from] = 0;
    if (!inCheck(s.board, s.turn)) out.push(m);
    s.board[m.from] = s.board[m.to];
    s.board[m.to] = cap;
  }
  return out;
}

export const key = (s: XState) => `${s.turn}:${s.board.join(',')}`;

export function play(s: XState, m: Move): XState {
  const board = s.board.slice();
  board[m.to] = board[m.from];
  board[m.from] = 0;
  return { board, turn: -s.turn as Side, ply: s.ply + 1, history: [...s.history, key(s)] };
}

export type Result = { over: false } | { over: true; winner: Side | 0; reason: string };

/** No legal move loses (checkmate or stalemate); long games and threefold repetition are draws. */
export function result(s: XState): Result {
  if (!legalMoves(s).length) return { over: true, winner: -s.turn as Side, reason: inCheck(s.board, s.turn) ? 'checkmate' : 'no moves left' };
  if (s.ply >= MAX_PLY) return { over: true, winner: 0, reason: 'move limit' };
  const k = key(s);
  if (s.history.filter((h) => h === k).length >= 2) return { over: true, winner: 0, reason: 'repetition' };
  return { over: false };
}

/* ------------------------------------------------------------- search */

const VALUE = [0, 10000, 120, 120, 270, 600, 285, 30];

function pieceValue(p: number, i: number): number {
  const side = p > 0 ? 1 : -1;
  const kind = p * side;
  let v = VALUE[kind];
  const [r, c] = rc(i);
  const adv = side === 1 ? 9 - r : r; // 0 at home, 9 at the far side
  if (kind === P) {
    if (adv >= 5) v += 40 + (4 - Math.abs(c - 4)) * 6 - (adv === 9 ? 25 : 0);
  } else if (kind === H) v += (4 - Math.abs(c - 4)) * 4 + Math.min(adv, 6) * 3;
  else if (kind === C && adv <= 2) v += (4 - Math.abs(c - 4)) * 3;
  else if (kind === R) v += Math.min(adv, 6) * 2;
  return v * side;
}

export function evaluate(b: number[]): number {
  let v = 0;
  for (let i = 0; i < 90; i++) if (b[i]) v += pieceValue(b[i], i);
  return v;
}

const TIMEOUT = Symbol('timeout');
const MATE = 100000;

/** Alpha-beta search with iterative deepening; captures are tried first. */
export function bestMove(s: XState, maxDepth: number, timeMs: number, random: () => number = Math.random): Move | null {
  const root = legalMoves(s);
  if (!root.length) return null;
  const b = s.board.slice();
  const deadline = (typeof performance !== 'undefined' ? performance.now() : Date.now()) + timeMs;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  let nodes = 0;
  const order = (ms: Move[]) => ms.sort((x, y) => Math.abs(b[y.to]) * 10 - Math.abs(b[y.from]) - (Math.abs(b[x.to]) * 10 - Math.abs(b[x.from])));

  const search = (side: Side, depth: number, alpha: number, beta: number): number => {
    if ((++nodes & 1023) === 0 && now() > deadline) throw TIMEOUT;
    if (depth === 0) return quiesce(side, alpha, beta, 3);
    const moves = order(pseudoMoves(b, side));
    let legal = 0;
    let best = -Infinity;
    for (const m of moves) {
      const cap = b[m.to];
      b[m.to] = b[m.from];
      b[m.from] = 0;
      if (!inCheck(b, side)) {
        legal++;
        const v = cap * side === -K ? MATE : -search(-side as Side, depth - 1, -beta, -alpha);
        if (v > best) best = v;
        if (v > alpha) alpha = v;
      }
      b[m.from] = b[m.to];
      b[m.to] = cap;
      if (alpha >= beta) break;
    }
    if (!legal) return -MATE + (10 - depth);
    return best;
  };

  const quiesce = (side: Side, alpha: number, beta: number, depth: number): number => {
    const stand = evaluate(b) * side;
    if (stand >= beta || depth === 0) return stand;
    if (stand > alpha) alpha = stand;
    const caps = order(pseudoMoves(b, side).filter((m) => b[m.to]));
    for (const m of caps) {
      const cap = b[m.to];
      b[m.to] = b[m.from];
      b[m.from] = 0;
      let v = -Infinity;
      if (!inCheck(b, side)) v = cap * side === -K ? MATE : -quiesce(-side as Side, -beta, -alpha, depth - 1);
      b[m.from] = b[m.to];
      b[m.to] = cap;
      if (v >= beta) return v;
      if (v > alpha) alpha = v;
    }
    return alpha;
  };

  let best = root[Math.floor(random() * root.length)];
  for (let depth = 1; depth <= maxDepth; depth++) {
    try {
      let alpha = -Infinity;
      let depthBest = best;
      const ordered = [best, ...order(root.filter((m) => m !== best))];
      for (const m of ordered) {
        const cap = b[m.to];
        b[m.to] = b[m.from];
        b[m.from] = 0;
        // A little noise keeps the computer from playing the same game every
        // time. The window is widened by the noise so a cut-off bound can
        // never look better than the move already found.
        const noise = random() * 4;
        let v = -search(-s.turn as Side, depth - 1, -Infinity, noise - alpha) + noise;
        // Repeating a position heads for a draw: avoid it when ahead.
        const seen = s.history.filter((h) => h === `${-s.turn}:${b.join(',')}`).length;
        if (seen >= 2) v = Math.min(v, 0);
        else if (seen === 1) v -= 30;
        b[m.from] = b[m.to];
        b[m.to] = cap;
        if (v > alpha) {
          alpha = v;
          depthBest = m;
        }
      }
      best = depthBest;
      if (alpha > MATE / 2) break;
    } catch (e) {
      if (e !== TIMEOUT) throw e;
      // Restore the board after an aborted search.
      for (let i = 0; i < 90; i++) b[i] = s.board[i];
      break;
    }
  }
  return best;
}

const LEVEL: Record<DifficultySetting, [number, number, number]> = {
  easy: [1, 150, 0.35],
  normal: [3, 600, 0.05],
  hard: [6, 1400, 0],
};

export function chooseMove(s: XState, difficulty: DifficultySetting, random: () => number = Math.random): Move | null {
  const [depth, time, blunder] = LEVEL[difficulty];
  const moves = legalMoves(s);
  if (!moves.length) return null;
  if (random() < blunder) return moves[Math.floor(random() * moves.length)];
  return bestMove(s, depth, time, random);
}

export const PIECE_NAMES = ['', 'General', 'Advisor', 'Elephant', 'Horse', 'Chariot', 'Cannon', 'Soldier'];
export const RED_GLYPH = ['', '帥', '仕', '相', '傌', '俥', '炮', '兵'];
export const BLACK_GLYPH = ['', '將', '士', '象', '馬', '車', '砲', '卒'];
export const LETTER = ['', 'G', 'A', 'E', 'H', 'R', 'C', 'S'];
