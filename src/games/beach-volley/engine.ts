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
export const NET_X = 240;
export const NET_TOP = 168;
export const LEVEL_COUNT = 10;
export const BALL_R = 12;
/** Players bump the ball with a round upper body. */
export const BODY_R = 22;
export const BODY_Y = 40;
const GRAV = 680;
const PGRAV = 1150;
const SPEED = 200;
const JUMP = 470;

export interface Player {
  x: number;
  y: number;
  vy: number;
  side: number;
  color: string;
  cap: string;
  spikeT: number;
}

export interface Rival {
  name: string;
  color: string;
  cap: string;
  speed: number;
  react: number;
  spike: number;
}

export const RIVALS: Rival[] = [
  { name: 'Coco', color: '#fb7185', cap: '#fde047', speed: 0.55, react: 0.32, spike: 0.1 },
  { name: 'Reef', color: '#2dd4bf', cap: '#f97316', speed: 0.6, react: 0.3, spike: 0.15 },
  { name: 'Sunny', color: '#facc15', cap: '#0ea5e9', speed: 0.64, react: 0.27, spike: 0.2 },
  { name: 'Mango', color: '#fb923c', cap: '#16a34a', speed: 0.68, react: 0.25, spike: 0.25 },
  { name: 'Pearl', color: '#e9d5ff', cap: '#be185d', speed: 0.72, react: 0.22, spike: 0.3 },
  { name: 'Tiki', color: '#a3e635', cap: '#7c2d12', speed: 0.76, react: 0.2, spike: 0.35 },
  { name: 'Wave', color: '#60a5fa', cap: '#fef3c7', speed: 0.8, react: 0.18, spike: 0.4 },
  { name: 'Shell', color: '#fda4af', cap: '#1e3a8a', speed: 0.84, react: 0.16, spike: 0.45 },
  { name: 'Breeze', color: '#99f6e4', cap: '#dc2626', speed: 0.88, react: 0.14, spike: 0.5 },
  { name: 'Captain Sand', color: '#fcd34d', cap: '#111827', speed: 0.92, react: 0.12, spike: 0.55 },
];

export interface State extends LevelState {
  random: () => number;
  autoPlay: boolean;
  me: Player;
  bot: Player;
  ball: { x: number; y: number; vx: number; vy: number; live: boolean };
  touches: number;
  /** Side holding the ball's touches: 0 you, 1 rival, -1 none. */
  touchSide: number;
  lastToucher: number;
  hitCool: number;
  server: number;
  serveT: number;
  points: [number, number];
  toWin: number;
  hearts: number;
  plan: number;
  thinkT: number;
  spikes: number;
  aces: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { hearts: 3, skill: 0.7, toWin: 5 };
  if (d === 'hard') return { hearts: 2, skill: 0.95, toWin: 7 };
  return { hearts: 3, skill: 0.83, toWin: 6 };
}

export function rival(s: State) {
  return RIVALS[s.levelIndex];
}

function player(x: number, side: number, color: string, cap: string): Player {
  return { x, y: GROUND, vy: 0, side, color, cap, spikeT: 0 };
}

export function setServe(s: State) {
  s.me = player(110, 1, '#38bdf8', '#f43f5e');
  const r = rival(s);
  s.bot = player(W - 110, -1, r.color, r.cap);
  const srv = s.server === 0 ? s.me : s.bot;
  s.ball = { x: srv.x, y: 70, vx: 0, vy: 0, live: false };
  s.serveT = 0.9;
  s.touches = 0;
  s.touchSide = -1;
  s.lastToucher = -1;
  s.hitCool = 0;
}

export function loadLevel(s: State) {
  s.points = [0, 0];
  s.toWin = tune(s.difficulty).toWin;
  s.server = 0;
  setServe(s);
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
    plan: W - 110,
    thinkT: 0,
    spikes: 0,
    aces: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

/** Where the ball will be when it falls to a height. */
export function fallX(b: { x: number; y: number; vx: number; vy: number }, height: number) {
  // y + vy t + g t^2 / 2 = height
  const a = GRAV / 2;
  const disc = b.vy * b.vy - 4 * a * (b.y - height);
  if (disc < 0) return b.x;
  const t = (-b.vy + Math.sqrt(disc)) / (2 * a);
  let x = b.x + b.vx * t;
  // Fold in bounces off the side walls.
  if (x < BALL_R) x = 2 * BALL_R - x;
  if (x > W - BALL_R) x = 2 * (W - BALL_R) - x;
  return x;
}

/** Where to stand: just behind the ball's drop point, so it pops toward the net. */
export function standX(s: State, p: Player) {
  const b = s.ball;
  const mine = (b.x - NET_X) * p.side < 0 || b.vx * p.side < 0;
  if (!b.live) return p.side > 0 ? 110 : W - 110;
  const drop = fallX(b, GROUND - BODY_Y - BODY_R);
  const onMySide = (drop - NET_X) * p.side < 0;
  if (!mine && !onMySide) return p.side > 0 ? 130 : W - 130;
  const lean = s.touchSide === (p === s.me ? 0 : 1) && s.touches >= 2 ? 6 : 10;
  return drop - p.side * lean;
}

function bounce(s: State, p: Player, who: 0 | 1, spikeTry: boolean, aimDir = 0) {
  const b = s.ball;
  const cx = p.x;
  const cy = p.y - BODY_Y;
  const dx = b.x - cx;
  const dy = b.y - cy;
  const d = Math.hypot(dx, dy);
  const min = BODY_R + BALL_R;
  if (d >= min || d === 0 || s.hitCool > 0) return;
  const nx = dx / d;
  const ny = dy / d;
  b.x = cx + nx * min;
  b.y = cy + ny * min;
  const spike = spikeTry && p.y < GROUND - 40 && b.y < NET_TOP && Math.abs(b.x - NET_X) < 110;
  if (spike) {
    b.vx = p.side * 430;
    b.vy = 210;
    p.spikeT = 0.25;
    if (who === 0) s.spikes++;
    s.events.push('shoot');
  } else {
    const dot = b.vx * nx + b.vy * ny;
    b.vx -= 2 * dot * nx;
    b.vy -= 2 * dot * ny;
    // Keep a lively, upward pop toward the net.
    b.vy = Math.min(b.vy, -390 - Math.max(0, -p.vy) * 0.35);
    b.vx = clamp(b.vx * 0.15 + p.side * (210 + aimDir * 95) + nx * 130, -400, 400);
    s.events.push('pop');
  }
  b.live = true;
  s.hitCool = 0.12;
  if (s.touchSide === who) s.touches++;
  else {
    s.touchSide = who;
    s.touches = 1;
  }
  s.lastToucher = who;
  if (s.touches > 3) fault(s, who, 'Four touches');
}

function fault(s: State, who: number, why: string) {
  point(s, who === 0 ? 1 : 0, why);
}

function point(s: State, to: 0 | 1, why: string) {
  if (s.bannerT > 0 && s.banner === 'Four touches') return;
  s.points[to]++;
  s.server = to;
  if (to === 0) {
    s.score += 25;
    s.events.push('success');
    if (s.lastToucher === 0 && s.touchSide === 0 && s.bot && s.touches <= 1) s.aces += 0;
  } else s.events.push('failure');
  burst(s.sparks, s.ball.x, Math.min(s.ball.y, GROUND - 4), to === 0 ? '#facc15' : '#f87171', 16, 120, s.random);
  s.banner = why;
  s.bannerT = 0.8;
  const [a, b] = s.points;
  if (a >= s.toWin || b >= s.toWin) {
    if (a > b) {
      s.score += 200 + (a - b) * 20;
      nextLevel(s, LEVEL_COUNT, loadLevel);
      return;
    }
    s.hearts--;
    if (s.hearts <= 0) {
      loseRun(s, `${rival(s).name} won ${b}-${a}`);
      return;
    }
    loadLevel(s);
    s.banner = `Lost ${a}-${b}, rematch`;
    return;
  }
  setServe(s);
}

function move(p: Player, dt: number, dir: number, jump: boolean, speed: number) {
  p.x += dir * SPEED * speed * dt;
  if (p.side > 0) p.x = clamp(p.x, BODY_R, NET_X - BODY_R - 4);
  else p.x = clamp(p.x, NET_X + BODY_R + 4, W - BODY_R);
  if (jump && p.y >= GROUND) p.vy = -JUMP;
  p.vy += PGRAV * dt;
  p.y = Math.min(GROUND, p.y + p.vy * dt);
  if (p.y >= GROUND) p.vy = 0;
  p.spikeT = Math.max(0, p.spikeT - dt);
}

/** Jump to spike when a ball hangs high near the net on your side. */
export function wantsSpike(s: State, p: Player) {
  const b = s.ball;
  return b.live && (b.x - NET_X) * p.side < 0 && Math.abs(b.x - NET_X) < 90 && b.y < NET_TOP - 10 && b.y > 40 && Math.abs(b.x - p.x) < 36 && b.vy > -150;
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 120);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  const r = rival(s);
  const skill = tune(s.difficulty).skill;
  let dir = 0;
  let jump = false;
  let spike = false;
  let aimDir = 0;
  if (s.autoPlay) {
    // Play it long when the rival stands near the net, short when deep.
    aimDir = Math.abs(s.bot.x - NET_X) < 120 ? 1 : -1;
    const tx = standX(s, s.me);
    dir = Math.abs(tx - s.me.x) < 4 ? 0 : Math.sign(tx - s.me.x);
    jump = wantsSpike(s, s.me);
    spike = true;
  } else {
    if (input.held.has('left')) dir -= 1;
    if (input.held.has('right')) dir += 1;
    jump = input.pressed.has('up') || input.pressed.has('action2');
    spike = input.held.has('action') || input.held.has('down');
    aimDir = input.held.has('right') ? 1 : input.held.has('left') ? -1 : 0;
  }
  move(s.me, dt, dir, jump, 1);
  s.thinkT -= dt;
  if (s.thinkT <= 0) {
    // Long runs make the rival misjudge the ball more.
    const want = standX(s, s.bot);
    const run = Math.abs(want - s.bot.x);
    s.plan = want + (s.random() - 0.5) * 2 * (1 - r.speed * skill) * (60 + run * 1.2);
    s.thinkT = r.react / skill;
  }
  const bd = s.plan - s.bot.x;
  const botSpike = wantsSpike(s, s.bot) && s.random() < r.spike * skill * 3 * dt * 10;
  move(s.bot, dt, Math.abs(bd) < 4 ? 0 : Math.sign(bd), botSpike, r.speed * skill);
  const b = s.ball;
  if (!b.live) {
    s.serveT -= dt;
    const srv = s.server === 0 ? s.me : s.bot;
    b.x = srv.x + srv.side * 4;
    b.y = 70;
    if (s.serveT <= 0) {
      b.live = true;
      b.vy = 60;
    }
    return;
  }
  s.hitCool = Math.max(0, s.hitCool - dt);
  b.vy += GRAV * dt;
  const bx = b.x;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.x < BALL_R) {
    b.x = BALL_R;
    b.vx = Math.abs(b.vx) * 0.8;
  }
  if (b.x > W - BALL_R) {
    b.x = W - BALL_R;
    b.vx = -Math.abs(b.vx) * 0.8;
  }
  // The net: a post that the ball bounces off.
  if (b.y + BALL_R > NET_TOP) {
    if ((bx - NET_X) * (b.x - NET_X) <= 0 || Math.abs(b.x - NET_X) < BALL_R + 2) {
      if (b.y < NET_TOP + 4 && Math.abs(b.x - NET_X) < BALL_R + 2) {
        b.vy = -Math.abs(b.vy) * 0.6;
        b.y = NET_TOP - BALL_R;
      } else {
        const side = bx < NET_X ? -1 : 1;
        b.x = NET_X + side * (BALL_R + 3);
        b.vx = side * Math.abs(b.vx) * 0.5;
      }
    }
  }
  // Crossing over the net resets the touch count.
  if ((bx - NET_X) * (b.x - NET_X) < 0 && b.y < NET_TOP) {
    s.touches = 0;
    s.touchSide = -1;
  }
  bounce(s, s.me, 0, spike, aimDir);
  bounce(s, s.bot, 1, s.bot.y < GROUND - 40, Math.abs(s.me.x - NET_X) < 120 ? 1 : s.random() < 0.5 ? -1 : 0);
  if (s.over || !s.ball.live) return;
  if (b.y >= GROUND - BALL_R) {
    const left = b.x < NET_X;
    point(s, left ? 1 : 0, left ? `${rival(s).name} scores` : 'Point!');
  }
}
