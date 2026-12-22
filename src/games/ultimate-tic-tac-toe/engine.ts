import type { DifficultySetting } from '@/types';

/**
 * Ultimate Tic-Tac-Toe. Cells are numbered board * 9 + square, both in
 * reading order. `small` holds each small board's result: 0 open, 1 or 2
 * won by that player, 3 full with no winner. `next` is the board the side to
 * move must play in, or -1 for any open board.
 */
export type Player = 1 | 2;

export interface UState {
  cells: number[];
  small: number[];
  next: number;
  turn: Player;
  /** 0 while playing, 1 or 2 for a winner, 3 for a draw. */
  winner: number;
  moves: number;
}

export const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function initial(): UState {
  return { cells: new Array(81).fill(0), small: new Array(9).fill(0), next: -1, turn: 1, winner: 0, moves: 0 };
}

function lineWinner(get: (i: number) => number): number {
  for (const [a, b, c] of LINES) {
    const v = get(a);
    if ((v === 1 || v === 2) && v === get(b) && v === get(c)) return v;
  }
  return 0;
}

export function legalMoves(s: UState): number[] {
  if (s.winner) return [];
  const out: number[] = [];
  for (let b = 0; b < 9; b++) {
    if (s.small[b] || (s.next >= 0 && s.next !== b)) continue;
    for (let q = 0; q < 9; q++) if (!s.cells[b * 9 + q]) out.push(b * 9 + q);
  }
  return out;
}

/** Plays in place (fast path for the search). */
export function playInPlace(s: UState, move: number) {
  const b = Math.floor(move / 9);
  const q = move % 9;
  s.cells[move] = s.turn;
  s.moves++;
  if (!s.small[b]) {
    const w = lineWinner((i) => s.cells[b * 9 + i]);
    if (w) s.small[b] = w;
    else if ([0, 1, 2, 3, 4, 5, 6, 7, 8].every((i) => s.cells[b * 9 + i])) s.small[b] = 3;
    if (s.small[b]) {
      const big = lineWinner((i) => s.small[i]);
      if (big) s.winner = big;
      else if (s.small.every(Boolean)) s.winner = 3;
    }
  }
  s.next = s.small[q] ? -1 : q;
  s.turn = s.turn === 1 ? 2 : 1;
}

export function play(s: UState, move: number): UState {
  if (!legalMoves(s).includes(move)) return s;
  const next: UState = { ...s, cells: s.cells.slice(), small: s.small.slice() };
  playInPlace(next, move);
  return next;
}

const clone = (s: UState): UState => ({ ...s, cells: s.cells.slice(), small: s.small.slice() });

/** A move that wins the whole game at once, if there is one. */
function winningMove(s: UState, moves: number[]): number | null {
  for (const m of moves) {
    const t = clone(s);
    playInPlace(t, m);
    if (t.winner === s.turn) return m;
  }
  return null;
}

function rollout(s: UState, random: () => number): number {
  const t = clone(s);
  while (!t.winner) {
    const ms = legalMoves(t);
    if (!ms.length) {
      t.winner = 3;
      break;
    }
    const win = random() < 0.5 ? winningMove(t, ms) : null;
    playInPlace(t, win ?? ms[Math.floor(random() * ms.length)]);
  }
  return t.winner;
}

interface Node {
  move: number;
  parent: Node | null;
  children: Node[];
  untried: number[];
  visits: number;
  /** Wins for the player who made `move`. */
  wins: number;
  player: Player;
}

/** Monte Carlo tree search with a time and playout budget. */
export function mcts(s: UState, budgetMs: number, maxPlayouts: number, random: () => number = Math.random): number {
  const moves = legalMoves(s);
  if (moves.length === 1) return moves[0];
  const win = winningMove(s, moves);
  if (win !== null) return win;
  const root: Node = { move: -1, parent: null, children: [], untried: moves.slice(), visits: 0, wins: 0, player: s.turn === 1 ? 2 : 1 };
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  let playouts = 0;
  while (playouts < maxPlayouts && (playouts % 32 !== 0 || now() - start < budgetMs)) {
    let node = root;
    const st = clone(s);
    while (!node.untried.length && node.children.length) {
      const logN = Math.log(node.visits);
      let best = node.children[0];
      let bestV = -Infinity;
      for (const c of node.children) {
        const v = c.wins / c.visits + 1.3 * Math.sqrt(logN / c.visits);
        if (v > bestV) {
          bestV = v;
          best = c;
        }
      }
      node = best;
      playInPlace(st, node.move);
    }
    if (node.untried.length && !st.winner) {
      const k = Math.floor(random() * node.untried.length);
      const m = node.untried.splice(k, 1)[0];
      const mover = st.turn;
      playInPlace(st, m);
      const child: Node = { move: m, parent: node, children: [], untried: legalMoves(st), visits: 0, wins: 0, player: mover };
      node.children.push(child);
      node = child;
    }
    const result = st.winner || rollout(st, random);
    for (let n: Node | null = node; n; n = n.parent) {
      n.visits++;
      if (result === n.player) n.wins += 1;
      else if (result === 3) n.wins += 0.5;
    }
    playouts++;
  }
  let best = root.children[0];
  for (const c of root.children) if (c.visits > best.visits) best = c;
  return best ? best.move : moves[0];
}

const BUDGET: Record<DifficultySetting, [number, number]> = { easy: [40, 120], normal: [250, 2500], hard: [700, 12000] };

export function chooseMove(s: UState, difficulty: DifficultySetting, random: () => number = Math.random): number {
  const moves = legalMoves(s);
  if (difficulty === 'easy' && random() < 0.35) return moves[Math.floor(random() * moves.length)];
  const [ms, playouts] = BUDGET[difficulty];
  return mcts(s, ms, playouts, random);
}

export const boardsWon = (s: UState, p: Player) => s.small.filter((v) => v === p).length;
