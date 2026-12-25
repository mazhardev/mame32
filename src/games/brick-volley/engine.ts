import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { BaseState, Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';

export const COLS = 7;
export const CELL = 52;
export const W = COLS * CELL;
export const TOP = 44;
/** Brick rows between the top bar and the floor. A brick in the last row ends the game. */
export const ROWS = 9;
export const FLOOR = TOP + ROWS * CELL;
export const H = FLOOR + 48;
export const BALL_R = 6;
const SPEED = 640;
const FIRE_GAP = 0.07;
const MIN_ANGLE = 0.12;
const MAX_ANGLE = Math.PI - 0.12;

export interface Brick {
  col: number;
  row: number;
  hp: number;
  /** Seconds of hit flash. */
  flash: number;
}

export interface Ring {
  col: number;
  row: number;
}

export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  done: boolean;
}

export type Phase = 'aim' | 'fire' | 'settle';

interface Tuning {
  min: number;
  max: number;
  double: number;
}

export const TUNING: Record<DifficultySetting, Tuning> = {
  easy: { min: 1, max: 3, double: 0 },
  normal: { min: 2, max: 4, double: 0.1 },
  hard: { min: 2, max: 5, double: 0.25 },
};

export interface State extends BaseState {
  difficulty: DifficultySetting;
  random: () => number;
  turn: number;
  bricks: Brick[];
  rings: Ring[];
  balls: Ball[];
  ballCount: number;
  gained: number;
  toFire: number;
  fireTimer: number;
  volleyTime: number;
  launchX: number;
  nextX: number | null;
  angle: number;
  phase: Phase;
  armed: boolean;
  broken: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
  /** Tests and demos: aim and fire by itself. */
  autoPlay?: boolean;
}

export const brickRect = (b: Pick<Brick, 'col' | 'row'>) => ({ x: b.col * CELL + 2, y: TOP + b.row * CELL + 2, w: CELL - 4, h: CELL - 4 });
export const ringCenter = (r: Ring) => ({ x: r.col * CELL + CELL / 2, y: TOP + r.row * CELL + CELL / 2 });

/** Adds a new top row: some bricks worth the turn number and one +1 ring in a free column. */
export function spawnRow(s: State) {
  const t = TUNING[s.difficulty];
  const cols = Array.from({ length: COLS }, (_, i) => i);
  for (let i = cols.length - 1; i > 0; i--) {
    const j = Math.floor(s.random() * (i + 1));
    [cols[i], cols[j]] = [cols[j], cols[i]];
  }
  const count = t.min + Math.floor(s.random() * (t.max - t.min + 1));
  cols.slice(0, count).forEach((col) => {
    const hp = s.random() < t.double ? s.turn * 2 : s.turn;
    s.bricks.push({ col, row: 0, hp, flash: 0 });
  });
  s.rings.push({ col: cols[count], row: 0 });
}

export function create(difficulty: DifficultySetting, random: () => number): State {
  const s: State = {
    ...baseState(),
    difficulty,
    random,
    turn: 1,
    bricks: [],
    rings: [],
    balls: [],
    ballCount: 1,
    gained: 0,
    toFire: 0,
    fireTimer: 0,
    volleyTime: 0,
    launchX: W / 2,
    nextX: null,
    angle: Math.PI / 2,
    phase: 'aim',
    armed: false,
    broken: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
  };
  s.score = 1;
  spawnRow(s);
  return s;
}

export function aimAt(s: Pick<State, 'launchX'>, x: number, y: number): number | null {
  if (y > FLOOR - 12) return null;
  return clamp(Math.atan2(FLOOR - BALL_R - y, x - s.launchX), MIN_ANGLE, MAX_ANGLE);
}

/**
 * One small step of a ball against walls, bricks and rings. Returns true if
 * the ball reached the floor. `hit` and `take` report what it touched.
 */
export function stepBall(b: Ball, bricks: Brick[], rings: Ring[], dt: number, hit: (br: Brick) => void, take: (r: Ring) => void): boolean {
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.x < BALL_R) {
    b.x = BALL_R;
    b.vx = Math.abs(b.vx);
  } else if (b.x > W - BALL_R) {
    b.x = W - BALL_R;
    b.vx = -Math.abs(b.vx);
  }
  if (b.y < TOP + BALL_R) {
    b.y = TOP + BALL_R;
    b.vy = Math.abs(b.vy);
  }
  for (const br of bricks) {
    if (br.hp <= 0) continue;
    const r = brickRect(br);
    const nx = clamp(b.x, r.x, r.x + r.w);
    const ny = clamp(b.y, r.y, r.y + r.h);
    const dx = b.x - nx;
    const dy = b.y - ny;
    if (dx * dx + dy * dy > BALL_R * BALL_R) continue;
    // Bounce off the face it came through: the axis with the smaller overlap.
    const inside = dx === 0 && dy === 0;
    const horizontal = inside ? Math.abs(b.vx) > Math.abs(b.vy) : Math.abs(dx) > Math.abs(dy);
    if (horizontal) {
      const side = inside ? -Math.sign(b.vx) : Math.sign(dx);
      b.vx = side * Math.abs(b.vx);
      b.x = side > 0 ? r.x + r.w + BALL_R : r.x - BALL_R;
    } else {
      const side = inside ? -Math.sign(b.vy) : Math.sign(dy);
      b.vy = side * Math.abs(b.vy);
      b.y = side > 0 ? r.y + r.h + BALL_R : r.y - BALL_R;
    }
    hit(br);
  }
  for (const ring of rings) {
    const c = ringCenter(ring);
    if ((b.x - c.x) ** 2 + (b.y - c.y) ** 2 <= (BALL_R + 13) ** 2) take(ring);
  }
  return b.vy > 0 && b.y >= FLOOR - BALL_R;
}

const launch = (s: State): Ball => ({ x: s.launchX, y: FLOOR - BALL_R, vx: Math.cos(s.angle) * SPEED, vy: -Math.sin(s.angle) * SPEED, done: false });

/** The aim line: from the launcher to the ball's first bounce. */
export function aimPreview(s: State): [number, number][] {
  const b = launch(s);
  const pts: [number, number][] = [[b.x, b.y]];
  let bounced = false;
  const vx = b.vx;
  const vy = b.vy;
  for (let k = 0; k < 400 && !bounced; k++) {
    stepBall(b, s.bricks, [], 1 / 240, () => (bounced = true), () => undefined);
    if (b.vx !== vx || b.vy !== vy) bounced = true;
  }
  pts.push([b.x, b.y]);
  return pts;
}

/** Autopilot: try a spread of angles with one look-ahead ball and favour low, weak bricks. */
export function bestAngle(s: State): number {
  let best = Math.PI / 2;
  let bestV = -Infinity;
  for (let k = 0; k <= 40; k++) {
    const angle = MIN_ANGLE + ((MAX_ANGLE - MIN_ANGLE) * k) / 40;
    const bricks = s.bricks.map((b) => ({ ...b }));
    const rings = s.rings.map((r) => ({ ...r }));
    const ball: Ball = { x: s.launchX, y: FLOOR - BALL_R, vx: Math.cos(angle) * SPEED, vy: -Math.sin(angle) * SPEED, done: false };
    let v = 0;
    for (let t = 0; t < 3; t += 1 / 240) {
      const floor = stepBall(
        ball,
        bricks,
        rings,
        1 / 240,
        (br) => {
          v += (1 + br.row * br.row * 0.4) / Math.max(1, br.hp);
          br.hp--;
        },
        (r) => {
          v += 3;
          rings.splice(rings.indexOf(r), 1);
        },
      );
      if (floor) break;
    }
    if (v > bestV) {
      bestV = v;
      best = angle;
    }
  }
  return best;
}

function fire(s: State) {
  if (s.phase !== 'aim') return;
  s.phase = 'fire';
  s.toFire = s.ballCount;
  s.fireTimer = 0;
  s.volleyTime = 0;
  s.nextX = null;
  s.armed = false;
  s.balls = [];
  s.events.push('shoot');
}

function endVolley(s: State) {
  s.ballCount += s.gained;
  s.gained = 0;
  s.balls = [];
  s.launchX = s.nextX ?? s.launchX;
  for (const b of s.bricks) b.row++;
  for (const r of s.rings) r.row++;
  s.rings = s.rings.filter((r) => r.row < ROWS - 1);
  if (s.bricks.some((b) => b.row >= ROWS - 1)) {
    s.over = true;
    s.events.push('gameOver');
    return;
  }
  s.turn++;
  s.score = s.turn;
  spawnRow(s);
  s.phase = 'aim';
  if (s.turn % 25 === 0) {
    s.banner = `Level ${s.turn}!`;
    s.bannerT = 1.5;
    s.events.push('levelComplete');
  }
}

/** How fast a long volley runs: it speeds up so you never wait long. */
export const volleySpeed = (t: number) => (t > 14 ? 3 : t > 6 ? 2 : 1);

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 200);
  if (s.bannerT > 0) s.bannerT -= dt;
  for (const b of s.bricks) if (b.flash > 0) b.flash = Math.max(0, b.flash - dt);

  if (s.phase === 'aim') {
    if (s.autoPlay) {
      s.angle = bestAngle(s);
      fire(s);
      return;
    }
    const p = input.pointer;
    if (p.active && (p.down || p.type !== 'touch')) {
      const a = aimAt(s, p.x, p.y);
      if (a !== null) s.angle = a;
    }
    if (input.held.has('left')) s.angle = clamp(s.angle + 1.3 * dt, MIN_ANGLE, MAX_ANGLE);
    if (input.held.has('right')) s.angle = clamp(s.angle - 1.3 * dt, MIN_ANGLE, MAX_ANGLE);
    if (p.pressed) s.armed = true;
    const releaseOk = p.released && s.armed && p.y < FLOOR - 12;
    if (p.released) s.armed = false;
    if (input.pressed.has('action') || releaseOk) fire(s);
    return;
  }

  const fast = volleySpeed(s.volleyTime);
  const total = dt * fast;
  s.volleyTime += dt;
  // Fire the queued balls one after another.
  s.fireTimer -= total;
  while (s.toFire > 0 && s.fireTimer <= 0) {
    s.balls.push(launch(s));
    s.toFire--;
    s.fireTimer += FIRE_GAP;
  }
  const steps = Math.max(1, Math.ceil((SPEED * total) / 4));
  const h = total / steps;
  for (let k = 0; k < steps; k++) {
    for (const b of s.balls) {
      if (b.done) continue;
      const floor = stepBall(
        b,
        s.bricks,
        s.rings,
        h,
        (br) => {
          br.hp--;
          br.flash = 0.12;
          if (br.hp <= 0) {
            s.broken++;
            const r = brickRect(br);
            burst(s.sparks, r.x + r.w / 2, r.y + r.h / 2, '#fde68a', 8, 120, s.random);
            s.events.push('pop');
          } else s.events.push('tick');
        },
        (ring) => {
          s.rings.splice(s.rings.indexOf(ring), 1);
          s.gained++;
          s.events.push('coin');
        },
      );
      if (floor) {
        b.done = true;
        b.y = FLOOR - BALL_R;
        if (s.nextX === null) s.nextX = clamp(b.x, BALL_R * 2, W - BALL_R * 2);
      }
    }
    s.bricks = s.bricks.filter((b) => b.hp > 0);
  }
  // A volley that somehow runs very long is ended so the game never stalls.
  const allDone = s.toFire === 0 && s.balls.every((b) => b.done);
  if (allDone || s.volleyTime > 45) endVolley(s);
}
