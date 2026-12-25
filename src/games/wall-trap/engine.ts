import type { DifficultySetting } from '@/types';
import { baseState, clamp, emptyInput } from '../_shared/arcade/kit';
import type { BaseState, Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';

export const COLS = 40;
export const ROWS = 32;
export const CELL = 10;
export const W = COLS * CELL;
export const H = ROWS * CELL;
export const BALL_R = 4.5;
export const TARGET = 0.75;

export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/** One half of a wall being built: it grows from its start cell in one direction. */
export interface Half {
  cx: number;
  cy: number;
  dx: number;
  dy: number;
  /** Cells covered so far, counting the start cell. */
  len: number;
  done: boolean;
  dead: boolean;
}

interface Tuning {
  speed: number;
  grow: number;
}

export const TUNING: Record<DifficultySetting, Tuning> = {
  easy: { speed: 100, grow: 17 },
  normal: { speed: 135, grow: 15 },
  hard: { speed: 165, grow: 13 },
};

export interface State extends BaseState {
  difficulty: DifficultySetting;
  random: () => number;
  level: number;
  /** 1 = solid (built or captured). */
  cells: Uint8Array;
  balls: Ball[];
  halves: Half[];
  vertical: boolean;
  lives: number;
  cursorX: number;
  cursorY: number;
  cursorT: number;
  pending: { x: number; y: number } | null;
  levelTime: number;
  between: number;
  cleared: number;
  bestPercent: number;
  walls: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
  /** Tests and demos: builds walls by itself. */
  autoPlay?: boolean;
}

export const cellAt = (x: number, y: number) => y * COLS + x;
export const solid = (s: State, x: number, y: number) => x < 0 || y < 0 || x >= COLS || y >= ROWS || s.cells[cellAt(x, y)] === 1;

export function filledPercent(s: State): number {
  let n = 0;
  for (let i = 0; i < s.cells.length; i++) n += s.cells[i];
  return n / s.cells.length;
}

function loadLevel(s: State) {
  s.cells = new Uint8Array(COLS * ROWS);
  s.halves = [];
  s.lives = s.level + 2;
  s.levelTime = 0;
  const speed = TUNING[s.difficulty].speed * (1 + s.level * 0.03);
  s.balls = Array.from({ length: s.level + 2 }, () => ({
    x: 30 + s.random() * (W - 60),
    y: 30 + s.random() * (H - 60),
    vx: (s.random() < 0.5 ? -1 : 1) * speed * 0.7071,
    vy: (s.random() < 0.5 ? -1 : 1) * speed * 0.7071,
  }));
}

export function create(difficulty: DifficultySetting, random: () => number): State {
  const s: State = {
    ...baseState(),
    difficulty,
    random,
    level: 0,
    cells: new Uint8Array(COLS * ROWS),
    balls: [],
    halves: [],
    vertical: true,
    lives: 2,
    cursorX: COLS / 2,
    cursorY: ROWS / 2,
    cursorT: 0,
    pending: null,
    levelTime: 0,
    between: 0,
    cleared: 0,
    bestPercent: 0,
    walls: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
  };
  loadLevel(s);
  return s;
}

/** The cells a half covers right now. */
export function halfCells(h: Half): [number, number][] {
  const out: [number, number][] = [];
  for (let k = 0; k < Math.ceil(h.len); k++) out.push([h.cx + h.dx * k, h.cy + h.dy * k]);
  return out;
}

export const building = (s: State) => s.halves.some((h) => !h.done && !h.dead);

/** Starts a wall at a cell, growing both ways. Returns false if it cannot start there. */
export function startWall(s: State, cx: number, cy: number, vertical: boolean): boolean {
  // A click mapped from a zero-size canvas can be NaN; only whole cells on the field count.
  if (!Number.isInteger(cx) || !Number.isInteger(cy) || building(s) || solid(s, cx, cy)) return false;
  // The start cell must be free of balls too.
  const x0 = cx * CELL;
  const y0 = cy * CELL;
  if (s.balls.some((b) => b.x + BALL_R > x0 && b.x - BALL_R < x0 + CELL && b.y + BALL_R > y0 && b.y - BALL_R < y0 + CELL)) return false;
  const [dx, dy] = vertical ? [0, 1] : [1, 0];
  s.halves = [
    { cx, cy, dx: -dx, dy: -dy, len: 1, done: false, dead: false },
    { cx, cy, dx, dy, len: 1, done: false, dead: false },
  ];
  s.walls++;
  s.events.push('click');
  return true;
}

/** How many cells a half can cover before it meets something solid. */
export function freeRun(s: State, h: Half): number {
  let k = 1;
  while (k <= COLS + ROWS && !solid(s, h.cx + h.dx * k, h.cy + h.dy * k)) k++;
  return k;
}

function ballTouchesCell(b: Ball, x: number, y: number) {
  return b.x + BALL_R > x * CELL && b.x - BALL_R < (x + 1) * CELL && b.y + BALL_R > y * CELL && b.y - BALL_R < (y + 1) * CELL;
}

/** Fills every empty area that no ball can reach. */
export function capture(s: State): number {
  const seen = new Uint8Array(COLS * ROWS);
  const queue: number[] = [];
  const growing = new Set<number>();
  for (const h of s.halves) if (!h.done && !h.dead) for (const [x, y] of halfCells(h)) growing.add(cellAt(x, y));
  for (const b of s.balls) {
    const cx = clamp(Math.floor(b.x / CELL), 0, COLS - 1);
    const cy = clamp(Math.floor(b.y / CELL), 0, ROWS - 1);
    const c = cellAt(cx, cy);
    if (!s.cells[c] && !seen[c]) {
      seen[c] = 1;
      queue.push(c);
    }
  }
  for (let qi = 0; qi < queue.length; qi++) {
    const c = queue[qi];
    const x = c % COLS;
    const y = (c - x) / COLS;
    for (const [nx, ny] of [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ]) {
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const n = cellAt(nx, ny);
      if (seen[n] || s.cells[n]) continue;
      seen[n] = 1;
      queue.push(n);
    }
  }
  let gained = 0;
  for (let i = 0; i < s.cells.length; i++) {
    if (!s.cells[i] && !seen[i] && !growing.has(i)) {
      s.cells[i] = 1;
      gained++;
    }
  }
  return gained;
}

function completeHalf(s: State, h: Half) {
  h.done = true;
  for (const [x, y] of halfCells(h)) s.cells[cellAt(x, y)] = 1;
  const gained = capture(s);
  s.score += (gained + Math.ceil(h.len)) * (s.level + 1);
  s.events.push(gained > 20 ? 'success' : 'tick');
  const p = filledPercent(s);
  s.bestPercent = Math.max(s.bestPercent, p);
  if (p >= TARGET && !building(s)) finishLevel(s);
}

function finishLevel(s: State) {
  const p = filledPercent(s);
  const bonus = Math.round((p - TARGET) * 100) * 20 * (s.level + 1) + s.lives * 100 * (s.level + 1) + Math.max(0, 120 - Math.round(s.levelTime)) * 5;
  s.score += bonus;
  s.cleared++;
  s.banner = `Level ${s.level + 1} cleared! +${bonus}`;
  s.bannerT = 2;
  s.between = 2;
  s.halves = [];
  s.events.push('levelComplete');
}

function loseLife(s: State, h: Half) {
  h.dead = true;
  s.lives--;
  const [x, y] = [h.cx + h.dx * (Math.ceil(h.len) - 1), h.cy + h.dy * (Math.ceil(h.len) - 1)];
  burst(s.sparks, x * CELL + 5, y * CELL + 5, '#f87171', 14, 140, s.random);
  s.events.push('hit');
  if (s.lives <= 0) {
    s.over = true;
    s.events.push('gameOver');
  }
}

function moveBalls(s: State, dt: number) {
  for (const b of s.balls) {
    const steps = Math.max(1, Math.ceil((Math.max(Math.abs(b.vx), Math.abs(b.vy)) * dt) / 3));
    const h = dt / steps;
    for (let k = 0; k < steps; k++) {
      for (const axis of ['x', 'y'] as const) {
        const v = axis === 'x' ? b.vx : b.vy;
        const old = b[axis];
        b[axis] += v * h;
        const x0 = Math.floor((b.x - BALL_R) / CELL);
        const x1 = Math.floor((b.x + BALL_R - 0.001) / CELL);
        const y0 = Math.floor((b.y - BALL_R) / CELL);
        const y1 = Math.floor((b.y + BALL_R - 0.001) / CELL);
        let hit = false;
        for (let y = y0; y <= y1 && !hit; y++) for (let x = x0; x <= x1 && !hit; x++) if (solid(s, x, y)) hit = true;
        if (hit) {
          b[axis] = old;
          if (axis === 'x') b.vx = -b.vx;
          else b.vy = -b.vy;
        }
      }
    }
  }
}

/** Autopilot: try walls on a copy of the field and keep one that finishes safely and gains the most. */
export function autoMove(s: State): { x: number; y: number; vertical: boolean } | null {
  let best: { x: number; y: number; vertical: boolean } | null = null;
  let bestV = 0;
  for (let k = 0; k < 24; k++) {
    const x = Math.floor(s.random() * COLS);
    const y = Math.floor(s.random() * ROWS);
    const vertical = s.random() < 0.5;
    if (solid(s, x, y)) continue;
    const copy: State = {
      ...s,
      cells: s.cells.slice(),
      balls: s.balls.map((b) => ({ ...b })),
      halves: [],
      events: [],
      sparks: [],
      autoPlay: false,
      random: () => 0.5,
    };
    if (!startWall(copy, x, y, vertical)) continue;
    const before = filledPercent(copy);
    const input = emptyInput();
    for (let t = 0; t < 4 && building(copy) && copy.lives === s.lives; t += 1 / 30) update(copy, 1 / 30, input);
    if (copy.lives < s.lives) continue;
    const v = filledPercent(copy) - before + s.random() * 0.002;
    if (v > bestV) {
      bestV = v;
      best = { x, y, vertical };
    }
  }
  return best;
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 120);
  if (s.bannerT > 0) s.bannerT -= dt;
  if (s.between > 0) {
    s.between -= dt;
    if (s.between <= 0) {
      s.level++;
      loadLevel(s);
    }
    return;
  }
  s.levelTime += dt;

  // Orientation and cursor.
  if (input.pressed.has('action2')) s.vertical = !s.vertical;
  s.cursorT -= dt;
  const dirs: [string, number, number][] = [
    ['left', -1, 0],
    ['right', 1, 0],
    ['up', 0, -1],
    ['down', 0, 1],
  ];
  for (const [a, dx, dy] of dirs) {
    const act = a as 'left' | 'right' | 'up' | 'down';
    if (input.pressed.has(act) || (input.held.has(act) && s.cursorT <= 0)) {
      s.cursorX = clamp(s.cursorX + dx, 0, COLS - 1);
      s.cursorY = clamp(s.cursorY + dy, 0, ROWS - 1);
      s.cursorT = input.pressed.has(act) ? 0.25 : 0.06;
    }
  }
  const p = input.pointer;
  if (p.active && (p.type === 'mouse' || p.type === undefined) && !p.down && Number.isFinite(p.x) && Number.isFinite(p.y)) {
    s.cursorX = clamp(Math.floor(p.x / CELL), 0, COLS - 1);
    s.cursorY = clamp(Math.floor(p.y / CELL), 0, ROWS - 1);
  }
  if (s.autoPlay) {
    if (!building(s)) {
      const m = autoMove(s);
      if (m) startWall(s, m.x, m.y, m.vertical);
    }
  } else {
    if (input.pressed.has('action')) startWall(s, s.cursorX, s.cursorY, s.vertical);
    if (p.pressed) s.pending = { x: p.x, y: p.y };
    if (p.released && s.pending) {
      const dx = p.x - s.pending.x;
      const dy = p.y - s.pending.y;
      // A swipe picks the direction; a plain tap uses the current one.
      const vertical = Math.hypot(dx, dy) >= 10 ? Math.abs(dy) > Math.abs(dx) : s.vertical;
      if (Math.hypot(dx, dy) >= 10) s.vertical = vertical;
      const cx = clamp(Math.floor(s.pending.x / CELL), 0, COLS - 1);
      const cy = clamp(Math.floor(s.pending.y / CELL), 0, ROWS - 1);
      startWall(s, cx, cy, vertical);
      s.pending = null;
    }
  }

  moveBalls(s, dt);

  // Grow the walls; a ball touching a growing half breaks it.
  const grow = TUNING[s.difficulty].grow * dt;
  for (const h of s.halves) {
    if (h.done || h.dead) continue;
    for (const b of s.balls) {
      if (halfCells(h).some(([x, y]) => ballTouchesCell(b, x, y))) {
        loseLife(s, h);
        if (s.over) return;
        break;
      }
    }
    if (h.dead) continue;
    const limit = freeRun(s, h);
    h.len = Math.min(h.len + grow, limit);
    if (h.len >= limit) {
      completeHalf(s, h);
      if (s.between > 0) return;
    }
  }
  if (!building(s) && s.halves.length) {
    s.halves = s.halves.filter((h) => !h.done && !h.dead);
    if (filledPercent(s) >= TARGET) finishLevel(s);
  }
}
