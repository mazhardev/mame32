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
export const NET_TOP = 178;
export const COURT_L = 22;
export const COURT_R = W - 22;
export const LEVEL_COUNT = 10;
const GRAV = 700;
const DRAG = 1.05;
const SPEED = 190;
const JUMP = 400;
const PGRAV = 1100;
export const REACH = 46;

export type Shot = 'clear' | 'drop' | 'smash';

export interface Body {
  x: number;
  y: number;
  vy: number;
  side: number;
  swingT: number;
  cool: number;
  color: string;
}

export interface Rival {
  name: string;
  color: string;
  speed: number;
  error: number;
  react: number;
}

export const RIVALS: Rival[] = [
  { name: 'Minnie', color: '#f472b6', speed: 0.55, error: 0.2, react: 0.3 },
  { name: 'Ollie', color: '#fb923c', speed: 0.6, error: 0.17, react: 0.28 },
  { name: 'Rafi', color: '#a3e635', speed: 0.64, error: 0.15, react: 0.25 },
  { name: 'Tess', color: '#22d3ee', speed: 0.68, error: 0.13, react: 0.23 },
  { name: 'Bo', color: '#facc15', speed: 0.72, error: 0.11, react: 0.2 },
  { name: 'Kiki', color: '#c084fc', speed: 0.76, error: 0.1, react: 0.18 },
  { name: 'Duke', color: '#f87171', speed: 0.8, error: 0.08, react: 0.16 },
  { name: 'Lena', color: '#34d399', speed: 0.84, error: 0.07, react: 0.14 },
  { name: 'Sly', color: '#94a3b8', speed: 0.88, error: 0.06, react: 0.12 },
  { name: 'Ace', color: '#fbbf24', speed: 0.92, error: 0.05, react: 0.1 },
];

export interface State extends LevelState {
  random: () => number;
  autoPlay: boolean;
  me: Body;
  bot: Body;
  cock: { x: number; y: number; vx: number; vy: number; live: boolean };
  /** -1 nobody yet, 0 you, 1 the rival. */
  lastHit: number;
  server: number;
  serveT: number;
  points: [number, number];
  toWin: number;
  hearts: number;
  pauseT: number;
  rally: number;
  /** How hard the last shot is to return (0..1). */
  pressure: number;
  swingBuf: number;
  longest: number;
  smashes: number;
  botPlan: number;
  thinkT: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { hearts: 3, skill: 0.72, toWin: 5 };
  if (d === 'hard') return { hearts: 2, skill: 0.98, toWin: 9 };
  return { hearts: 3, skill: 0.85, toWin: 7 };
}

export function rival(s: State) {
  return RIVALS[s.levelIndex];
}

function body(x: number, side: number, color: string): Body {
  return { x, y: GROUND, vy: 0, side, swingT: 0, cool: 0, color };
}

/** Racket head position for hitting: above and in front of the player. */
export function racket(b: Body) {
  return { x: b.x + b.side * 14, y: b.y - 62 };
}

export function setServe(s: State) {
  s.me = body(120, 1, '#38bdf8');
  s.bot = body(W - 120, -1, rival(s).color);
  const srv = s.server === 0 ? s.me : s.bot;
  s.cock = { x: srv.x + srv.side * 18, y: GROUND - 70, vx: 0, vy: 0, live: false };
  s.lastHit = -1;
  s.serveT = s.server === 0 ? 2.2 : 0.9;
  s.rally = 0;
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
    longest: 0,
    smashes: 0,
    botPlan: W - 120,
    thinkT: 0,
    pauseT: 0,
    pressure: 0,
    swingBuf: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

/** Steps the shuttle forward; used by play and by the predictions. */
export function stepCock(c: { x: number; y: number; vx: number; vy: number }, dt: number) {
  const k = Math.exp(-DRAG * dt);
  c.vx *= k;
  c.vy = c.vy * k + GRAV * dt;
  c.x += c.vx * dt;
  c.y += c.vy * dt;
}

/** Where the shuttle comes down to a height, or null if it will not. */
export function landing(c: { x: number; y: number; vx: number; vy: number }, height = GROUND) {
  const p = { ...c };
  for (let i = 0; i < 400; i++) {
    stepCock(p, 1 / 60);
    if (p.y >= height && p.vy > 0) return p.x;
  }
  return null;
}

/** Launch speed so a shot from (x, y) lands at tx, for a given upward speed. */
export function aim(x: number, y: number, tx: number, vy: number) {
  let lo = -900;
  let hi = 900;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    const at = landing({ x, y, vx: mid, vy }) ?? x;
    if (at < tx) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Does a flight from here clear the net? */
export function clearsNet(c: { x: number; y: number; vx: number; vy: number }) {
  const p = { ...c };
  for (let i = 0; i < 400; i++) {
    const before = p.x;
    stepCock(p, 1 / 60);
    if ((before - NET_X) * (p.x - NET_X) <= 0) return p.y < NET_TOP - 4;
    if (p.y > GROUND) return true;
  }
  return true;
}

function hit(s: State, who: 0 | 1, shot: Shot, error: number) {
  const b = who === 0 ? s.me : s.bot;
  const c = s.cock;
  const far = b.side > 0;
  const deep = far ? COURT_R - 16 : COURT_L + 16;
  const short = far ? NET_X + 36 : NET_X - 36;
  const wobble = (s.random() - 0.5) * 2 * error * 140;
  if (shot === 'smash') {
    const tx = (far ? NET_X + 110 : NET_X - 110) + wobble;
    const dx = tx - c.x;
    const dy = GROUND - c.y;
    const d = Math.hypot(dx, dy) || 1;
    c.vx = (dx / d) * 640;
    c.vy = (dy / d) * 640;
    if (who === 0) s.smashes++;
  } else {
    const vy = shot === 'clear' ? -460 : -260;
    const tx = (shot === 'clear' ? deep : short) + wobble;
    c.vy = vy;
    c.vx = aim(c.x, c.y, tx, vy);
  }
  c.live = true;
  const o = who === 0 ? s.bot : s.me;
  const lands = landing(c) ?? c.x;
  s.pressure = shot === 'smash' ? 0.55 : clamp(Math.abs(o.x - lands) / 220, 0, 1) * 0.5;
  s.lastHit = who;
  s.rally++;
  b.swingT = 0.2;
  s.events.push(shot === 'smash' ? 'shoot' : 'pop');
}

/** Can this player hit the shuttle now? */
export function inReach(s: State, who: 0 | 1) {
  const b = who === 0 ? s.me : s.bot;
  const c = s.cock;
  if (s.lastHit === who) return false;
  if ((c.x - NET_X) * b.side > 0) return false;
  const r = racket(b);
  return Math.hypot(c.x - r.x, c.y - r.y) < REACH;
}

/** A sensible shot: smash a high ball when airborne, drop when they stand deep. */
export function chooseShot(s: State, who: 0 | 1): Shot {
  const b = who === 0 ? s.me : s.bot;
  const o = who === 0 ? s.bot : s.me;
  if (b.y < GROUND - 30 && s.cock.y < NET_TOP - 30) return 'smash';
  const oDeep = Math.abs(o.x - NET_X) > 150;
  return oDeep ? 'drop' : 'clear';
}

function point(s: State, to: 0 | 1, why: string) {
  s.points[to]++;
  s.longest = Math.max(s.longest, s.rally);
  s.server = to;
  if (to === 0) {
    s.score += 20 + s.rally * 2;
    s.events.push('success');
  } else s.events.push('failure');
  burst(s.sparks, s.cock.x, Math.min(s.cock.y, GROUND - 4), to === 0 ? '#facc15' : '#f87171', 14, 120, s.random);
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

function moveBody(b: Body, dt: number, dir: number, jump: boolean, speed: number) {
  b.x += dir * SPEED * speed * dt;
  if (b.side > 0) b.x = clamp(b.x, COURT_L, NET_X - 16);
  else b.x = clamp(b.x, NET_X + 16, COURT_R);
  if (jump && b.y >= GROUND) b.vy = -JUMP;
  b.vy += PGRAV * dt;
  b.y = Math.min(GROUND, b.y + b.vy * dt);
  if (b.y >= GROUND) b.vy = 0;
  b.swingT = Math.max(0, b.swingT - dt);
  b.cool = Math.max(0, b.cool - dt);
}

/** Where a player should stand to meet the shuttle. */
export function meetX(s: State, b: Body) {
  const c = s.cock;
  const coming = c.live && (c.vx * b.side < 0 || (c.x - NET_X) * b.side < 0) && s.lastHit !== (b === s.me ? 0 : 1);
  if (!coming) return b.side > 0 ? 130 : W - 130;
  const at = landing(c, GROUND - 62) ?? c.x;
  return at - b.side * 14;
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
  // You.
  let dir = 0;
  let jump = false;
  let swing = false;
  let shot: Shot = 'clear';
  if (s.autoPlay) {
    const tx = meetX(s, s.me);
    dir = Math.abs(tx - s.me.x) < 5 ? 0 : Math.sign(tx - s.me.x);
    const c = s.cock;
    jump = c.live && s.lastHit !== 0 && c.x < NET_X && c.y < NET_TOP - 40 && Math.abs(c.x - s.me.x) < 40 && c.vy > -100;
    swing = inReach(s, 0) || (!s.cock.live && s.server === 0);
    shot = chooseShot(s, 0);
  } else {
    if (input.held.has('left')) dir -= 1;
    if (input.held.has('right')) dir += 1;
    jump = input.pressed.has('up') || input.pressed.has('action2');
    swing = input.pressed.has('action') || input.pressed.has('down');
    shot = s.me.y < GROUND - 30 && s.cock.y < NET_TOP - 30 ? 'smash' : input.held.has('right') ? 'drop' : 'clear';
  }
  moveBody(s.me, dt, dir, jump, 1);
  // The rival.
  s.thinkT -= dt;
  if (s.thinkT <= 0) {
    s.botPlan = meetX(s, s.bot);
    s.thinkT = r.react / skill;
  }
  const bdx = s.botPlan - s.bot.x;
  const c = s.cock;
  const botJump = c.live && s.lastHit === 0 && c.x > NET_X && c.y < NET_TOP - 40 && Math.abs(c.x - s.bot.x) < 40 && c.vy > -100 && s.random() < 0.3;
  moveBody(s.bot, dt, Math.abs(bdx) < 5 ? 0 : Math.sign(bdx), botJump, r.speed * skill);
  // Serving: the shuttle waits in the server's hand.
  if (!c.live) {
    const srv = s.server === 0 ? s.me : s.bot;
    c.x = srv.x + srv.side * 18;
    c.y = srv.y - 70;
    s.serveT -= dt;
    const go = s.server === 0 ? swing || s.serveT <= 0 : s.serveT <= 0;
    if (go) hit(s, s.server as 0 | 1, s.server === 0 && s.autoPlay ? 'clear' : s.server === 0 ? shot === 'smash' ? 'clear' : shot : 'clear', 0);
    return;
  }
  // A swing is remembered for a moment, so an early press still connects.
  if (swing && s.me.cool <= 0) {
    s.me.cool = 0.25;
    s.me.swingT = 0.2;
    s.swingBuf = 0.25;
  }
  s.swingBuf = Math.max(0, s.swingBuf - dt);
  if (s.swingBuf > 0 && inReach(s, 0)) {
    s.swingBuf = 0;
    hit(s, 0, shot, 0);
  }
  if (inReach(s, 1)) {
    const error = r.error / skill;
    // A good shot from you (a smash, or one far from the rival) forces mistakes.
    const miss = error * 0.4 + s.pressure * (1.15 - r.speed * skill);
    if (s.random() < miss) {
      // A miss: the rival swings and fans the air.
      s.bot.swingT = 0.2;
      s.lastHit = 1;
    } else hit(s, 1, chooseShot(s, 1), error);
  }
  const bx = c.x;
  stepCock(c, dt);
  // The net.
  if ((bx - NET_X) * (c.x - NET_X) <= 0 && c.y > NET_TOP) {
    const hitter = s.lastHit;
    c.x = bx;
    point(s, hitter === 0 ? 1 : 0, 'Into the net');
    return;
  }
  if (c.y >= GROUND) {
    const leftSide = c.x < NET_X;
    const out = c.x < COURT_L - 8 || c.x > COURT_R + 8;
    if (out) point(s, s.lastHit === 0 ? 1 : 0, 'Out!');
    else point(s, leftSide ? 1 : 0, leftSide ? `${rival(s).name} scores` : 'Point!');
  }
}
