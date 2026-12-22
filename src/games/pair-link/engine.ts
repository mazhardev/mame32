import type { DifficultySetting } from '@/types';
import { shuffleWith } from '@/utils/random';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';

export const W = 360;
export const H = 600;
export const TOP = 64;
export const BOTTOM = 560;
export const ICONS = ['🐼', '🦊', '🐸', '🐙', '🦁', '🐧', '🐢', '🦉', '🐝', '🦋', '🐳', '🦄', '🍓', '🍋', '🍇', '🥝', '🍑', '🌵', '🌻', '🍄', '⭐', '🎈', '🎲', '🔔'];

export type Gravity = 'none' | 'down' | 'up' | 'left' | 'right';
export const LEVELS: { cols: number; rows: number; kinds: number; gravity: Gravity }[] = [
  { cols: 6, rows: 6, kinds: 9, gravity: 'none' },
  { cols: 6, rows: 8, kinds: 12, gravity: 'none' },
  { cols: 6, rows: 8, kinds: 14, gravity: 'down' },
  { cols: 7, rows: 8, kinds: 14, gravity: 'none' },
  { cols: 7, rows: 8, kinds: 16, gravity: 'left' },
  { cols: 6, rows: 10, kinds: 15, gravity: 'down' },
  { cols: 7, rows: 10, kinds: 17, gravity: 'none' },
  { cols: 7, rows: 10, kinds: 18, gravity: 'up' },
  { cols: 8, rows: 10, kinds: 20, gravity: 'down' },
  { cols: 8, rows: 10, kinds: 20, gravity: 'right' },
  { cols: 8, rows: 11, kinds: 22, gravity: 'down' },
  { cols: 8, rows: 12, kinds: 24, gravity: 'left' },
];
export const LEVEL_COUNT = LEVELS.length;

/**
 * The board is stored with an empty ring around it (paths may run round
 * the outside), as (rows + 2) × (cols + 2) cells; -1 is empty.
 */
export interface Board {
  cols: number;
  rows: number;
  cells: number[];
}

export const gw = (b: Board) => b.cols + 2;
export const idx = (b: Board, r: number, c: number) => (r + 1) * gw(b) + (c + 1);

export function makeBoard(level: number, random: () => number): Board {
  const { cols, rows, kinds } = LEVELS[level];
  const icons: number[] = [];
  for (let k = 0; icons.length < cols * rows; k++) icons.push(k % kinds, k % kinds);
  const b: Board = { cols, rows, cells: new Array((rows + 2) * (cols + 2)).fill(-1) };
  const order = shuffleWith(icons, random);
  let k = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) b.cells[idx(b, r, c)] = order[k++];
  if (!findPair(b)) shuffleBoard(b, random);
  return b;
}

const DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

/**
 * The shortest link between two cells with at most two turns through empty
 * cells (or null). Returned as a list of grid corner points (row, col in
 * ring coordinates).
 */
export function link(b: Board, a: number, z: number): [number, number][] | null {
  if (a === z || b.cells[a] < 0 || b.cells[a] !== b.cells[z]) return null;
  const w = gw(b);
  const h = b.rows + 2;
  const best = new Map<string, number>();
  type Node = { i: number; d: number; turns: number; path: [number, number][] };
  const ar = Math.floor(a / w);
  const ac = a % w;
  let queue: Node[] = [];
  for (let d = 0; d < 4; d++) queue.push({ i: a, d, turns: 0, path: [[ar, ac]] });
  while (queue.length) {
    const next: Node[] = [];
    for (const n of queue) {
      let r = Math.floor(n.i / w);
      let c = n.i % w;
      // Slide straight in the current direction.
      for (;;) {
        r += DIRS[n.d][0];
        c += DIRS[n.d][1];
        if (r < 0 || c < 0 || r >= h || c >= w) break;
        const i = r * w + c;
        if (i === z) return [...n.path, [r, c]];
        if (b.cells[i] >= 0) break;
        if (n.turns < 2) {
          for (let d = 0; d < 4; d++) {
            if (d === n.d || d === (n.d ^ 1)) continue;
            const key = `${i}-${d}`;
            if ((best.get(key) ?? 9) <= n.turns + 1) continue;
            best.set(key, n.turns + 1);
            next.push({ i, d, turns: n.turns + 1, path: [...n.path, [r, c]] });
          }
        }
      }
    }
    queue = next;
  }
  return null;
}

/** Any pair that can be linked, or null when the board is stuck. */
export function findPair(b: Board): [number, number] | null {
  const by = new Map<number, number[]>();
  b.cells.forEach((v, i) => v >= 0 && by.set(v, [...(by.get(v) ?? []), i]));
  for (const list of by.values()) {
    for (let x = 0; x < list.length; x++) for (let y = x + 1; y < list.length; y++) if (link(b, list[x], list[y])) return [list[x], list[y]];
  }
  return null;
}

export function shuffleBoard(b: Board, random: () => number) {
  const spots = b.cells.flatMap((v, i) => (v >= 0 ? [i] : []));
  for (let t = 0; t < 60; t++) {
    const vals = shuffleWith(
      spots.map((i) => b.cells[i]),
      random,
    );
    spots.forEach((i, k) => (b.cells[i] = vals[k]));
    if (findPair(b) || spots.length === 0) return;
  }
}

/** Slides the remaining tiles towards the level's gravity side. */
export function applyGravity(b: Board, g: Gravity) {
  if (g === 'none') return;
  const vertical = g === 'down' || g === 'up';
  const lines = vertical ? b.cols : b.rows;
  const len = vertical ? b.rows : b.cols;
  for (let l = 0; l < lines; l++) {
    const at = (k: number) => (vertical ? idx(b, k, l) : idx(b, l, k));
    const vals: number[] = [];
    for (let k = 0; k < len; k++) if (b.cells[at(k)] >= 0) vals.push(b.cells[at(k)]);
    const toEnd = g === 'down' || g === 'right';
    for (let k = 0; k < len; k++) {
      const j = toEnd ? k - (len - vals.length) : k;
      b.cells[at(k)] = j >= 0 && j < vals.length ? vals[j] : -1;
    }
  }
}

export const tilesLeft = (b: Board) => b.cells.filter((v) => v >= 0).length;

/* ------------------------------------------------------------- the game */

export interface Flash {
  points: [number, number][];
  t: number;
}

export interface State extends LevelState {
  random: () => number;
  board: Board;
  picked: number;
  timeLeft: number;
  timeMax: number;
  hints: number;
  shuffles: number;
  hint: [number, number] | null;
  flash: Flash[];
  sparks: Spark[];
  combo: number;
  lastMatch: number;
  bestCombo: number;
  pairs: number;
  banner: string;
  bannerT: number;
  /** Seconds of the level's opening banner, while the clock waits. */
  introT: number;
  autoPlay?: boolean;
}

const TIME_PER_PAIR: Record<DifficultySetting, number> = { easy: 7, normal: 5, hard: 3.6 };

export function geometry(b: Board) {
  const cw = Math.min(46, (W - 8) / (b.cols + 2), (BOTTOM - TOP) / ((b.rows + 2) * 1.15));
  const ch = cw * 1.15;
  const x0 = (W - cw * (b.cols + 2)) / 2;
  const y0 = TOP + (BOTTOM - TOP - ch * (b.rows + 2)) / 2;
  return { cw, ch, x0, y0 };
}

export function loadLevel(s: State) {
  s.board = makeBoard(s.levelIndex, s.random);
  s.timeMax = (tilesLeft(s.board) / 2) * TIME_PER_PAIR[s.difficulty];
  s.timeLeft = s.timeMax;
  s.picked = -1;
  s.hint = null;
  s.banner = `Level ${s.levelIndex + 1}${LEVELS[s.levelIndex].gravity !== 'none' ? ` · tiles slide ${LEVELS[s.levelIndex].gravity}` : ''}`;
  s.bannerT = 1.2;
  s.introT = 1.2;
}

export function create(difficulty: DifficultySetting, random: () => number, start = 0): State {
  const s = {
    ...baseState(),
    difficulty,
    random,
    levelIndex: clamp(start, 0, LEVEL_COUNT - 1),
    reached: Math.max(0, start),
    cleared: 0,
    won: false,
    cause: '',
    hints: 3,
    shuffles: 3,
    flash: [],
    sparks: [],
    combo: 0,
    lastMatch: -9,
    bestCombo: 0,
    pairs: 0,
    banner: '',
    bannerT: 0,
    introT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

export function cellAt(s: State, x: number, y: number): number {
  const { cw, ch, x0, y0 } = geometry(s.board);
  const c = Math.floor((x - x0) / cw) - 1;
  const r = Math.floor((y - y0) / ch) - 1;
  if (r < 0 || c < 0 || r >= s.board.rows || c >= s.board.cols) return -1;
  return idx(s.board, r, c);
}

/** Tries to link the picked tile with another; returns true when a pair goes. */
export function tryPair(s: State, a: number, z: number): boolean {
  const path = link(s.board, a, z);
  if (!path) return false;
  const { cw, ch, x0, y0 } = geometry(s.board);
  s.board.cells[a] = -1;
  s.board.cells[z] = -1;
  s.flash.push({ points: path, t: 0.3 });
  for (const i of [a, z]) {
    const w = gw(s.board);
    burst(s.sparks, x0 + ((i % w) + 0.5) * cw, y0 + (Math.floor(i / w) + 0.5) * ch, '#fde047', 8, 110, s.random);
  }
  s.pairs++;
  s.combo = s.time - s.lastMatch < 3 ? s.combo + 1 : 1;
  s.lastMatch = s.time;
  s.bestCombo = Math.max(s.bestCombo, s.combo);
  s.score += 20 + Math.min(s.combo - 1, 8) * 5;
  s.hint = null;
  s.events.push(s.combo > 2 ? 'coin' : 'pop');
  if (!tilesLeft(s.board)) {
    s.score += Math.round(s.timeLeft * 4) + s.hints * 30 + s.shuffles * 30;
    nextLevel(s, LEVEL_COUNT, loadLevel);
    return true;
  }
  applyGravity(s.board, LEVELS[s.levelIndex].gravity);
  if (!findPair(s.board)) {
    shuffleBoard(s.board, s.random);
    s.banner = 'No moves left: reshuffled';
    s.bannerT = 1;
    s.events.push('whoosh');
  }
  return true;
}

export function giveHint(s: State): boolean {
  if (s.hints <= 0) return false;
  const p = findPair(s.board);
  if (!p) return false;
  s.hint = p;
  s.hints--;
  s.events.push('blip');
  return true;
}

export function reshuffle(s: State): boolean {
  if (s.shuffles <= 0) return false;
  shuffleBoard(s.board, s.random);
  s.shuffles--;
  s.picked = -1;
  s.hint = null;
  s.events.push('whoosh');
  return true;
}

export const HINT_BTN = { x: 12, y: 14, w: 84, h: 36 };
export const SHUFFLE_BTN = { x: W - 108, y: 14, w: 96, h: 36 };
const inBtn = (b: { x: number; y: number; w: number; h: number }, x: number, y: number) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 180);
  for (const f of s.flash) f.t -= dt;
  s.flash = s.flash.filter((f) => f.t > 0);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
  }
  if (s.introT > 0) {
    s.introT -= dt;
    return;
  }
  s.timeLeft -= dt;
  if (s.timeLeft <= 0) {
    s.timeLeft = 0;
    loseRun(s, 'Out of time');
    return;
  }
  if (s.autoPlay) {
    const p = findPair(s.board);
    if (p) tryPair(s, p[0], p[1]);
    return;
  }
  if (input.pressed.has('action') && !giveHint(s)) s.events.push('blip');
  if (input.pressed.has('action2') && !reshuffle(s)) s.events.push('blip');
  const p = input.pointer;
  if (!p.pressed) return;
  if (inBtn(HINT_BTN, p.x, p.y)) {
    if (!giveHint(s)) s.events.push('blip');
    return;
  }
  if (inBtn(SHUFFLE_BTN, p.x, p.y)) {
    if (!reshuffle(s)) s.events.push('blip');
    return;
  }
  const i = cellAt(s, p.x, p.y);
  if (i < 0 || s.board.cells[i] < 0) return;
  if (s.picked < 0 || s.picked === i) {
    s.picked = s.picked === i ? -1 : i;
    s.events.push('click');
    return;
  }
  if (s.board.cells[s.picked] === s.board.cells[i] && tryPair(s, s.picked, i)) s.picked = -1;
  else {
    s.picked = i;
    s.events.push('blip');
  }
}
