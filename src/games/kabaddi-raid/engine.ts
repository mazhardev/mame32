import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';

export const W = 360;
export const H = 600;
export const LEVEL_COUNT = 10;
export const COURT = { x: 20, y: 70, w: 320, h: 500 };
export const MID = 320;
export const BONUS_Y = 140;
export const R = 13;
const SPEED = 150;
const DASH = 340;

export interface Defender {
  x: number;
  y: number;
  hx: number;
  hy: number;
  out: boolean;
  lungeT: number;
  restT: number;
  vx: number;
  vy: number;
  touched: boolean;
}

export interface State extends LevelState {
  random: () => number;
  autoPlay: boolean;
  x: number;
  y: number;
  dashT: number;
  dashCool: number;
  breath: number;
  raiding: boolean;
  crossed: boolean;
  bonus: boolean;
  defenders: Defender[];
  points: number;
  target: number;
  raidsLeft: number;
  hearts: number;
  caughtT: number;
  totalTouches: number;
  superRaids: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { hearts: 3, breath: 12, react: 0.75, raids: 7 };
  if (d === 'hard') return { hearts: 2, breath: 9.5, react: 1, raids: 6 };
  return { hearts: 3, breath: 10.5, react: 0.88, raids: 6 };
}

export function teamSize(index: number) {
  return Math.min(6, 4 + Math.floor(index / 4));
}

export function targetFor(index: number) {
  return 3 + Math.floor(index * 0.45);
}

function line(s: State) {
  const n = teamSize(s.levelIndex);
  s.defenders = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const hx = COURT.x + 40 + t * (COURT.w - 80);
    const hy = 170 + Math.sin(t * Math.PI) * -60 + 30;
    s.defenders.push({ x: hx, y: hy, hx, hy, out: false, lungeT: 0, restT: 0, vx: 0, vy: 0, touched: false });
  }
}

function startRaid(s: State) {
  s.x = W / 2;
  s.y = 470;
  s.breath = tune(s.difficulty).breath;
  s.raiding = false;
  s.crossed = false;
  s.bonus = false;
  s.dashT = 0;
  s.caughtT = 0;
  for (const d of s.defenders) {
    d.touched = false;
    d.lungeT = 0;
    d.restT = 0;
    d.x = d.hx;
    d.y = d.hy;
  }
}

export function loadLevel(s: State) {
  s.points = 0;
  s.target = targetFor(s.levelIndex);
  s.raidsLeft = tune(s.difficulty).raids;
  line(s);
  startRaid(s);
  s.banner = `Match ${s.levelIndex + 1}: ${s.target} points in ${s.raidsLeft} raids`;
  s.bannerT = 1.3;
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
    dashCool: 0,
    totalTouches: 0,
    superRaids: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

export function active(s: State) {
  return s.defenders.filter((d) => !d.out);
}

function endRaid(s: State, safe: boolean, why = 'Tackled!') {
  const touched = s.defenders.filter((d) => d.touched && !d.out);
  if (safe) {
    let pts = touched.length + (s.bonus ? 1 : 0);
    for (const d of touched) d.out = true;
    s.totalTouches += touched.length;
    if (touched.length >= 3) s.superRaids++;
    if (active(s).length === 0) {
      pts += 2;
      line(s);
      s.banner = `All out! +${pts}`;
    } else s.banner = pts > 0 ? `Safe! +${pts}` : 'Empty raid';
    s.points += pts;
    s.score += pts * 30;
    s.events.push(pts > 0 ? 'success' : 'blip');
  } else {
    s.banner = why;
    s.events.push('failure');
    burst(s.sparks, s.x, s.y, '#f87171', 16, 130, s.random);
  }
  s.bannerT = 0.9;
  s.raidsLeft--;
  if (s.points >= s.target) {
    s.score += 150 + s.raidsLeft * 40;
    nextLevel(s, LEVEL_COUNT, loadLevel);
    return;
  }
  if (s.raidsLeft <= 0) {
    s.hearts--;
    if (s.hearts <= 0) {
      loseRun(s, `${s.points} of ${s.target} points`);
      return;
    }
    const short = s.target - s.points;
    loadLevel(s);
    s.banner = `Short by ${short}, play again`;
    return;
  }
  startRaid(s);
}

/** Where the autopilot runs and when it dashes. */
export function autopilot(s: State) {
  const live = active(s);
  const touched = live.filter((d) => d.touched).length;
  const threat = live.find((d) => d.lungeT > 0 && Math.hypot(d.x - s.x, d.y - s.y) < 46);
  const goHome = touched >= (live.length >= 5 ? 2 : 1) || s.breath < 4.5;
  let tx = s.x;
  let ty = MID + 40;
  if (!goHome) {
    // The loneliest defender is the safest touch.
    let best: Defender | null = null;
    let bestScore = -Infinity;
    for (const d of live) {
      const others = live.filter((o) => o !== d && Math.hypot(o.x - d.x, o.y - d.y) < 70).length;
      const sc = -others * 80 - Math.hypot(d.x - s.x, d.y - s.y) * 0.3 + d.y * 0.3;
      if (sc > bestScore) {
        bestScore = sc;
        best = d;
      }
    }
    if (best) {
      tx = best.x;
      ty = best.y + 4;
    }
  } else {
    tx = clamp(s.x, COURT.x + 30, COURT.x + COURT.w - 30);
    const near = live.find((d) => Math.hypot(d.x - s.x, d.y - s.y) < 60);
    if (near) tx += Math.sign(s.x - near.x || 1) * 40;
  }
  const dx = tx - s.x;
  const dy = ty - s.y;
  const d = Math.hypot(dx, dy) || 1;
  return { mx: d < 4 ? 0 : dx / d, my: d < 4 ? 0 : dy / d, dash: !!threat || (goHome && live.some((o) => Math.hypot(o.x - s.x, o.y - s.y) < 70)) };
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 0);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  const t = tune(s.difficulty);
  let mx = 0;
  let my = 0;
  let dash = false;
  if (s.autoPlay) {
    const a = autopilot(s);
    mx = a.mx;
    my = a.my;
    dash = a.dash;
  } else if (input.pointer.down) {
    const dx = input.pointer.x - s.x;
    const dy = input.pointer.y - s.y;
    const d = Math.hypot(dx, dy);
    if (d > 6) {
      mx = dx / d;
      my = dy / d;
    }
  }
  if (!s.autoPlay) {
    if (input.held.has('left')) mx = -1;
    if (input.held.has('right')) mx = 1;
    if (input.held.has('up')) my = -1;
    if (input.held.has('down')) my = 1;
    dash = input.pressed.has('action') || input.pressed.has('action2');
  }
  const ml = Math.hypot(mx, my);
  if (ml > 1) {
    mx /= ml;
    my /= ml;
  }
  s.dashCool = Math.max(0, s.dashCool - dt);
  if (dash && s.dashCool <= 0 && ml > 0) {
    s.dashT = 0.22;
    s.dashCool = 1.1;
    s.events.push('whoosh');
  }
  const sp = s.dashT > 0 ? DASH : SPEED;
  s.dashT = Math.max(0, s.dashT - dt);
  s.x = clamp(s.x + mx * sp * dt, COURT.x + R, COURT.x + COURT.w - R);
  s.y = clamp(s.y + my * sp * dt, COURT.y + R, COURT.y + COURT.h - R);
  if (s.y < MID) {
    s.raiding = true;
    s.crossed = true;
  }
  if (s.crossed) s.breath -= dt;
  if (s.y < BONUS_Y && active(s).length >= 5) s.bonus = true;
  // Defenders.
  const lv = s.levelIndex;
  const live = active(s);
  for (const d of live) {
    if (d.restT > 0) {
      d.restT -= dt;
      continue;
    }
    const dx = s.x - d.x;
    const dy = s.y - d.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (d.lungeT > 0) {
      d.lungeT -= dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.lungeT <= 0) d.restT = 0.7;
    } else if (s.raiding && s.y < MID + 10) {
      // Close in as a chain, cautious until the raider comes near.
      const near = live.filter((o) => Math.hypot(o.x - s.x, o.y - s.y) < 90).length;
      const want = dist < 120 ? (near >= 2 ? 1 : 0.4) : 0.25;
      const speed = (60 + lv * 6) * t.react * want;
      const homePull = 0.6;
      d.x += ((dx / dist) * speed + (d.hx - d.x) * homePull * (1 - want)) * dt;
      d.y += ((dy / dist) * speed + (d.hy - d.y) * homePull * (1 - want)) * dt;
      d.y = Math.min(d.y, MID - R);
      if (dist < 56 + lv * 2 && s.random() < dt * (0.9 + lv * 0.1) * t.react) {
        d.lungeT = 0.28;
        const ls = 260;
        d.vx = (dx / dist) * ls;
        d.vy = (dy / dist) * ls;
      }
    } else {
      d.x += (d.hx - d.x) * 2 * dt;
      d.y += (d.hy - d.y) * 2 * dt;
    }
    d.x = clamp(d.x, COURT.x + R, COURT.x + COURT.w - R);
    d.y = clamp(d.y, COURT.y + R, MID - R);
  }
  // Contacts: a touch counts; a lunge that lands is a tackle unless you are dashing.
  let grabbing = 0;
  for (const d of live) {
    const dist = Math.hypot(s.x - d.x, s.y - d.y);
    if (dist < R * 2) {
      if (!d.touched) {
        d.touched = true;
        s.events.push('hit');
        burst(s.sparks, d.x, d.y, '#facc15', 8, 90, s.random);
      }
      if (d.lungeT > 0 && s.dashT <= 0) grabbing++;
      // Push apart.
      const nx = (s.x - d.x) / (dist || 1);
      const ny = (s.y - d.y) / (dist || 1);
      s.x += nx * (R * 2 - dist) * 0.6;
      s.y += ny * (R * 2 - dist) * 0.6;
    }
  }
  if (grabbing > 0) {
    endRaid(s, false);
    return;
  }
  if (s.crossed && s.y > MID + R) {
    endRaid(s, true);
    return;
  }
  if (s.crossed && s.breath <= 0) {
    endRaid(s, false, 'Out of breath');
  }
}
