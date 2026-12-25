import type { DifficultySetting } from '@/types';
import { baseState } from '../_shared/arcade/kit';
import type { BaseState, Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';

export const GRID = 44;
export const CELL = 10;
export const W = GRID * CELL;
export const H = GRID * CELL;
export const WINS = 3;

export type Dir = 0 | 1 | 2 | 3; // up, right, down, left
export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0];
export type Mode = 'pick' | 'cpu' | 'duo';

export interface Rider {
  id: number;
  x: number;
  y: number;
  dir: Dir;
  queue: Dir[];
  alive: boolean;
  human: boolean;
  color: string;
  name: string;
  /** Steps survived this round. */
  steps: number;
}

export const COLORS = ['#22d3ee', '#fb923c', '#a3e635', '#f472b6'];
const SPEED: Record<DifficultySetting, number> = { easy: 10, normal: 12.5, hard: 15 };
const RIVALS: Record<DifficultySetting, number> = { easy: 1, normal: 2, hard: 3 };

export const ONE_BTN = { x: W / 2 - 130, y: H / 2 - 20, w: 120, h: 64 };
export const TWO_BTN = { x: W / 2 + 10, y: H / 2 - 20, w: 120, h: 64 };

export interface State extends BaseState {
  difficulty: DifficultySetting;
  random: () => number;
  mode: Mode;
  /** grid[y * GRID + x] = rider id + 1, or 0 for empty. */
  grid: Uint8Array;
  riders: Rider[];
  wins: number[];
  round: number;
  clock: number;
  /** Countdown before a round starts, and the pause after it ends. */
  wait: number;
  roundOver: boolean;
  winner: number | null;
  matchWinner: number | null;
  banner: string;
  sparks: Spark[];
  survived: number;
  /** Tests and demos: the human rider steers like a computer one. */
  autoPlay?: boolean;
}

export const idx = (x: number, y: number) => y * GRID + x;
export const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < GRID && y < GRID;

export function create(difficulty: DifficultySetting, random: () => number): State {
  return {
    ...baseState(),
    difficulty,
    random,
    mode: 'pick',
    grid: new Uint8Array(GRID * GRID),
    riders: [],
    wins: [],
    round: 0,
    clock: 0,
    wait: 0,
    roundOver: false,
    winner: null,
    matchWinner: null,
    banner: '',
    sparks: [],
    survived: 0,
  };
}

const START: { x: number; y: number; dir: Dir }[] = [
  { x: 6, y: GRID - 8, dir: 0 },
  { x: GRID - 7, y: 7, dir: 2 },
  { x: GRID - 8, y: GRID - 7, dir: 3 },
  { x: 7, y: 6, dir: 1 },
];

export function startRound(s: State) {
  s.grid = new Uint8Array(GRID * GRID);
  const count = s.mode === 'duo' ? 2 : 1 + RIVALS[s.difficulty];
  s.riders = Array.from({ length: count }, (_, i) => {
    const st = START[i];
    const human = i === 0 || (s.mode === 'duo' && i === 1);
    const name = s.mode === 'duo' ? `Player ${i + 1}` : i === 0 ? 'You' : `Rider ${i}`;
    return { id: i, x: st.x, y: st.y, dir: st.dir, queue: [], alive: true, human, color: COLORS[i], name, steps: 0 };
  });
  for (const r of s.riders) s.grid[idx(r.x, r.y)] = r.id + 1;
  // Rounds are You against the computer (or Player 1 against Player 2).
  if (s.wins.length !== 2) s.wins = [0, 0];
  s.round++;
  s.clock = 0;
  s.wait = 1.6;
  s.roundOver = false;
  s.winner = null;
  s.banner = `Round ${s.round}`;
}

export function pickMode(s: State, mode: 'cpu' | 'duo') {
  s.mode = mode;
  s.wins = [];
  s.round = 0;
  startRound(s);
  s.events.push('select');
}

/** Queues a turn; turning straight back is ignored. */
export function turn(r: Rider, dir: Dir) {
  const last = r.queue.length ? r.queue[r.queue.length - 1] : r.dir;
  if (dir === last || (dir + 2) % 4 === last || r.queue.length >= 2) return;
  r.queue.push(dir);
}

/** Cells reachable from (x, y) without crossing a trail, up to `limit`. */
export function floodSize(grid: Uint8Array, x: number, y: number, limit: number, blocked?: Set<number>): number {
  if (!inside(x, y) || grid[idx(x, y)] || blocked?.has(idx(x, y))) return 0;
  const seen = new Uint8Array(GRID * GRID);
  const queue = [idx(x, y)];
  seen[queue[0]] = 1;
  for (let qi = 0; qi < queue.length && queue.length < limit; qi++) {
    const c = queue[qi];
    const cx = c % GRID;
    const cy = (c - cx) / GRID;
    for (let d = 0; d < 4; d++) {
      const nx = cx + DX[d];
      const ny = cy + DY[d];
      if (!inside(nx, ny)) continue;
      const n = idx(nx, ny);
      if (seen[n] || grid[n] || blocked?.has(n)) continue;
      seen[n] = 1;
      queue.push(n);
    }
  }
  return queue.length;
}

/** Cells this rider can reach before any rival (a simple Voronoi count). */
function territory(s: State, me: Rider, x: number, y: number): number {
  const dist = new Int16Array(GRID * GRID).fill(-1);
  const owner = new Int8Array(GRID * GRID).fill(-1);
  const queue: number[] = [];
  const seed = (cx: number, cy: number, who: number) => {
    const c = idx(cx, cy);
    if (dist[c] === 0 && owner[c] !== who) owner[c] = -2;
    else {
      dist[c] = 0;
      owner[c] = who;
      queue.push(c);
    }
  };
  seed(x, y, me.id);
  for (const r of s.riders) if (r.alive && r.id !== me.id) seed(r.x, r.y, r.id);
  let mine = 0;
  for (let qi = 0; qi < queue.length; qi++) {
    const c = queue[qi];
    const cx = c % GRID;
    const cy = (c - cx) / GRID;
    for (let d = 0; d < 4; d++) {
      const nx = cx + DX[d];
      const ny = cy + DY[d];
      if (!inside(nx, ny)) continue;
      const n = idx(nx, ny);
      if (s.grid[n]) continue;
      if (dist[n] === -1) {
        dist[n] = dist[c] + 1;
        owner[n] = owner[c];
        queue.push(n);
        if (owner[n] === me.id) mine++;
      } else if (dist[n] === dist[c] + 1 && owner[n] !== owner[c]) {
        if (owner[n] === me.id) mine--;
        owner[n] = -2;
      }
    }
  }
  return mine;
}

/** Computer steering: never crash if it can help it, and keep the most room. */
export function chooseDir(s: State, r: Rider, level: DifficultySetting): Dir {
  const options: Dir[] = [r.dir, ((r.dir + 1) % 4) as Dir, ((r.dir + 3) % 4) as Dir];
  // Cells other riders could step into next: treat them as risky.
  const danger = new Set<number>();
  for (const o of s.riders) if (o.alive && o.id !== r.id) for (let d = 0; d < 4; d++) danger.add(idx(o.x + DX[d], o.y + DY[d]));
  let best = r.dir;
  let bestScore = -Infinity;
  for (const d of options) {
    const nx = r.x + DX[d];
    const ny = r.y + DY[d];
    if (!inside(nx, ny) || s.grid[idx(nx, ny)]) continue;
    let score: number;
    if (level === 'easy') score = floodSize(s.grid, nx, ny, 40) + s.random() * 30;
    else if (level === 'normal') score = floodSize(s.grid, nx, ny, 400) + s.random() * 4;
    else {
      const room = floodSize(s.grid, nx, ny, 2000);
      score = (room < 60 ? room * 10 : territory(s, r, nx, ny) * 3 + room) + s.random() * 3;
    }
    if (danger.has(idx(nx, ny))) score -= level === 'easy' ? 5 : 40;
    if (d === r.dir) score += 1.5;
    if (score > bestScore) {
      bestScore = score;
      best = d;
    }
  }
  return best;
}

function crash(s: State, r: Rider) {
  if (!r.alive) return;
  r.alive = false;
  burst(s.sparks, r.x * CELL + CELL / 2, r.y * CELL + CELL / 2, r.color, 18, 160, s.random);
  s.events.push(r.human || s.mode === 'duo' ? 'explosion' : 'hit');
}

/** Moves every rider one cell, resolving crashes and head-on meetings. */
export function stepRiders(s: State) {
  const level = s.difficulty;
  for (const r of s.riders) {
    if (!r.alive) continue;
    if (!r.human || s.autoPlay) {
      const d = chooseDir(s, r, r.human ? 'hard' : level);
      if (d !== r.dir) r.queue = [d];
    }
    if (r.queue.length) r.dir = r.queue.shift()!;
  }
  const targets = new Map<number, Rider[]>();
  for (const r of s.riders) {
    if (!r.alive) continue;
    const nx = r.x + DX[r.dir];
    const ny = r.y + DY[r.dir];
    if (!inside(nx, ny) || s.grid[idx(nx, ny)]) {
      crash(s, r);
      continue;
    }
    const k = idx(nx, ny);
    targets.set(k, [...(targets.get(k) ?? []), r]);
  }
  for (const [k, list] of targets) {
    if (list.length > 1) {
      list.forEach((r) => crash(s, r));
      continue;
    }
    const r = list[0];
    if (!r.alive) continue;
    r.x = k % GRID;
    r.y = (k - r.x) / GRID;
    s.grid[k] = r.id + 1;
    r.steps++;
  }
}

function endRound(s: State) {
  const alive = s.riders.filter((r) => r.alive);
  s.roundOver = true;
  s.wait = 2;
  const you = s.riders[0];
  if (s.mode === 'cpu') {
    s.survived += you.steps;
    s.winner = you.alive ? 0 : alive.length ? 1 : null;
    if (you.alive) {
      s.wins[0]++;
      s.score += 100 + Math.round(you.steps / 2);
      s.banner = 'You win the round!';
      s.events.push('success');
    } else if (s.winner === 1) {
      s.wins[1]++;
      s.banner = 'You crashed! Point to the computer';
      s.events.push('failure');
    } else {
      s.banner = 'Everyone crashed! No point';
      s.events.push('failure');
    }
  } else {
    s.winner = alive.length === 1 ? alive[0].id : null;
    if (s.winner !== null) s.wins[s.winner]++;
    s.banner = s.winner !== null ? `${s.riders[s.winner].name} wins the round` : 'A draw!';
    s.events.push('success');
  }
  const champ = s.wins.findIndex((w) => w >= WINS);
  if (champ >= 0) {
    s.matchWinner = champ;
    s.banner = s.mode === 'cpu' ? (champ === 0 ? 'You win the match!' : 'The computer wins the match') : `${s.riders[champ].name} wins the match!`;
  }
}

/** Reads the keys and touches for one human rider. */
function steerHumans(s: State, input: Input) {
  const p1 = s.riders[0];
  const p2 = s.mode === 'duo' ? s.riders[1] : null;
  const k = input.keys;
  const map = (r: Rider | null, up: boolean, right: boolean, down: boolean, left: boolean) => {
    if (!r || !r.alive) return;
    if (up) turn(r, 0);
    if (right) turn(r, 1);
    if (down) turn(r, 2);
    if (left) turn(r, 3);
  };
  map(p1, k.has('w'), k.has('d'), k.has('s'), k.has('a'));
  const arrows = [k.has('ArrowUp'), k.has('ArrowRight'), k.has('ArrowDown'), k.has('ArrowLeft')] as const;
  if (p2) map(p2, ...arrows);
  else map(p1, ...arrows);
  // Touch D-pad buttons arrive as actions.
  map(p1, input.pressed.has('up'), input.pressed.has('right'), input.pressed.has('down'), input.pressed.has('left'));
  // Two players on one screen: each half of the screen turns its rider; top half left, bottom half right.
  if (input.pointer.pressed && s.mode === 'duo') {
    const r = input.pointer.x < W / 2 ? p1 : p2;
    if (r && r.alive) turn(r, ((r.dir + (input.pointer.y < H / 2 ? 3 : 1)) % 4) as Dir);
  }
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 0);
  if (s.mode === 'pick') {
    const hit = (b: typeof ONE_BTN) => input.pointer.pressed && input.pointer.x >= b.x && input.pointer.x <= b.x + b.w && input.pointer.y >= b.y && input.pointer.y <= b.y + b.h;
    if (s.autoPlay || input.keys.has('1') || hit(ONE_BTN)) pickMode(s, 'cpu');
    else if (input.keys.has('2') || hit(TWO_BTN)) pickMode(s, 'duo');
    return;
  }
  if (s.wait > 0) {
    s.wait -= dt;
    if (s.wait > 0) {
      // Let players set their first turn during the countdown.
      if (!s.roundOver) steerHumans(s, input);
      return;
    }
    if (s.roundOver) {
      if (s.matchWinner !== null) {
        s.over = true;
        s.events.push(s.mode === 'cpu' && s.matchWinner !== 0 ? 'gameOver' : 'levelComplete');
        return;
      }
      startRound(s);
      return;
    }
    s.banner = '';
  }
  steerHumans(s, input);
  s.clock += dt * SPEED[s.difficulty];
  while (s.clock >= 1 && !s.roundOver) {
    s.clock -= 1;
    stepRiders(s);
    const alive = s.riders.filter((r) => r.alive);
    const youDown = s.mode === 'cpu' && !s.riders[0].alive;
    if (alive.length <= 1 || youDown) endRound(s);
  }
}
