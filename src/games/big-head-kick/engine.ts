import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';

export const W = 480;
export const H = 300;
export const GROUND = 262;
export const LEVEL_COUNT = 10;
export const GOAL_W = 30;
/** Top of the goal mouth (the crossbar). */
export const BAR_Y = 180;
export const HEAD_R = 24;
export const BALL_R = 10;
const GRAVITY = 1150;
const BALL_G = 720;
const SPEED = 175;
const JUMP = 440;
const KICK_T = 0.22;
const KICK_REACH = 46;

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** +1 attacks the right goal, -1 the left. */
  dir: number;
  kickT: number;
  cool: number;
  color: string;
  band: string;
}

export interface Rival {
  name: string;
  color: string;
  band: string;
  speed: number;
  jump: number;
  power: number;
  react: number;
}

export const RIVALS: Rival[] = [
  { name: 'Pebble', color: '#fbbf24', band: '#0ea5e9', speed: 0.6, jump: 0.75, power: 0.75, react: 0.3 },
  { name: 'Biscuit', color: '#f9a8d4', band: '#16a34a', speed: 0.64, jump: 0.8, power: 0.8, react: 0.27 },
  { name: 'Turbo', color: '#fdba74', band: '#7c3aed', speed: 0.68, jump: 0.85, power: 0.85, react: 0.24 },
  { name: 'Noodle', color: '#a5f3fc', band: '#dc2626', speed: 0.72, jump: 0.85, power: 0.9, react: 0.22 },
  { name: 'Brick', color: '#d6d3d1', band: '#ca8a04', speed: 0.74, jump: 0.8, power: 1, react: 0.2 },
  { name: 'Zippy', color: '#bef264', band: '#1d4ed8', speed: 0.8, jump: 0.9, power: 0.9, react: 0.18 },
  { name: 'Captain Kale', color: '#86efac', band: '#be123c', speed: 0.8, jump: 0.95, power: 1, react: 0.16 },
  { name: 'Rocket', color: '#fca5a5', band: '#0f766e', speed: 0.84, jump: 1, power: 1.05, react: 0.14 },
  { name: 'Duchess', color: '#c4b5fd', band: '#f59e0b', speed: 0.87, jump: 1, power: 1.05, react: 0.12 },
  { name: 'The Wall', color: '#94a3b8', band: '#111827', speed: 0.9, jump: 1.05, power: 1.1, react: 0.1 },
];

export interface State extends LevelState {
  random: () => number;
  autoPlay: boolean;
  me: Player;
  bot: Player;
  ball: { x: number; y: number; vx: number; vy: number; spin: number };
  goals: [number, number];
  clock: number;
  golden: boolean;
  hearts: number;
  pauseT: number;
  thinkT: number;
  botMove: number;
  totalGoals: number;
  /** Who touched the ball last: 0 you, 1 the rival. */
  lastTouch: number;
  ownGoals: [number, number];
  headers: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { hearts: 3, skill: 0.72, clock: 50 };
  if (d === 'hard') return { hearts: 2, skill: 0.98, clock: 60 };
  return { hearts: 3, skill: 0.86, clock: 55 };
}

export function rival(s: State) {
  return RIVALS[s.levelIndex];
}

function player(x: number, dir: number, color: string, band: string): Player {
  return { x, y: GROUND - HEAD_R, vx: 0, vy: 0, dir, kickT: 0, cool: 0, color, band };
}

export function kickoff(s: State, toward = 0) {
  s.me = player(110, 1, '#fde68a', '#b91c1c');
  const r = rival(s);
  s.bot = player(W - 110, -1, r.color, r.band);
  s.ball = { x: W / 2, y: 90, vx: toward * 30, vy: 0, spin: 0 };
  s.pauseT = 0.8;
}

export function loadLevel(s: State) {
  s.goals = [0, 0];
  s.clock = tune(s.difficulty).clock;
  s.golden = false;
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
    lastTouch: -1,
    ownGoals: [0, 0],
    headers: 0,
    thinkT: 0,
    botMove: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

/** What a computer player wants to do: move (-1..1), jump, kick. */
export function brain(s: State, p: Player, skill: number) {
  const b = s.ball;
  const own = p.dir > 0 ? 0 : W; // the goal it defends
  // Stand on the defending side of the ball, a little behind it.
  let target = b.x - p.dir * (HEAD_R + 6);
  // Ball flying at our goal: get back.
  if ((b.x - own) * p.dir < 120 && b.vx * p.dir < -60) target = own + p.dir * 60;
  target += b.vx * 0.12 * skill;
  const dx = target - p.x;
  const move = Math.abs(dx) < 6 ? 0 : Math.sign(dx);
  const near = Math.abs(b.x - p.x) < 80;
  const ahead = (b.x - p.x) * p.dir > 0;
  // A ball behind you and low: hop over it instead of pushing it home.
  const hop = !ahead && Math.abs(b.x - p.x) < 64 && b.y > p.y - 12;
  const jump = hop || (near && b.y < p.y - 30 && b.y > p.y - 150 && Math.abs(b.x - p.x) < 50 + 20 * skill);
  const kick = ahead && Math.hypot(b.x - p.x, b.y - (p.y + 14)) < KICK_REACH;
  return { move, jump, kick };
}

function movePlayer(p: Player, dt: number, move: number, jump: boolean, kick: boolean, speed: number, jumpPower: number) {
  p.vx = move * SPEED * speed;
  const onGround = p.y >= GROUND - HEAD_R - 0.5;
  if (jump && onGround) p.vy = -JUMP * jumpPower;
  p.vy += GRAVITY * dt;
  p.x = clamp(p.x + p.vx * dt, GOAL_W + HEAD_R, W - GOAL_W - HEAD_R);
  p.y = Math.min(GROUND - HEAD_R, p.y + p.vy * dt);
  if (p.y >= GROUND - HEAD_R) p.vy = 0;
  p.cool = Math.max(0, p.cool - dt);
  if (p.kickT > 0) p.kickT -= dt;
  if (kick && p.cool <= 0) {
    p.kickT = KICK_T;
    p.cool = 0.4;
  }
}

/** Foot position of a player. */
export function foot(p: Player) {
  const swing = p.kickT > 0 ? Math.sin(((KICK_T - p.kickT) / KICK_T) * Math.PI) : 0;
  return { x: p.x + p.dir * (10 + swing * 22), y: p.y + HEAD_R + 2 - swing * 14 };
}

function kickBall(s: State, p: Player, power: number) {
  if (p.kickT <= 0 || p.kickT < KICK_T * 0.3) return;
  const f = foot(p);
  const b = s.ball;
  if (Math.hypot(b.x - f.x, b.y - f.y) > BALL_R + 18) return;
  b.vx = p.dir * (340 + 110 * s.random()) * power;
  b.vy = -(220 + 170 * s.random()) * power;
  b.spin = p.dir * 12;
  s.lastTouch = p === s.me ? 0 : 1;
  p.kickT = KICK_T * 0.25;
  s.events.push('hit');
}

function headBounce(s: State, p: Player) {
  const b = s.ball;
  const dx = b.x - p.x;
  const dy = b.y - p.y;
  const d = Math.hypot(dx, dy);
  const min = HEAD_R + BALL_R;
  if (d >= min || d === 0) return false;
  const nx = dx / d;
  const ny = dy / d;
  b.x = p.x + nx * min;
  b.y = p.y + ny * min;
  const rvx = b.vx - p.vx;
  const rvy = b.vy - p.vy;
  const dot = rvx * nx + rvy * ny;
  if (dot < 0) {
    // Landing on the ball only rolls it; it does not fire it.
    const k = ny > 0.3 ? 1.1 : 1.6;
    b.vx -= k * dot * nx;
    b.vy -= k * dot * ny;
    b.vx += p.vx * (p.vx * p.dir > 0 ? 0.5 : 0.1);
    if (p.vy < 0) b.vy += p.vy * 0.4;
    if (ny < -0.4) b.vx += p.dir * 90;
    // The back of a head only pops the ball up; it never fires it at your own goal.
    if (b.vx * p.dir < -140) {
      b.vx = -140 * p.dir;
      b.vy = Math.min(b.vy, -260);
    }
  }
  if (dot < 0) s.lastTouch = p === s.me ? 0 : 1;
  return dot < -120 && ny < -0.3;
}

function scored(s: State, side: 0 | 1) {
  s.goals[side]++;
  if (s.lastTouch === 1 - side) s.ownGoals[1 - side]++;
  if (side === 0) {
    s.totalGoals++;
    s.score += 50;
    s.events.push('success');
    burst(s.sparks, W - 20, s.ball.y, '#facc15', 24, 170, s.random);
  } else {
    s.events.push('failure');
    burst(s.sparks, 20, s.ball.y, '#f87171', 20, 150, s.random);
  }
  s.banner = side === 0 ? 'GOAL!' : `${rival(s).name} scores`;
  s.bannerT = 0.9;
  if (s.golden) {
    endMatch(s);
    return;
  }
  kickoff(s, side === 0 ? 1 : -1);
}

function endMatch(s: State) {
  const [a, b] = s.goals;
  if (a > b) {
    s.score += 200 + (a - b) * 40;
    s.banner = `You win ${a}-${b}!`;
    s.bannerT = 1.2;
    nextLevel(s, LEVEL_COUNT, loadLevel);
    if (!s.over) s.banner = `Match ${s.levelIndex + 1}: vs ${rival(s).name}`;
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
  updateSparks(s.sparks, dt, 160);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  const r = rival(s);
  const skill = tune(s.difficulty).skill;
  // You.
  let move = 0;
  let jump = false;
  let kick = false;
  if (s.autoPlay) {
    const m = brain(s, s.me, 1);
    move = m.move;
    jump = m.jump;
    kick = m.kick;
  } else {
    if (input.held.has('left')) move -= 1;
    if (input.held.has('right')) move += 1;
    jump = input.pressed.has('up') || input.pressed.has('action2');
    kick = input.pressed.has('action') || input.pressed.has('down');
  }
  // The rival thinks with a small delay.
  s.thinkT -= dt;
  const plan = brain(s, s.bot, skill);
  if (s.thinkT <= 0) {
    s.botMove = plan.move;
    s.thinkT = r.react / skill;
  }
  if (s.pauseT > 0) {
    s.pauseT -= dt;
    move = 0;
    jump = false;
    kick = false;
    s.botMove = 0;
  }
  movePlayer(s.me, dt, move, jump, kick, 1, 1);
  const go = s.pauseT <= 0;
  movePlayer(s.bot, dt, s.botMove, go && plan.jump && s.random() < 0.5 * skill, go && plan.kick, r.speed * skill, r.jump);
  // The ball.
  const b = s.ball;
  if (s.pauseT <= 0) {
    b.vy += BALL_G * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  b.spin *= 0.99;
  if (b.y > GROUND - BALL_R) {
    b.y = GROUND - BALL_R;
    b.vy = -Math.abs(b.vy) * 0.62;
    b.vx *= 0.92;
    if (Math.abs(b.vy) < 40) b.vy = 0;
  }
  if (b.y < BALL_R) {
    b.y = BALL_R;
    b.vy = Math.abs(b.vy) * 0.6;
  }
  // Crossbars: the ball bounces off the top of each goal.
  for (const gx of [0, W - GOAL_W]) {
    if (b.x > gx - BALL_R && b.x < gx + GOAL_W + BALL_R && Math.abs(b.y - BAR_Y) < BALL_R + 3) {
      if (b.y < BAR_Y) {
        b.y = BAR_Y - BALL_R - 3;
        b.vy = -Math.abs(b.vy) * 0.7;
        b.vx += (gx === 0 ? 1 : -1) * 60;
      } else {
        b.y = BAR_Y + BALL_R + 3;
        b.vy = Math.abs(b.vy) * 0.5;
      }
    }
  }
  // Goals and back walls.
  if (b.x < GOAL_W && b.y > BAR_Y) {
    scored(s, 1);
    return;
  }
  if (b.x > W - GOAL_W && b.y > BAR_Y) {
    scored(s, 0);
    return;
  }
  if (b.x < BALL_R) {
    b.x = BALL_R;
    b.vx = Math.abs(b.vx) * 0.5;
  }
  if (b.x > W - BALL_R) {
    b.x = W - BALL_R;
    b.vx = -Math.abs(b.vx) * 0.5;
  }
  if (headBounce(s, s.me)) {
    s.headers++;
    s.events.push('pop');
  }
  headBounce(s, s.bot);
  kickBall(s, s.me, 1);
  kickBall(s, s.bot, r.power * skill);
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > 820) {
    b.vx *= 820 / speed;
    b.vy *= 820 / speed;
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
