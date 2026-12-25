import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { BaseState, Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { LAYOUTS } from './layouts';

export const W = 400;
export const H = 600;
export const LX = W / 2;
export const LY = 46;
export const BALL_R = 7;
export const PEG_R = 9;
export const BUCKET_Y = H - 24;
export const LEVELS = LAYOUTS.length;
const GRAVITY = 520;
const SPEED = 500;
const BOUNCE = 0.72;
const MIN_ANGLE = 0.12;
const MAX_ANGLE = Math.PI - 0.12;
/** Seconds without the ball getting lower before lit pegs are cleared to free it. */
const STALL = 2.4;

export type PegKind = 'blue' | 'orange' | 'green' | 'purple';

export interface Peg {
  x: number;
  y: number;
  kind: PegKind;
  lit: boolean;
  gone: boolean;
  /** Seconds left in the pop animation once removed. */
  pop: number;
}

export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export type Phase = 'aim' | 'fly' | 'next';

interface Tuning {
  balls: number;
  orange: number;
  green: number;
  bucketW: number;
  bucketSpeed: number;
  /** Seconds of flight the aim guide shows. */
  guide: number;
}

export const TUNING: Record<DifficultySetting, Tuning> = {
  easy: { balls: 12, orange: 15, green: 3, bucketW: 84, bucketSpeed: 0.8, guide: 1.4 },
  normal: { balls: 10, orange: 20, green: 2, bucketW: 70, bucketSpeed: 1, guide: 0.9 },
  hard: { balls: 10, orange: 24, green: 2, bucketW: 58, bucketSpeed: 1.3, guide: 0.45 },
};

export const POINTS: Record<PegKind, number> = { blue: 10, orange: 100, green: 10, purple: 500 };

export interface State extends BaseState {
  difficulty: DifficultySetting;
  random: () => number;
  level: number;
  pegs: Peg[];
  phase: Phase;
  angle: number;
  ball: Ball | null;
  balls: number;
  orangeTotal: number;
  orangeHit: number;
  shotPoints: number;
  shotPegs: number;
  bestShot: number;
  bucketX: number;
  bucketT: number;
  stall: number;
  maxY: number;
  timer: number;
  cleared: number;
  won: boolean;
  bucketCatches: number;
  /** A pointer press started during aiming, so its release may fire. */
  armed: boolean;
  banner: string;
  bannerT: number;
  sparks: Spark[];
  /** Tests and demos: aim and fire by itself. */
  autoPlay?: boolean;
}

export const tuning = (s: Pick<State, 'difficulty'>) => TUNING[s.difficulty];

/** Score multiplier from the share of orange pegs already cleared. */
export function multiplier(hit: number, total: number): number {
  const f = total ? hit / total : 0;
  return f >= 0.88 ? 10 : f >= 0.76 ? 5 : f >= 0.6 ? 3 : f >= 0.4 ? 2 : 1;
}

export const orangeLeft = (s: State) => s.pegs.filter((p) => p.kind === 'orange' && !p.gone).length;

/** Lays out a level: the pattern's points, with orange and green pegs picked at random. */
export function buildPegs(level: number, difficulty: DifficultySetting, random: () => number): Peg[] {
  const pts = LAYOUTS[level % LAYOUTS.length]();
  const pegs: Peg[] = pts.map(([x, y]) => ({ x, y, kind: 'blue', lit: false, gone: false, pop: 0 }));
  const order = pegs.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const t = TUNING[difficulty];
  const orange = Math.min(t.orange + Math.floor(level / 4), Math.floor(pegs.length * 0.45));
  order.slice(0, orange).forEach((i) => (pegs[i].kind = 'orange'));
  order.slice(orange, orange + t.green).forEach((i) => (pegs[i].kind = 'green'));
  return pegs;
}

/** Moves the purple bonus peg to a fresh blue peg before each shot. */
function placePurple(s: State) {
  for (const p of s.pegs) if (p.kind === 'purple') p.kind = 'blue';
  const blues = s.pegs.filter((p) => p.kind === 'blue' && !p.gone);
  if (blues.length) blues[Math.floor(s.random() * blues.length)].kind = 'purple';
}

function loadLevel(s: State) {
  s.pegs = buildPegs(s.level, s.difficulty, s.random);
  s.orangeTotal = s.pegs.filter((p) => p.kind === 'orange').length;
  s.orangeHit = 0;
  s.balls = tuning(s).balls;
  s.phase = 'aim';
  s.ball = null;
  s.angle = Math.PI / 2;
  placePurple(s);
}

export function create(difficulty: DifficultySetting, random: () => number): State {
  const s: State = {
    ...baseState(),
    difficulty,
    random,
    level: 0,
    pegs: [],
    phase: 'aim',
    angle: Math.PI / 2,
    ball: null,
    balls: 0,
    orangeTotal: 0,
    orangeHit: 0,
    shotPoints: 0,
    shotPegs: 0,
    bestShot: 0,
    bucketX: W / 2,
    bucketT: 0,
    stall: 0,
    maxY: 0,
    timer: 0,
    cleared: 0,
    won: false,
    bucketCatches: 0,
    armed: false,
    banner: '',
    bannerT: 0,
    sparks: [],
  };
  loadLevel(s);
  return s;
}

export function bucketWidth(s: State) {
  return tuning(s).bucketW;
}

function moveBucket(s: State, dt: number) {
  s.bucketT += dt * tuning(s).bucketSpeed;
  const reach = W / 2 - bucketWidth(s) / 2 - 8;
  s.bucketX = W / 2 + Math.sin(s.bucketT) * reach;
}

export function aimAt(x: number, y: number): number {
  const a = Math.atan2(Math.max(y - LY, 1), x - LX);
  return clamp(a, MIN_ANGLE, MAX_ANGLE);
}

/** Where a ball leaves the cannon's mouth. */
export function launchBall(angle: number): Ball {
  return { x: LX + Math.cos(angle) * 24, y: LY + Math.sin(angle) * 24, vx: Math.cos(angle) * SPEED, vy: Math.sin(angle) * SPEED };
}

/**
 * Advances a ball one small step against the walls and the pegs. Calls
 * `onHit` for each peg it touches. Pure enough to drive both the real game
 * and the autopilot's look-ahead.
 */
export function stepBall(b: Ball, pegs: Peg[], dt: number, onHit: (p: Peg) => void) {
  b.vy += GRAVITY * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.x < BALL_R) {
    b.x = BALL_R;
    b.vx = Math.abs(b.vx) * BOUNCE;
  } else if (b.x > W - BALL_R) {
    b.x = W - BALL_R;
    b.vx = -Math.abs(b.vx) * BOUNCE;
  }
  if (b.y < BALL_R) {
    b.y = BALL_R;
    b.vy = Math.abs(b.vy) * BOUNCE;
  }
  const reach = BALL_R + PEG_R;
  for (const p of pegs) {
    if (p.gone) continue;
    const dx = b.x - p.x;
    const dy = b.y - p.y;
    const d2 = dx * dx + dy * dy;
    if (d2 >= reach * reach) continue;
    const d = Math.sqrt(d2) || 0.01;
    const nx = dx / d;
    const ny = dy / d;
    b.x = p.x + nx * reach;
    b.y = p.y + ny * reach;
    const vn = b.vx * nx + b.vy * ny;
    if (vn < 0) {
      b.vx -= (1 + BOUNCE) * vn * nx;
      b.vy -= (1 + BOUNCE) * vn * ny;
    }
    onHit(p);
  }
}

/** The dotted aim guide: the ball's path until it first meets a peg or runs out of guide time. */
export function aimPath(s: State): [number, number][] {
  const b = launchBall(s.angle);
  const pts: [number, number][] = [];
  const dt = 1 / 120;
  let hit = false;
  for (let t = 0; t < tuning(s).guide && !hit && b.y < H; t += dt) {
    stepBall(b, s.pegs, dt, () => (hit = true));
    if (Math.round(t * 120) % 4 === 0) pts.push([b.x, b.y]);
  }
  return pts;
}

/** Look-ahead used by the autopilot: how well a shot at `angle` would do. */
export function shotValue(s: State, angle: number): number {
  const pegs = s.pegs.map((p) => ({ ...p }));
  const b = launchBall(angle);
  let value = 0;
  const dt = 1 / 120;
  for (let t = 0; t < 6 && b.y < H + BALL_R; t += dt) {
    stepBall(b, pegs, dt, (p) => {
      if (p.lit) return;
      p.lit = true;
      value += p.kind === 'orange' ? 10 : p.kind === 'green' ? 6 : p.kind === 'purple' ? 4 : 1;
    });
  }
  return value;
}

/** Autopilot aim: a coarse sweep, a fine sweep if nothing was found, then a little refining. */
export function bestAngle(s: State): number {
  let best = Math.PI / 2;
  let bestV = -1;
  const sweep = (from: number, to: number, n: number) => {
    for (let k = 0; k <= n; k++) {
      const a = clamp(from + ((to - from) * k) / n, MIN_ANGLE, MAX_ANGLE);
      const v = shotValue(s, a);
      if (v > bestV) {
        bestV = v;
        best = a;
      }
    }
  };
  sweep(MIN_ANGLE, MAX_ANGLE, 72);
  if (bestV <= 0) sweep(MIN_ANGLE, MAX_ANGLE, 900);
  const span = (MAX_ANGLE - MIN_ANGLE) / 72;
  sweep(best - span, best + span, 12);
  return best;
}

function fire(s: State) {
  if (s.phase !== 'aim' || s.balls <= 0) return;
  s.ball = launchBall(s.angle);
  s.balls--;
  s.phase = 'fly';
  s.shotPoints = 0;
  s.shotPegs = 0;
  s.stall = 0;
  s.maxY = s.ball.y;
  s.armed = false;
  s.events.push('shoot');
}

function hitPeg(s: State, p: Peg) {
  if (p.lit) return;
  p.lit = true;
  s.shotPegs++;
  if (p.kind === 'orange') s.orangeHit++;
  const pts = POINTS[p.kind] * multiplier(s.orangeHit, s.orangeTotal);
  s.shotPoints += pts;
  s.score += pts;
  if (p.kind === 'green') {
    s.balls++;
    s.banner = 'Extra ball!';
    s.bannerT = 1.2;
    s.events.push('powerup');
  } else if (p.kind === 'purple') {
    s.banner = `Bonus +${pts}`;
    s.bannerT = 1;
    s.events.push('coin');
  } else s.events.push(p.kind === 'orange' ? 'pop' : 'tick');
}

/** Clears every lit peg, with a little pop each. */
function popLit(s: State) {
  for (const p of s.pegs) {
    if (p.lit && !p.gone) {
      p.gone = true;
      p.pop = 0.35;
      burst(s.sparks, p.x, p.y, p.kind === 'orange' ? '#fb923c' : p.kind === 'green' ? '#4ade80' : p.kind === 'purple' ? '#c084fc' : '#60a5fa', 6, 90, s.random);
    }
  }
}

function endShot(s: State, caught: boolean) {
  s.ball = null;
  popLit(s);
  s.bestShot = Math.max(s.bestShot, s.shotPoints);
  if (caught) {
    s.balls++;
    s.bucketCatches++;
    s.banner = 'Free ball!';
    s.bannerT = 1.2;
    s.events.push('powerup');
  } else if (s.shotPegs >= 10) {
    s.score += 2000;
    s.banner = `Long shot! +2000`;
    s.bannerT = 1.3;
    s.events.push('success');
  }
  if (orangeLeft(s) === 0) {
    const bonus = s.balls * 1000;
    s.score += bonus;
    s.cleared++;
    s.banner = bonus ? `Level clear! +${bonus}` : 'Level clear!';
    s.bannerT = 2;
    s.events.push('levelComplete');
    if (s.level >= LEVELS - 1) {
      s.won = true;
      s.over = true;
      s.events.push('success');
      return;
    }
    s.phase = 'next';
    s.timer = 1.6;
    return;
  }
  if (s.balls <= 0) {
    s.over = true;
    s.events.push('gameOver');
    return;
  }
  s.phase = 'aim';
  placePurple(s);
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 300);
  if (s.bannerT > 0) s.bannerT -= dt;
  for (const p of s.pegs) if (p.pop > 0) p.pop = Math.max(0, p.pop - dt);
  moveBucket(s, dt);

  if (s.phase === 'next') {
    s.timer -= dt;
    if (s.timer <= 0) {
      s.level++;
      loadLevel(s);
    }
    return;
  }

  if (s.phase === 'aim') {
    if (s.autoPlay) {
      s.angle = bestAngle(s);
      fire(s);
      return;
    }
    const p = input.pointer;
    if (p.active && (p.down || p.type === 'mouse' || p.type === undefined)) s.angle = aimAt(p.x, p.y);
    if (input.held.has('left')) s.angle = clamp(s.angle + 1.4 * dt, MIN_ANGLE, MAX_ANGLE);
    if (input.held.has('right')) s.angle = clamp(s.angle - 1.4 * dt, MIN_ANGLE, MAX_ANGLE);
    if (p.pressed) s.armed = true;
    if (input.pressed.has('action') || (p.released && s.armed)) fire(s);
    return;
  }

  const b = s.ball;
  if (!b) return;
  const speed = Math.hypot(b.vx, b.vy);
  const steps = Math.max(1, Math.ceil((speed * dt) / 3));
  const h = dt / steps;
  for (let k = 0; k < steps; k++) {
    stepBall(b, s.pegs, h, (peg) => hitPeg(s, peg));
    if (b.vy > 0 && b.y + BALL_R >= BUCKET_Y && b.y < BUCKET_Y + 10 && Math.abs(b.x - s.bucketX) <= bucketWidth(s) / 2 - 2) {
      endShot(s, true);
      return;
    }
    if (b.y > H + BALL_R) {
      endShot(s, false);
      return;
    }
  }
  if (b.y > s.maxY + 4) {
    s.maxY = b.y;
    s.stall = 0;
  } else {
    s.stall += dt;
    if (s.stall > STALL) {
      // The ball is resting on pegs: clear the ones it has lit so it can fall.
      popLit(s);
      s.stall = 0;
      s.maxY = b.y;
    }
  }
}
