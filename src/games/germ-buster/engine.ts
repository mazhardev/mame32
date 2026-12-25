import type { DifficultySetting } from '@/types';
import { baseState } from '../_shared/arcade/kit';
import type { BaseState, Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';

export const COLS = 8;
export const ROWS = 16;
export const CELL = 22;
export const BX = 16;
export const BY = 36;
export const W = 320;
export const H = BY + ROWS * CELL + 14;
export const COLORS = 3;

/** Direction from one capsule half to its partner: 0 up, 1 right, 2 down, 3 left. */
export type Link = -1 | 0 | 1 | 2 | 3;
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

export interface Cell {
  kind: 'germ' | 'pill';
  color: number;
  link: Link;
  /** Seconds left of the clear flash; the cell is removed when it ends. */
  clearing?: number;
}

export interface Capsule {
  x: number;
  y: number;
  /** Where the second half sits relative to the first, as a Link direction. */
  rot: 0 | 1 | 2 | 3;
  colors: [number, number];
}

export type Phase = 'fall' | 'clear' | 'settle' | 'next';

interface Tuning {
  start: number;
  fall: number;
  mult: number;
}

export const TUNING: Record<DifficultySetting, Tuning> = {
  easy: { start: 0, fall: 0.85, mult: 1 },
  normal: { start: 2, fall: 0.6, mult: 2 },
  hard: { start: 4, fall: 0.42, mult: 3 },
};

export interface State extends BaseState {
  difficulty: DifficultySetting;
  random: () => number;
  grid: (Cell | null)[];
  cap: Capsule | null;
  next: [number, number];
  level: number;
  phase: Phase;
  fallT: number;
  timer: number;
  moveT: number;
  germsThisDrop: number;
  combo: number;
  cleared: number;
  germsKilled: number;
  bestCombo: number;
  pills: number;
  banner: string;
  bannerT: number;
  sparks: Spark[];
  /** Tests and demos: plays by itself. */
  autoPlay?: boolean;
  autoTarget?: { x: number; rot: 0 | 1 | 2 | 3 } | null;
}

export const at = (x: number, y: number) => y * COLS + x;
export const inside = (x: number, y: number) => x >= 0 && x < COLS && y >= 0 && y < ROWS;
export const germCount = (s: State) => s.grid.filter((c) => c && c.kind === 'germ' && !c.clearing).length;
export const levelGerms = (level: number) => Math.min(72, 4 + level * 4);

/** Fills the bottle with germs, never three of a colour in a row. */
export function placeGerms(s: State) {
  s.grid = new Array(COLS * ROWS).fill(null);
  const want = levelGerms(s.level);
  const top = Math.max(5, ROWS - 3 - Math.floor(s.level / 2) - 8);
  let placed = 0;
  for (let tries = 0; placed < want && tries < 5000; tries++) {
    const x = Math.floor(s.random() * COLS);
    const y = top + Math.floor(s.random() * (ROWS - top));
    if (s.grid[at(x, y)]) continue;
    const color = (placed + Math.floor(s.random() * 3)) % COLORS;
    const same = (dx: number, dy: number) => {
      const nx = x + dx;
      const ny = y + dy;
      return inside(nx, ny) && s.grid[at(nx, ny)]?.color === color;
    };
    if ((same(-1, 0) && same(-2, 0)) || (same(1, 0) && same(2, 0)) || (same(-1, 0) && same(1, 0))) continue;
    if ((same(0, -1) && same(0, -2)) || (same(0, 1) && same(0, 2)) || (same(0, -1) && same(0, 1))) continue;
    s.grid[at(x, y)] = { kind: 'germ', color, link: -1 };
    placed++;
  }
}

const randomPair = (random: () => number): [number, number] => [Math.floor(random() * COLORS), Math.floor(random() * COLORS)];

export function create(difficulty: DifficultySetting, random: () => number): State {
  const s: State = {
    ...baseState(),
    difficulty,
    random,
    grid: [],
    cap: null,
    next: randomPair(random),
    level: TUNING[difficulty].start,
    phase: 'next',
    fallT: 0,
    timer: 0.4,
    moveT: 0,
    germsThisDrop: 0,
    combo: 0,
    cleared: 0,
    germsKilled: 0,
    bestCombo: 0,
    pills: 0,
    banner: '',
    bannerT: 0,
    sparks: [],
  };
  placeGerms(s);
  s.banner = `Level ${s.level + 1}`;
  s.bannerT = 1.2;
  return s;
}

export function halves(c: Capsule): [number, number][] {
  return [
    [c.x, c.y],
    [c.x + DX[c.rot], c.y + DY[c.rot]],
  ];
}

/** Capsules may poke above the top of the bottle while they turn. */
export function fits(s: State, c: Capsule): boolean {
  return halves(c).every(([x, y]) => x >= 0 && x < COLS && y < ROWS && (y < 0 || !s.grid[at(x, y)]));
}

export const fallTime = (s: State) => Math.max(0.12, TUNING[s.difficulty].fall - s.level * 0.015);

function spawn(s: State) {
  const cap: Capsule = { x: 3, y: 0, rot: 1, colors: s.next };
  cap.rot = 1; // second half to the right
  s.next = randomPair(s.random);
  s.pills++;
  s.germsThisDrop = 0;
  s.combo = 0;
  s.autoTarget = null;
  if (!fits(s, cap)) {
    s.over = true;
    s.events.push('gameOver');
    return;
  }
  s.cap = cap;
  s.fallT = fallTime(s);
  s.phase = 'fall';
}

export function move(s: State, dx: number): boolean {
  if (!s.cap) return false;
  const c = { ...s.cap, x: s.cap.x + dx };
  if (!fits(s, c)) return false;
  s.cap = c;
  return true;
}

/** Turns the capsule a quarter, nudging it left or up if the turn would hit something. */
export function rotate(s: State, dir: 1 | -1): boolean {
  if (!s.cap) return false;
  const rot = ((s.cap.rot + dir + 4) % 4) as Capsule['rot'];
  for (const [kx, ky] of [
    [0, 0],
    [-1, 0],
    [1, 0],
    [0, -1],
  ]) {
    const c = { ...s.cap, rot, x: s.cap.x + kx, y: s.cap.y + ky };
    if (fits(s, c)) {
      s.cap = c;
      return true;
    }
  }
  return false;
}

/** Locks the falling capsule into the bottle. */
function lock(s: State) {
  const c = s.cap!;
  const [[ax, ay], [bx, by]] = halves(c);
  const linkA = c.rot as Link;
  const linkB = ((c.rot + 2) % 4) as Link;
  if (ay >= 0) s.grid[at(ax, ay)] = { kind: 'pill', color: c.colors[0], link: by >= 0 ? linkA : -1 };
  if (by >= 0) s.grid[at(bx, by)] = { kind: 'pill', color: c.colors[1], link: ay >= 0 ? linkB : -1 };
  s.cap = null;
  if (ay < 0 || by < 0) {
    // Locked poking out of the top: the bottle is full.
    s.over = true;
    s.events.push('gameOver');
    return;
  }
  s.events.push('click');
  resolve(s);
}

/** Finds every run of four or more of one colour and starts clearing it. Returns how many cells. */
export function findMatches(s: State): number {
  const marks = new Set<number>();
  const scan = (x0: number, y0: number, dx: number, dy: number, len: number) => {
    let run: number[] = [];
    let color = -1;
    for (let k = 0; k <= len; k++) {
      const x = x0 + dx * k;
      const y = y0 + dy * k;
      const cell = k < len ? s.grid[at(x, y)] : null;
      if (cell && cell.color === color && !cell.clearing) run.push(at(x, y));
      else {
        if (run.length >= 4) run.forEach((i) => marks.add(i));
        run = cell && !cell.clearing ? [at(x, y)] : [];
        color = cell && !cell.clearing ? cell.color : -1;
      }
    }
  };
  for (let y = 0; y < ROWS; y++) scan(0, y, 1, 0, COLS);
  for (let x = 0; x < COLS; x++) scan(x, 0, 0, 1, ROWS);
  for (const i of marks) {
    const cell = s.grid[i]!;
    cell.clearing = 0.25;
    if (cell.link >= 0) {
      // Its partner becomes a loose single half.
      const x = i % COLS;
      const y = (i - x) / COLS;
      const p = s.grid[at(x + DX[cell.link], y + DY[cell.link])];
      if (p) p.link = -1;
      cell.link = -1;
    }
  }
  return marks.size;
}

function resolve(s: State) {
  const n = findMatches(s);
  if (n) {
    s.phase = 'clear';
    s.timer = 0.25;
    let germs = 0;
    s.grid.forEach((c, i) => {
      if (c?.clearing && c.kind === 'germ') {
        germs++;
        const x = i % COLS;
        const y = (i - x) / COLS;
        burst(s.sparks, BX + x * CELL + CELL / 2, BY + y * CELL + CELL / 2, ['#f87171', '#facc15', '#60a5fa'][c.color], 6, 90, s.random);
      }
    });
    s.combo++;
    s.bestCombo = Math.max(s.bestCombo, s.combo);
    const mult = TUNING[s.difficulty].mult;
    for (let k = 0; k < germs; k++) {
      s.score += 100 * 2 ** Math.min(5, s.germsThisDrop) * mult;
      s.germsThisDrop++;
    }
    s.germsKilled += germs;
    s.events.push(germs ? 'success' : 'pop');
    if (s.combo > 1) {
      s.banner = `Combo ×${s.combo}!`;
      s.bannerT = 0.9;
    }
    return;
  }
  if (germCount(s) === 0) {
    s.cleared++;
    s.score += 1000 * (s.level + 1);
    s.banner = `Bottle clean! Level ${s.level + 2}`;
    s.bannerT = 1.6;
    s.events.push('levelComplete');
    s.level = Math.min(s.level + 1, 20);
    placeGerms(s);
    s.phase = 'next';
    s.timer = 1.4;
    return;
  }
  s.phase = 'next';
  s.timer = 0.12;
}

/** Drops every unsupported capsule piece by one row. Returns true if anything moved. */
export function settleStep(s: State): boolean {
  let moved = false;
  for (let y = ROWS - 2; y >= 0; y--) {
    for (let x = 0; x < COLS; x++) {
      const c = s.grid[at(x, y)];
      if (!c || c.kind !== 'pill') continue;
      if (c.link === 1 || c.link === 3) {
        // A side-by-side pair falls only when both halves are free; handle it from its left half.
        if (c.link === 3) continue;
        const p = s.grid[at(x + 1, y)];
        if (y + 1 < ROWS && !s.grid[at(x, y + 1)] && !s.grid[at(x + 1, y + 1)] && p) {
          s.grid[at(x, y + 1)] = c;
          s.grid[at(x + 1, y + 1)] = p;
          s.grid[at(x, y)] = null;
          s.grid[at(x + 1, y)] = null;
          moved = true;
        }
        continue;
      }
      // The top half of an upright pair (partner below) moves with its bottom half.
      if (c.link === 2) continue;
      if (s.grid[at(x, y + 1)]) continue;
      s.grid[at(x, y + 1)] = c;
      s.grid[at(x, y)] = null;
      if (c.link === 0) {
        s.grid[at(x, y)] = s.grid[at(x, y - 1)];
        s.grid[at(x, y - 1)] = null;
      }
      moved = true;
    }
  }
  return moved;
}

/** Autopilot: tries every column and turn, and scores the bottle after the drop. */
export function planMove(s: State): { x: number; rot: 0 | 1 | 2 | 3 } {
  const cap = s.cap!;
  let best = { x: cap.x, rot: cap.rot };
  let bestV = -Infinity;
  for (const rot of [0, 1, 2, 3] as const) {
    for (let x = -1; x <= COLS; x++) {
      let c: Capsule = { ...cap, x, rot, y: 0 };
      if (!fits(s, c)) continue;
      while (fits(s, { ...c, y: c.y + 1 })) c = { ...c, y: c.y + 1 };
      let v = 0;
      for (const [[hx, hy], color] of halves(c).map((h, i) => [h, c.colors[i]] as const)) {
        v += hy * 0.6;
        for (let d = 0; d < 4; d++) {
          // Count matching neighbours along each line, germs worth more.
          let run = 0;
          let germs = 0;
          for (let k = 1; k < 4; k++) {
            const nx = hx + DX[d] * k;
            const ny = hy + DY[d] * k;
            if (!inside(nx, ny)) break;
            const n = s.grid[at(nx, ny)];
            if (!n || n.color !== color) break;
            run++;
            if (n.kind === 'germ') germs++;
          }
          v += run * 3 + germs * 4 + (run >= 3 ? 40 : 0);
        }
        // Covering a germ of another colour is bad.
        const below = inside(hx, hy + 1) ? s.grid[at(hx, hy + 1)] : null;
        if (below && below.color !== color) v -= 6;
      }
      if (c.colors[0] === c.colors[1] && (rot === 1 || rot === 3)) v += 1;
      if (v > bestV) {
        bestV = v;
        best = { x, rot };
      }
    }
  }
  return best;
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 160);
  if (s.bannerT > 0) s.bannerT -= dt;

  if (s.phase === 'next') {
    s.timer -= dt;
    if (s.timer <= 0) spawn(s);
    return;
  }
  if (s.phase === 'clear') {
    s.timer -= dt;
    if (s.timer <= 0) {
      for (let i = 0; i < s.grid.length; i++) if (s.grid[i]?.clearing) s.grid[i] = null;
      s.phase = 'settle';
      s.timer = 0.07;
    }
    return;
  }
  if (s.phase === 'settle') {
    s.timer -= dt;
    if (s.timer <= 0) {
      s.timer = 0.07;
      if (!settleStep(s)) resolve(s);
    }
    return;
  }

  // Falling capsule.
  if (!s.cap) return;
  let soft = false;
  if (s.autoPlay) {
    s.autoTarget ??= planMove(s);
    const t = s.autoTarget;
    if (s.cap.rot !== t.rot) rotate(s, 1);
    else if (s.cap.x < t.x) move(s, 1);
    else if (s.cap.x > t.x) move(s, -1);
    else soft = true;
  } else {
    s.moveT -= dt;
    for (const [a, d] of [
      ['left', -1],
      ['right', 1],
    ] as const) {
      if (input.pressed.has(a) || (input.held.has(a) && s.moveT <= 0)) {
        if (move(s, d)) s.events.push('tick');
        s.moveT = input.pressed.has(a) ? 0.18 : 0.06;
      }
    }
    if ((input.pressed.has('up') || input.pressed.has('action')) && rotate(s, 1)) s.events.push('blip');
    if (input.pressed.has('action2') && rotate(s, -1)) s.events.push('blip');
    soft = input.held.has('down');
  }
  s.fallT -= dt * (soft ? 12 : 1);
  if (s.fallT <= 0) {
    s.fallT = fallTime(s);
    const down = { ...s.cap, y: s.cap.y + 1 };
    if (fits(s, down)) s.cap = down;
    else lock(s);
  }
}
