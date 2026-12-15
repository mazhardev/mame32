import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';
import { LEFT, RIGHT, makeCourse, pusherX, sweeperEnds } from './course';
import type { Course, Rect } from './course';

export const W = 360;
export const H = 600;
export const LEVEL_COUNT = 6;
export const FIELD = 8;
export const QUALIFY = [6, 5, 4, 3, 2, 1];
export const R = 11;
const SPEED = 150;
const COUNTDOWN = 2;
const TIME_LIMIT = 100;
export const COLORS = ['#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#a855f7', '#ec4899', '#14b8a6', '#f97316'];

export interface Racer {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  bot: boolean;
  speed: number;
  offset: number;
  stun: number;
  fallT: number;
  dashT: number;
  dashCd: number;
  done: boolean;
  place: number;
  checkY: number;
  falls: number;
  wob: number;
}

export interface State extends LevelState {
  random: () => number;
  /** Tests let the bot brain drive the player. */
  autoPlay: boolean;
  course: Course;
  racers: Racer[];
  t: number;
  countdown: number;
  finished: number;
  camY: number;
  outcomeT: number;
  qualified: boolean;
  wins: number;
  falls: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { botMin: 0.62, botMax: 0.72, respawn: 0.8, sloppy: 34 };
  if (d === 'hard') return { botMin: 0.78, botMax: 0.88, respawn: 1.4, sloppy: 22 };
  return { botMin: 0.7, botMax: 0.8, respawn: 1.1, sloppy: 28 };
}

export function player(s: State) {
  return s.racers[0];
}

export function loadLevel(s: State) {
  s.course = makeCourse(s.levelIndex);
  const t = tune(s.difficulty);
  s.racers = [];
  for (let k = 0; k < FIELD; k++) {
    const col = k % 4;
    const row = Math.floor(k / 4);
    s.racers.push({
      x: 60 + col * 80,
      y: 10 + row * 34,
      vx: 0,
      vy: 0,
      color: COLORS[k],
      bot: k > 0,
      speed: k === 0 ? 1 : t.botMin + s.random() * (t.botMax - t.botMin),
      offset: (s.random() - 0.5) * 2,
      stun: 0,
      fallT: 0,
      dashT: 0,
      dashCd: 0,
      done: false,
      place: 0,
      checkY: 40,
      falls: 0,
      wob: s.random() * 6,
    });
  }
  s.t = 0;
  s.countdown = COUNTDOWN;
  s.finished = 0;
  s.outcomeT = 0;
  s.qualified = false;
  s.camY = -420;
  s.banner = `Round ${s.levelIndex + 1}: top ${QUALIFY[s.levelIndex]} go through`;
  s.bannerT = 1.2;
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
    autoPlay: false,
    wins: 0,
    falls: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

/** Where a racer wants to go: the next gap ahead, or straight up its own lane. */
export function steer(s: State, rc: Racer): { x: number; y: number; dash: boolean } {
  const ahead = s.course.squeezes.filter((q) => q.y < rc.y + 10 && q.y > rc.y - 240).sort((a, b) => b.y - a.y)[0];
  let tx = clamp(180 + rc.offset * 90, LEFT + 30, RIGHT - 30);
  if (ahead) {
    const g = [...ahead.gaps].sort((a, b) => Math.abs(a.x - rc.x) - Math.abs(b.x - rc.x))[0];
    tx = g.x + rc.offset * (g.half - R - 6) * 0.6;
  }
  // Bots drift a little, so they sometimes clip a hole or a wall.
  if (rc.bot) tx += Math.sin(s.t * 1.7 + rc.wob * 0.1 + rc.offset * 5) * tune(s.difficulty).sloppy;
  if (!rc.bot) {
    // The autopilot slips past sweepers where their bars cannot reach: by a rail, or between two bars.
    const sw = s.course.sweepers.find((w) => w.cy < rc.y + 60 && w.cy > rc.y - 220);
    if (sw) tx = sw.len >= 200 ? (rc.x < 180 ? LEFT + R + 4 : RIGHT - R - 4) : 180;
    // It also steps around a bumper straight ahead.
    for (const b of s.course.bumpers) {
      if (b.y < rc.y && b.y > rc.y - 80 && Math.abs(b.x - rc.x) < b.r + R + 10) tx = b.x + (rc.x <= b.x ? -1 : 1) * (b.r + R + 16);
    }
  }
  let dx = tx - rc.x;
  const dy = -120;
  const len = Math.hypot(dx, dy);
  dx /= len;
  return { x: dx, y: dy / len, dash: !ahead && rc.dashCd <= 0 && rc.stun <= 0 };
}

function pushOutOfRect(rc: Racer, rect: Rect, vx: number) {
  const cx = clamp(rc.x, rect.x, rect.x + rect.w);
  const cy = clamp(rc.y, rect.y, rect.y + rect.h);
  const ox = rc.x - cx;
  const oy = rc.y - cy;
  const d = Math.hypot(ox, oy);
  if (d >= R) return 0;
  let nx = 0;
  let ny = 1;
  if (d > 0.001) {
    nx = ox / d;
    ny = oy / d;
  } else {
    // Centre inside: leave through the nearest side.
    const sides = [rc.x - rect.x, rect.x + rect.w - rc.x, rc.y - rect.y, rect.y + rect.h - rc.y];
    const m = sides.indexOf(Math.min(...sides));
    [nx, ny] = [[-1, 0], [1, 0], [0, -1], [0, 1]][m];
  }
  const depth = d > 0.001 ? R - d : R + Math.min(...[rc.x - rect.x, rect.x + rect.w - rc.x, rc.y - rect.y, rect.y + rect.h - rc.y]);
  rc.x += nx * depth;
  rc.y += ny * depth;
  const vn = (rc.vx - vx) * nx + rc.vy * ny;
  if (vn < 0) {
    rc.vx -= vn * nx;
    rc.vy -= vn * ny;
  }
  // 1 for a side hit, 2 for the top or bottom.
  return Math.abs(nx) > Math.abs(ny) ? 1 : 2;
}

function fall(s: State, rc: Racer) {
  rc.fallT = tune(s.difficulty).respawn;
  rc.falls++;
  rc.vx = 0;
  rc.vy = 0;
  if (!rc.bot) {
    s.falls++;
    s.events.push('failure');
  }
}

function step(s: State, rc: Racer, dt: number, input: Input | null) {
  if (rc.fallT > 0) {
    rc.fallT -= dt;
    if (rc.fallT <= 0) {
      rc.x = clamp(180 + rc.offset * 60, LEFT + 20, RIGHT - 20);
      rc.y = rc.checkY;
      rc.stun = 0;
    }
    return;
  }
  rc.dashCd = Math.max(0, rc.dashCd - dt);
  rc.dashT = Math.max(0, rc.dashT - dt);
  rc.stun = Math.max(0, rc.stun - dt);
  let wx = 0;
  let wy = 0;
  let dash = false;
  if (rc.done) wy = -0.2;
  else if (rc.bot || !input) {
    const st = steer(s, rc);
    wx = st.x;
    wy = st.y;
    dash = st.dash;
  } else {
    const p = input.pointer;
    if (p.down && p.active) {
      const ax = p.x - rc.x;
      const ay = p.y + s.camY - rc.y;
      const l = Math.hypot(ax, ay);
      if (l > 8) {
        wx = ax / l;
        wy = ay / l;
      }
    }
    if (input.held.has('left')) wx -= 1;
    if (input.held.has('right')) wx += 1;
    if (input.held.has('up')) wy -= 1;
    if (input.held.has('down')) wy += 1;
    const l = Math.hypot(wx, wy);
    if (l > 1) {
      wx /= l;
      wy /= l;
    }
    dash = input.pressed.has('action');
  }
  if (dash && rc.dashCd <= 0 && !rc.done && (wx !== 0 || wy !== 0)) {
    rc.dashT = 0.3;
    rc.dashCd = 2.4;
    if (!rc.bot) s.events.push('whoosh');
  }
  const top = SPEED * rc.speed * (rc.dashT > 0 ? 1.9 : 1);
  if (rc.stun <= 0) {
    const k = Math.min(1, 9 * dt);
    rc.vx += (wx * top - rc.vx) * k;
    rc.vy += (wy * top - rc.vy) * k;
  } else {
    rc.vx *= 1 - Math.min(1, 2 * dt);
    rc.vy *= 1 - Math.min(1, 2 * dt);
  }
  rc.x += rc.vx * dt;
  rc.y += rc.vy * dt;
  if (rc.x < LEFT + R) {
    rc.x = LEFT + R;
    rc.vx = Math.abs(rc.vx) * 0.5;
  }
  if (rc.x > RIGHT - R) {
    rc.x = RIGHT - R;
    rc.vx = -Math.abs(rc.vx) * 0.5;
  }
  if (rc.y > 60) rc.y = 60;
  const c = s.course;
  for (const w of c.walls) pushOutOfRect(rc, w, 0);
  for (const p of c.pushers) {
    const x = pusherX(p, s.t);
    const v = Math.cos(s.t * p.freq + p.phase) * p.amp * p.freq;
    const side = pushOutOfRect(rc, { x: x - p.w / 2, y: p.y - p.h / 2, w: p.w, h: p.h }, v);
    // Only a side hit shoves you; under or over a pusher you just get blocked.
    if (side === 1 && rc.stun <= 0) {
      rc.vx += v * 1.4;
      rc.stun = 0.3;
      if (!rc.bot) s.events.push('hit');
    }
  }
  for (const b of c.bumpers) {
    const ox = rc.x - b.x;
    const oy = rc.y - b.y;
    const d = Math.hypot(ox, oy);
    if (d < b.r + R && d > 0.001) {
      const nx = ox / d;
      const ny = oy / d;
      rc.x = b.x + nx * (b.r + R);
      rc.y = b.y + ny * (b.r + R);
      rc.vx = nx * 220;
      rc.vy = ny * 220;
      rc.stun = 0.2;
      if (!rc.bot) s.events.push('blip');
    }
  }
  for (const sw of c.sweepers) {
    const e = sweeperEnds(sw, s.t);
    const dx = e.x2 - e.x1;
    const dy = e.y2 - e.y1;
    const t = clamp(((rc.x - e.x1) * dx + (rc.y - e.y1) * dy) / (dx * dx + dy * dy), 0, 1);
    const px = e.x1 + dx * t;
    const py = e.y1 + dy * t;
    const ox = rc.x - px;
    const oy = rc.y - py;
    const d = Math.hypot(ox, oy);
    if (d < R + 5 && d > 0.001) {
      rc.x = px + (ox / d) * (R + 5);
      rc.y = py + (oy / d) * (R + 5);
      // Thrown along the way the bar is turning.
      const tvx = -sw.spin * (py - sw.cy);
      const tvy = sw.spin * (px - sw.cx);
      rc.vx = tvx * 1.1 + (ox / d) * 110;
      rc.vy = tvy * 1.1 + (oy / d) * 110;
      rc.stun = 0.3;
      if (!rc.bot) s.events.push('hit');
    }
  }
  for (const h of c.holes) {
    if (rc.x > h.x + 3 && rc.x < h.x + h.w - 3 && rc.y > h.y + 3 && rc.y < h.y + h.h - 3 && rc.dashT <= 0) {
      fall(s, rc);
      return;
    }
  }
  for (const cp of c.checkpoints) if (rc.y < cp - 20 && cp < rc.checkY) rc.checkY = cp;
  if (!rc.done && rc.y <= c.finishY) {
    rc.done = true;
    rc.place = ++s.finished;
    if (!rc.bot) s.events.push('success');
  }
}

function collideRacers(s: State) {
  const rs = s.racers;
  for (let i = 0; i < rs.length; i++) {
    for (let j = i + 1; j < rs.length; j++) {
      const a = rs[i];
      const b = rs[j];
      if (a.fallT > 0 || b.fallT > 0) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d < 2 * R && d > 0.001) {
        const push = (2 * R - d) / 2;
        a.x -= (dx / d) * push;
        a.y -= (dy / d) * push;
        b.x += (dx / d) * push;
        b.y += (dy / d) * push;
      }
    }
  }
}

/** Runs one tick of the race. The player is steered by `input`, or by the bot brain when it is null. */
export function race(s: State, dt: number, input: Input | null) {
  s.t += dt;
  const sub = 2;
  for (let k = 0; k < sub; k++) {
    for (const rc of s.racers) step(s, rc, dt / sub, rc.bot ? null : input);
    collideRacers(s);
  }
  for (const rc of s.racers) rc.wob += dt * (4 + Math.hypot(rc.vx, rc.vy) / 30);
}

function standing(s: State) {
  const me = player(s);
  if (me.done) return me.place;
  return 1 + s.racers.filter((r) => r !== me && (r.done || (r.fallT <= 0 && r.y < me.y))).length;
}

export function place(s: State) {
  return standing(s);
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 120);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  if (s.outcomeT > 0) {
    s.outcomeT -= dt;
    if (s.outcomeT <= 0) {
      if (!s.qualified) {
        loseRun(s, s.levelIndex === LEVEL_COUNT - 1 ? 'Beaten in the final' : 'Knocked out of the race');
        return;
      }
      const me = player(s);
      s.score += 150 + (FIELD - me.place) * 40 + Math.max(0, Math.round(TIME_LIMIT - s.t)) * 2;
      if (me.place === 1) s.wins++;
      nextLevel(s, LEVEL_COUNT, loadLevel);
    }
    return;
  }
  if (s.countdown > 0) {
    const before = Math.ceil(s.countdown);
    s.countdown -= dt;
    if (Math.ceil(s.countdown) !== before) s.events.push(s.countdown > 0 ? 'tick' : 'powerup');
    return;
  }
  race(s, dt, s.autoPlay ? null : input);
  const me = player(s);
  s.camY = clamp(me.y - 400, s.course.finishY - 140, -420);
  const slots = QUALIFY[s.levelIndex];
  if (me.done && me.place <= slots) {
    s.qualified = true;
    s.outcomeT = 1.4;
    burst(s.sparks, me.x, me.y - s.camY, '#facc15', 24, 180, s.random);
  } else if ((!me.done && s.finished >= slots) || s.t > TIME_LIMIT) {
    s.qualified = false;
    s.outcomeT = 1.4;
    s.events.push('gameOver');
  }
}
