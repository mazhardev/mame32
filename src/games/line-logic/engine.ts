import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';
import { LEVELS } from './levels';
import type { Seg } from './levels';

export const W = 360;
export const H = 600;
export const LEVEL_COUNT = LEVELS.length;
export const BALL_R = 11;
export const LINE_T = 5;
const GRAVITY = 900;
const MAX_TIME = 9;
export const GO_BTN = { x: W - 104, y: 548, w: 92, h: 42 };
export const CLEAR_BTN = { x: 12, y: 548, w: 92, h: 42 };

export type Pt = { x: number; y: number };

export interface State extends LevelState {
  random: () => number;
  phase: 'draw' | 'roll' | 'done';
  strokes: Pt[][];
  drawing: boolean;
  inkUsed: number;
  inkMax: number;
  ball: { x: number; y: number; vx: number; vy: number };
  rollT: number;
  inCupT: number;
  tries: number;
  triesMax: number;
  failed: boolean;
  outcomeT: number;
  firstTry: number;
  missed: boolean;
  sparks: Spark[];
  banner: string;
  bannerT: number;
  message: string;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { ink: 1.8, tries: 0, ghost: true };
  if (d === 'hard') return { ink: 1.2, tries: 3, ghost: false };
  return { ink: 1.45, tries: 5, ghost: false };
}

export function strokeLength(pts: [number, number][]) {
  let n = 0;
  for (let k = 1; k < pts.length; k++) n += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
  return n;
}

export function inkFor(index: number, d: DifficultySetting) {
  const total = LEVELS[index].solution.reduce((a, p) => a + strokeLength(p), 0);
  return Math.max(180, Math.ceil(total * tune(d).ink));
}

function closest(px: number, py: number, sg: Seg) {
  const dx = sg.x2 - sg.x1;
  const dy = sg.y2 - sg.y1;
  const len2 = dx * dx + dy * dy || 1;
  const t = clamp(((px - sg.x1) * dx + (py - sg.y1) * dy) / len2, 0, 1);
  return { x: sg.x1 + dx * t, y: sg.y1 + dy * t };
}

export function cupWalls(index: number): Seg[] {
  const c = LEVELS[index].cup;
  return [
    { x1: c.x, y1: c.y, x2: c.x, y2: c.y + c.h },
    { x1: c.x, y1: c.y + c.h, x2: c.x + c.w, y2: c.y + c.h },
    { x1: c.x + c.w, y1: c.y + c.h, x2: c.x + c.w, y2: c.y },
  ];
}

export function solid(s: State): Seg[] {
  const out: Seg[] = [...LEVELS[s.levelIndex].walls, ...cupWalls(s.levelIndex), { x1: 0, y1: -400, x2: 0, y2: H }, { x1: W, y1: -400, x2: W, y2: H }];
  for (const st of s.strokes) for (let k = 1; k < st.length; k++) out.push({ x1: st[k - 1].x, y1: st[k - 1].y, x2: st[k].x, y2: st[k].y });
  return out;
}

function resetBall(s: State) {
  const b = LEVELS[s.levelIndex].ball;
  s.ball = { x: b.x, y: b.y, vx: 0, vy: 0 };
}

export function loadLevel(s: State) {
  s.phase = 'draw';
  s.strokes = [];
  s.drawing = false;
  s.inkUsed = 0;
  s.inkMax = inkFor(s.levelIndex, s.difficulty);
  s.triesMax = tune(s.difficulty).tries;
  s.tries = 0;
  s.rollT = 0;
  s.inCupT = 0;
  s.outcomeT = 0;
  s.failed = false;
  s.missed = false;
  s.message = '';
  resetBall(s);
  s.banner = LEVELS[s.levelIndex].name;
  s.bannerT = 0.9;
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
    firstTry: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

/** True if ink may go here: not on the ball, not inside the cup and not off the board. */
export function canInk(s: State, x: number, y: number) {
  const l = LEVELS[s.levelIndex];
  if (x < 2 || x > W - 2 || y < 40 || y > H - 64) return false;
  if (Math.hypot(x - l.ball.x, y - l.ball.y) < BALL_R + 10) return false;
  const c = l.cup;
  return !(x > c.x + 4 && x < c.x + c.w - 4 && y > c.y + 4 && y < c.y + c.h + 4);
}

export function startStroke(s: State, x: number, y: number) {
  if (s.phase !== 'draw' || !canInk(s, x, y) || s.inkUsed >= s.inkMax) return false;
  s.strokes.push([{ x, y }]);
  s.drawing = true;
  return true;
}

/** Extends the newest stroke while ink lasts. */
export function addPoint(s: State, x: number, y: number) {
  const st = s.strokes[s.strokes.length - 1];
  if (s.phase !== 'draw' || !s.drawing || !st) return false;
  const last = st[st.length - 1];
  const d = Math.hypot(x - last.x, y - last.y);
  if (d < 5 || s.inkUsed + d > s.inkMax) return false;
  const steps = Math.ceil(d / 8);
  for (let k = 1; k <= steps; k++) if (!canInk(s, last.x + ((x - last.x) * k) / steps, last.y + ((y - last.y) * k) / steps)) return false;
  s.inkUsed += d;
  st.push({ x, y });
  return true;
}

export function endStroke(s: State) {
  s.drawing = false;
  const st = s.strokes[s.strokes.length - 1];
  if (st && st.length < 2) s.strokes.pop();
}

/** Draws a whole stroke through the given points (hints, tests and the bot). */
export function drawStroke(s: State, pts: [number, number][]) {
  if (!startStroke(s, pts[0][0], pts[0][1])) return false;
  for (let k = 1; k < pts.length; k++) {
    const [ax, ay] = pts[k - 1];
    const [bx, by] = pts[k];
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 10));
    for (let j = 1; j <= steps; j++) addPoint(s, ax + ((bx - ax) * j) / steps, ay + ((by - ay) * j) / steps);
  }
  endStroke(s);
  return true;
}

export function clearInk(s: State) {
  if (s.phase !== 'draw') return;
  s.strokes = [];
  s.inkUsed = 0;
  s.drawing = false;
  s.events.push('whoosh');
}

export function drop(s: State) {
  if (s.phase !== 'draw') return;
  endStroke(s);
  s.phase = 'roll';
  s.rollT = 0;
  s.inCupT = 0;
  s.tries++;
  resetBall(s);
  s.events.push('pop');
}

function fail(s: State, why: string) {
  s.phase = 'done';
  s.failed = true;
  s.missed = true;
  s.outcomeT = 0.9;
  s.message = why;
  s.events.push('failure');
  burst(s.sparks, clamp(s.ball.x, 0, W), clamp(s.ball.y, 0, H), '#f87171', 12, 120, s.random);
}

function physics(s: State, dt: number, segs: Seg[]) {
  const b = s.ball;
  b.vy += GRAVITY * dt;
  const v = Math.hypot(b.vx, b.vy);
  if (v > 900) {
    b.vx = (b.vx / v) * 900;
    b.vy = (b.vy / v) * 900;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  const hit = (sg: Seg, bounce: number) => {
    const c = closest(b.x, b.y, sg);
    const ox = b.x - c.x;
    const oy = b.y - c.y;
    const d = Math.hypot(ox, oy);
    const min = BALL_R + LINE_T / 2;
    if (d >= min) return false;
    const nx = d > 0.001 ? ox / d : 0;
    const ny = d > 0.001 ? oy / d : -1;
    b.x = c.x + nx * min;
    b.y = c.y + ny * min;
    const vn = b.vx * nx + b.vy * ny;
    if (vn < 0) {
      b.vx -= (1 + bounce) * vn * nx;
      b.vy -= (1 + bounce) * vn * ny;
      b.vx *= 0.998;
    }
    return true;
  };
  for (const sg of segs) hit(sg, 0.25);
}

export function inCup(s: State) {
  const c = LEVELS[s.levelIndex].cup;
  return s.ball.x > c.x && s.ball.x < c.x + c.w && s.ball.y > c.y + BALL_R * 0.5 && s.ball.y < c.y + c.h;
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 200);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  const p = input.pointer;
  if (s.phase === 'draw') {
    const on = (r: { x: number; y: number; w: number; h: number }) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
    if (input.pressed.has('action')) return drop(s);
    if (input.pressed.has('action2')) return clearInk(s);
    if (p.pressed) {
      if (on(GO_BTN)) return drop(s);
      if (on(CLEAR_BTN)) return clearInk(s);
      startStroke(s, p.x, p.y);
    } else if (p.down && s.drawing) {
      if (addPoint(s, p.x, p.y) && s.strokes[s.strokes.length - 1].length % 5 === 0) s.events.push('tick');
    }
    if (s.drawing && (p.released || !p.down)) endStroke(s);
    return;
  }
  if (s.phase === 'done') {
    s.outcomeT -= dt;
    if (s.outcomeT > 0) return;
    if (!s.failed) {
      const spare = Math.max(0, s.inkMax - s.inkUsed);
      s.score += 100 + Math.round((spare / s.inkMax) * 60) + (s.tries === 1 ? 40 : 0);
      if (s.tries === 1) s.firstTry++;
      nextLevel(s, LEVEL_COUNT, loadLevel);
      return;
    }
    if (s.triesMax > 0 && s.tries >= s.triesMax) {
      loseRun(s, 'Out of tries');
      return;
    }
    s.phase = 'draw';
    s.failed = false;
    s.message = '';
    resetBall(s);
    return;
  }
  // Rolling.
  s.rollT += dt;
  const segs = solid(s);
  const sub = 6;
  const l = LEVELS[s.levelIndex];
  for (let k = 0; k < sub; k++) {
    physics(s, dt / sub, segs);
    for (const sp of l.spikes) {
      const c = closest(s.ball.x, s.ball.y, sp);
      if (Math.hypot(s.ball.x - c.x, s.ball.y - c.y) < BALL_R + 3) return fail(s, 'Popped on the spikes');
    }
  }
  if (s.ball.y > H + 30) return fail(s, 'The ball fell off');
  if (inCup(s)) {
    s.inCupT += dt;
    if (s.inCupT > 0.35) {
      s.phase = 'done';
      s.outcomeT = 0.9;
      s.events.push('success');
      const c = l.cup;
      burst(s.sparks, c.x + c.w / 2, c.y, '#facc15', 20, 160, s.random);
    }
  } else s.inCupT = 0;
  if (s.phase === 'roll' && s.rollT > MAX_TIME) fail(s, 'The ball got stuck');
}
