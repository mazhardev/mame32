import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';

export const W = 480;
export const H = 300;
export const LEVEL_COUNT = 10;
/** The pitch inside the walls. */
export const PAD = 16;
export const GOAL_TOP = 112;
export const GOAL_BOT = 188;
export const GOAL_DEPTH = 14;
export const CAR_R = 13;
export const BALL_R = 13;
const ACCEL = 420;
const MAX = 210;
const BOOST_MAX = 330;
const TURN = 3.4;

export interface Car {
  x: number;
  y: number;
  a: number;
  v: number;
  boost: number;
  boosting: boolean;
  color: string;
  /** +1 attacks the right goal. */
  dir: number;
}

export interface Rival {
  name: string;
  color: string;
  speed: number;
  turn: number;
  aim: number;
}

export const RIVALS: Rival[] = [
  { name: 'Rusty', color: '#f97316', speed: 0.62, turn: 0.7, aim: 0.5 },
  { name: 'Bumper', color: '#eab308', speed: 0.66, turn: 0.75, aim: 0.55 },
  { name: 'Skid', color: '#a855f7', speed: 0.7, turn: 0.8, aim: 0.6 },
  { name: 'Dozer', color: '#78716c', speed: 0.72, turn: 0.75, aim: 0.7 },
  { name: 'Nitro', color: '#ef4444', speed: 0.78, turn: 0.85, aim: 0.65 },
  { name: 'Pickle', color: '#84cc16', speed: 0.8, turn: 0.9, aim: 0.7 },
  { name: 'Comet', color: '#06b6d4', speed: 0.84, turn: 0.9, aim: 0.75 },
  { name: 'Viper', color: '#10b981', speed: 0.87, turn: 0.95, aim: 0.8 },
  { name: 'Thunder', color: '#6366f1', speed: 0.9, turn: 1, aim: 0.85 },
  { name: 'Gold Wheel', color: '#facc15', speed: 0.93, turn: 1, aim: 0.9 },
];

export interface State extends LevelState {
  random: () => number;
  autoPlay: boolean;
  me: Car;
  bot: Car;
  ball: { x: number; y: number; vx: number; vy: number };
  goals: [number, number];
  clock: number;
  golden: boolean;
  hearts: number;
  pauseT: number;
  totalGoals: number;
  boostGoals: number;
  lastBoost: boolean;
  lastTouch: number;
  ownGoals: [number, number];
  pads: { x: number; y: number; t: number }[];
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { hearts: 3, skill: 0.62, clock: 50 };
  if (d === 'hard') return { hearts: 2, skill: 0.85, clock: 60 };
  return { hearts: 3, skill: 0.72, clock: 55 };
}

export function rival(s: State) {
  return RIVALS[s.levelIndex];
}

function car(x: number, y: number, dir: number, color: string): Car {
  return { x, y, a: dir > 0 ? 0 : Math.PI, v: 0, boost: 40, boosting: false, color, dir };
}

export function kickoff(s: State) {
  const off = (s.random() - 0.5) * 60;
  s.me = car(90, H / 2 + off, 1, '#14b8a6');
  s.bot = car(W - 90, H / 2 - off, -1, rival(s).color);
  s.ball = { x: W / 2, y: H / 2, vx: 0, vy: 0 };
  s.pauseT = 0.7;
}

export function loadLevel(s: State) {
  s.goals = [0, 0];
  s.clock = tune(s.difficulty).clock;
  s.golden = false;
  s.pads = [
    { x: W / 2, y: PAD + 26, t: 0 },
    { x: W / 2, y: H - PAD - 26, t: 0 },
    { x: 120, y: PAD + 30, t: 0 },
    { x: W - 120, y: H - PAD - 30, t: 0 },
  ];
  kickoff(s);
  s.banner = `Match ${s.levelIndex + 1}: vs ${rival(s).name}`;
  s.bannerT = 1.2;
}

export function create(difficulty: DifficultySetting, random: () => number, start = 0): State {
  const s = {
    ...baseState(),
    difficulty,
    random,
    autoPlay: false,
    levelIndex: clamp(start, 0, LEVEL_COUNT - 1),
    reached: Math.max(0, start),
    cleared: 0,
    won: false,
    cause: '',
    hearts: tune(difficulty).hearts,
    totalGoals: 0,
    boostGoals: 0,
    lastBoost: false,
    lastTouch: -1,
    ownGoals: [0, 0],
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

function angleDiff(a: number, b: number) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** A computer driver: where to steer, how hard to drive, and boost. */
export function brain(s: State, c: Car, aim: number) {
  const b = s.ball;
  const goalX = c.dir > 0 ? W : 0;
  // Ball between car and its own goal: go back and get goal side.
  const behind = (b.x - c.x) * c.dir < -10;
  let tx: number;
  let ty: number;
  if (behind) {
    // Drive round the ball on the side we are already on, never through it.
    let side = Math.sign(c.y - b.y) || (b.y < H / 2 ? 1 : -1);
    if (b.y + side * 52 < PAD + CAR_R || b.y + side * 52 > H - PAD - CAR_R) side = -side;
    tx = clamp(b.x - c.dir * 34, PAD + CAR_R, W - PAD - CAR_R);
    ty = b.y + side * 52;
  } else {
    // A spot just behind the ball on the line to the goal.
    const gx = goalX - b.x;
    const gy = H / 2 + (s.random() - 0.5) * 20 * (1 - aim) - b.y;
    const gl = Math.hypot(gx, gy) || 1;
    const back = 24;
    tx = b.x - (gx / gl) * back;
    ty = b.y - (gy / gl) * back;
    const close = Math.hypot(tx - c.x, ty - c.y) < 30;
    if (close) {
      tx = b.x;
      ty = b.y;
    }
  }
  const want = Math.atan2(ty - c.y, tx - c.x);
  const turn = clamp(angleDiff(c.a, want) * 3, -1, 1);
  const facing = Math.abs(angleDiff(c.a, want)) < 1.2;
  const gas = facing ? 1 : 0.35;
  const boost = facing && !behind && Math.hypot(b.x - c.x, b.y - c.y) < 140 && Math.abs(angleDiff(c.a, want)) < 0.25;
  return { turn, gas, boost };
}

function drive(c: Car, dt: number, turn: number, gas: number, boost: boolean, speed: number, turnRate: number) {
  c.boosting = boost && c.boost > 0 && gas > 0;
  const top = (c.boosting ? BOOST_MAX : MAX) * speed;
  if (c.boosting) c.boost = Math.max(0, c.boost - 45 * dt);
  const target = gas * top;
  if (c.v < target) c.v = Math.min(target, c.v + ACCEL * dt * (c.boosting ? 1.6 : 1));
  else c.v = Math.max(target, c.v - ACCEL * 0.8 * dt);
  const grip = clamp(Math.abs(c.v) / 60, 0.3, 1);
  c.a += turn * TURN * turnRate * grip * dt * Math.sign(c.v || 1);
  c.x += Math.cos(c.a) * c.v * dt;
  c.y += Math.sin(c.a) * c.v * dt;
  if (c.x < PAD + CAR_R || c.x > W - PAD - CAR_R) c.v *= 0.6;
  if (c.y < PAD + CAR_R || c.y > H - PAD - CAR_R) c.v *= 0.6;
  c.x = clamp(c.x, PAD + CAR_R, W - PAD - CAR_R);
  c.y = clamp(c.y, PAD + CAR_R, H - PAD - CAR_R);
}

function hitBall(s: State, c: Car) {
  const b = s.ball;
  const dx = b.x - c.x;
  const dy = b.y - c.y;
  const d = Math.hypot(dx, dy);
  const min = CAR_R + BALL_R;
  if (d >= min || d === 0) return;
  const nx = dx / d;
  const ny = dy / d;
  b.x = c.x + nx * min;
  b.y = c.y + ny * min;
  const cvx = Math.cos(c.a) * c.v;
  const cvy = Math.sin(c.a) * c.v;
  const rel = (b.vx - cvx) * nx + (b.vy - cvy) * ny;
  if (rel < 0) {
    const k = 1.5 + (c.boosting ? 0.5 : 0);
    b.vx -= k * rel * nx;
    b.vy -= k * rel * ny;
    if (-rel > 120) s.events.push('hit');
    if (c === s.me) s.lastBoost = c.boosting;
    s.lastTouch = c === s.me ? 0 : 1;
  }
}

function bumpCars(a: Car, b: Car) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = CAR_R * 2;
  if (d >= min || d === 0) return;
  const push = (min - d) / 2;
  a.x -= (dx / d) * push;
  a.y -= (dy / d) * push;
  b.x += (dx / d) * push;
  b.y += (dy / d) * push;
  a.v *= 0.7;
  b.v *= 0.7;
}

function scored(s: State, side: 0 | 1) {
  s.goals[side]++;
  if (s.lastTouch === 1 - side) s.ownGoals[1 - side]++;
  if (side === 0) {
    s.totalGoals++;
    if (s.lastBoost) s.boostGoals++;
    s.score += 50;
    s.events.push('success');
    burst(s.sparks, W - 10, s.ball.y, '#facc15', 24, 170, s.random);
  } else {
    s.events.push('failure');
    burst(s.sparks, 10, s.ball.y, '#f87171', 20, 150, s.random);
  }
  s.banner = side === 0 ? 'GOAL!' : `${rival(s).name} scores`;
  s.bannerT = 0.9;
  if (s.golden) endMatch(s);
  else kickoff(s);
}

function endMatch(s: State) {
  const [a, b] = s.goals;
  if (a > b) {
    s.score += 200 + (a - b) * 40;
    nextLevel(s, LEVEL_COUNT, loadLevel);
    return;
  }
  s.hearts--;
  s.events.push('failure');
  if (s.hearts <= 0) {
    loseRun(s, `${rival(s).name} won ${b}-${a}`);
    return;
  }
  loadLevel(s);
  s.banner = `Lost ${a}-${b}, rematch`;
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 0);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  const r = rival(s);
  const skill = tune(s.difficulty).skill;
  let turn = 0;
  let gas = 0;
  let boost = false;
  if (s.autoPlay) {
    const m = brain(s, s.me, 1);
    turn = m.turn;
    gas = m.gas;
    boost = m.boost;
  } else {
    if (input.held.has('left')) turn -= 1;
    if (input.held.has('right')) turn += 1;
    if (input.held.has('up') || input.held.has('action2')) gas = 1;
    if (input.held.has('down')) gas = -0.5;
    boost = input.held.has('action');
    if (boost && gas === 0) gas = 1;
  }
  const plan = brain(s, s.bot, r.aim);
  if (s.pauseT > 0) {
    s.pauseT -= dt;
    gas = 0;
    plan.gas = 0;
  }
  drive(s.me, dt, turn, gas, boost, 1, 1);
  drive(s.bot, dt, plan.turn, plan.gas, plan.boost, r.speed * skill, r.turn);
  bumpCars(s.me, s.bot);
  // Boost pads refill the meter.
  for (const p of s.pads) {
    p.t = Math.max(0, p.t - dt);
    for (const c of [s.me, s.bot]) {
      if (p.t <= 0 && Math.hypot(c.x - p.x, c.y - p.y) < 20) {
        c.boost = 100;
        p.t = 6;
        if (c === s.me) s.events.push('powerup');
      }
    }
  }
  const b = s.ball;
  for (let k = 0; k < 3; k++) {
    hitBall(s, s.me);
    hitBall(s, s.bot);
    // Squeezed between both cars: the ball squirts out to the side.
    const dm = Math.hypot(b.x - s.me.x, b.y - s.me.y);
    const db = Math.hypot(b.x - s.bot.x, b.y - s.bot.y);
    if (dm < CAR_R + BALL_R - 1 && db < CAR_R + BALL_R - 1) {
      const side = b.y < H / 2 ? 1 : -1;
      b.y += side * 6;
      b.vy = side * 260;
      b.vx *= 0.2;
    }
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > 560) {
      b.vx *= 560 / sp;
      b.vy *= 560 / sp;
    }
    b.x += (b.vx * dt) / 3;
    b.y += (b.vy * dt) / 3;
  }
  const drag = Math.pow(0.55, dt);
  b.vx *= drag;
  b.vy *= drag;
  const inMouth = b.y > GOAL_TOP && b.y < GOAL_BOT;
  if (b.x < PAD - GOAL_DEPTH + BALL_R && inMouth) {
    scored(s, 1);
    return;
  }
  if (b.x > W - PAD + GOAL_DEPTH - BALL_R && inMouth) {
    scored(s, 0);
    return;
  }
  if (!inMouth || b.x > PAD + BALL_R) {
    if (b.x < PAD + BALL_R && !inMouth) {
      b.x = PAD + BALL_R;
      b.vx = Math.abs(b.vx) * 0.8;
    }
  }
  if (b.x > W - PAD - BALL_R && !inMouth) {
    b.x = W - PAD - BALL_R;
    b.vx = -Math.abs(b.vx) * 0.8;
  }
  if (b.y < PAD + BALL_R) {
    b.y = PAD + BALL_R;
    b.vy = Math.abs(b.vy) * 0.8;
  }
  if (b.y > H - PAD - BALL_R) {
    b.y = H - PAD - BALL_R;
    b.vy = -Math.abs(b.vy) * 0.8;
  }
  if (s.pauseT <= 0) {
    s.clock -= dt;
    if (s.clock <= 0 && !s.golden) {
      s.clock = 0;
      if (s.goals[0] === s.goals[1]) {
        s.golden = true;
        s.banner = 'Golden goal!';
        s.bannerT = 0.9;
      } else endMatch(s);
    }
  }
}
