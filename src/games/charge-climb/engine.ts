import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';
import { createRng } from '@/utils/random';

export const W = 360;
export const H = 600;
export const LEVEL_COUNT = 6;
export const PS = 18;
export const GRAVITY = 1500;
export const MAX_CHARGE = 0.75;
export const SIDE_SPEED = 165;
export const STEP = 1 / 60;

export interface Plat {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Tower {
  height: number;
  plats: Plat[];
  goal: Plat;
  screens: number;
}

export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ground: boolean;
}

export interface State extends LevelState {
  random: () => number;
  tower: Tower;
  p: Body;
  charge: number;
  charging: boolean;
  dir: number;
  camY: number;
  checkpoint: { x: number; y: number };
  checkScreen: number;
  jumps: number;
  falls: number;
  peak: number;
  topT: number;
  squash: number;
  acc: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export const THEMES = ['Mossy Tower', 'Brick Tower', 'Sand Tower', 'Ice Tower', 'Ember Tower', 'Sky Tower'];

export function tune(d: DifficultySetting) {
  // Screens between checkpoints: a fall never sends you below your last checkpoint.
  if (d === 'easy') return { every: 1 };
  if (d === 'hard') return { every: 99 };
  return { every: 2 };
}

export function jumpVelocity(charge: number, dir: number) {
  const c = clamp(charge / MAX_CHARGE, 0.12, 1);
  return { vx: dir * SIDE_SPEED, vy: -(320 + c * 560) };
}

/** Moves a body one step through solid platforms and the tower walls. */
export function physics(b: Body, plats: Plat[], dt: number) {
  b.vy = Math.min(900, b.vy + GRAVITY * dt);
  b.x += b.vx * dt;
  if (b.x < 0) {
    b.x = 0;
    b.vx = -b.vx * 0.55;
  } else if (b.x + PS > W) {
    b.x = W - PS;
    b.vx = -b.vx * 0.55;
  }
  for (const p of plats) {
    if (b.x < p.x + p.w && b.x + PS > p.x && b.y < p.y + p.h && b.y + PS > p.y) {
      if (b.vx > 0) b.x = p.x - PS;
      else if (b.vx < 0) b.x = p.x + p.w;
      b.vx = -b.vx * 0.55;
    }
  }
  b.ground = false;
  b.y += b.vy * dt;
  for (const p of plats) {
    if (b.x < p.x + p.w && b.x + PS > p.x && b.y < p.y + p.h && b.y + PS > p.y) {
      if (b.vy > 0) {
        b.y = p.y - PS;
        b.ground = true;
        b.vx = 0;
      } else {
        b.y = p.y + p.h;
      }
      b.vy = 0;
    }
  }
}

/** Where a jump lands. */
export function landing(start: Body, plats: Plat[], charge: number, dir: number) {
  const b: Body = { ...start, ...jumpVelocity(charge, dir), ground: false };
  for (let t = 0; t < 240; t++) {
    physics(b, plats, 1 / 60);
    if (b.ground) return b;
  }
  return null;
}

export const CHARGES = Array.from({ length: 12 }, (_, k) => ((k + 1) / 12) * MAX_CHARGE);
const key = (b: Body) => `${Math.round(b.x / 3)},${Math.round(b.y)}`;

/** Breadth first search over landings from the start to the goal. Returns the jumps. */
export function solveTower(t: Tower, from?: Body, limit = 4000): { charge: number; dir: number }[] | null {
  const start: Body = from ?? { x: W / 2 - PS / 2, y: t.height - 20 - PS, vx: 0, vy: 0, ground: true };
  const seen = new Set([key(start)]);
  const queue: { b: Body; path: { charge: number; dir: number }[] }[] = [{ b: start, path: [] }];
  let head = 0;
  while (head < queue.length && head < limit) {
    const { b, path } = queue[head++];
    for (const dir of [-1, 0, 1]) {
      for (const charge of CHARGES) {
        const l = landing(b, t.plats, charge, dir);
        if (!l) continue;
        const step = [...path, { charge, dir }];
        if (onGoal(t, l)) return step;
        const k = key(l);
        if (seen.has(k)) continue;
        seen.add(k);
        queue.push({ b: l, path: step });
      }
    }
  }
  return null;
}

export function onGoal(t: Tower, b: Body) {
  return b.ground && Math.abs(b.y + PS - t.goal.y) < 1 && b.x + PS > t.goal.x && b.x < t.goal.x + t.goal.w;
}

export function makeTower(index: number, variant: number): Tower {
  const r = createRng(`charge-climb-${index}-${variant}`).next;
  const screens = 3 + Math.floor(index / 2);
  const height = screens * H;
  const plats: Plat[] = [{ x: -10, y: height - 20, w: W + 20, h: 40 }];
  let y = height - 20;
  let x = W / 2;
  const minW = 70 - index * 6;
  while (y > 170) {
    y -= 95 + r() * (55 + index * 6);
    const w = minW + r() * 50;
    x = clamp(x + (r() < 0.5 ? -1 : 1) * (60 + r() * 90), 0, W - w);
    plats.push({ x, y, w, h: 14 });
    // A decoy ledge now and then.
    if (r() < 0.35) {
      const dx = x > W / 2 ? 10 + r() * 60 : W - 80 - r() * 60;
      plats.push({ x: dx, y: y + 30 + r() * 40, w: 40 + r() * 30, h: 14 });
    }
  }
  const goal = { x: clamp(x + (r() < 0.5 ? -70 : 70), 20, W - 110), y: 110, w: 90, h: 14 };
  plats.push(goal);
  return { height, plats, goal, screens };
}

/** The first layout of each tower that the solver can climb (checked by the tests). */
export const TOWER_VARIANT = [0, 2, 7, 0, 8, 4];
export const tower = (index: number): Tower => makeTower(index, TOWER_VARIANT[index]);

export function loadLevel(s: State) {
  s.tower = tower(s.levelIndex);
  const t = s.tower;
  s.p = { x: W / 2 - PS / 2, y: t.height - 20 - PS, vx: 0, vy: 0, ground: true };
  s.checkpoint = { x: s.p.x, y: s.p.y };
  s.checkScreen = 0;
  s.charge = 0;
  s.charging = false;
  s.dir = 0;
  s.camY = t.height - H;
  s.peak = s.p.y;
  s.topT = 0;
  s.banner = THEMES[s.levelIndex];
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
    jumps: 0,
    falls: 0,
    squash: 0,
    acc: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

export function jump(s: State, charge: number, dir: number) {
  if (s.over || !s.p.ground) return false;
  const v = jumpVelocity(charge, dir);
  s.p.vx = v.vx;
  s.p.vy = v.vy;
  s.p.ground = false;
  s.charge = 0;
  s.charging = false;
  s.jumps++;
  s.events.push('jump');
  return true;
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 400);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  const t = s.tower;
  if (s.topT > 0) {
    s.topT -= dt;
    if (s.topT <= 0) {
      s.score += 250 + Math.max(0, 200 - s.jumps * 2);
      nextLevel(s, LEVEL_COUNT, loadLevel);
    }
    return;
  }
  const p = s.p;
  s.squash = Math.max(0, s.squash - dt * 4);
  if (p.ground) {
    const ptr = input.pointer;
    const keyHold = input.held.has('action') || input.held.has('up');
    const holding = keyHold || (ptr.active && ptr.down);
    if (holding) {
      s.charging = true;
      s.charge = Math.min(MAX_CHARGE, s.charge + dt);
      if (ptr.active && ptr.down && !keyHold) {
        const dx = ptr.x - (p.x + PS / 2);
        s.dir = Math.abs(dx) < 28 ? 0 : Math.sign(dx);
      } else s.dir = (input.held.has('right') ? 1 : 0) - (input.held.has('left') ? 1 : 0);
      if (Math.floor(s.charge * 16) !== Math.floor((s.charge - dt) * 16)) s.events.push('tick');
    } else if (s.charging) {
      jump(s, s.charge, s.dir);
    }
  }
  const wasGround = p.ground;
  // Fixed 60 Hz steps so every jump of the same charge lands in the same place.
  s.acc += dt;
  while (s.acc >= STEP - 1e-9) {
    s.acc -= STEP;
    physics(p, t.plats, STEP);
  }
  if (!wasGround && p.ground) {
    s.squash = 1;
    s.events.push('hit');
    // A fall is a landing well below the highest point you stood on.
    if (p.y - s.peak > 220) {
      s.falls++;
      s.events.push('failure');
    }
    if (p.y < s.peak) s.peak = p.y;
    else if (p.y - s.peak > 220) s.peak = p.y;
    const screen = Math.floor((t.height - (p.y + PS)) / H);
    const every = tune(s.difficulty).every;
    const cp = Math.floor(screen / every) * every;
    if (cp > s.checkScreen) {
      s.checkScreen = cp;
      s.checkpoint = { x: p.x, y: p.y };
      s.events.push('powerup');
    }
    if (onGoal(t, p)) {
      s.topT = 1.2;
      burst(s.sparks, p.x + PS / 2, p.y - s.camY, '#facc15', 24, 200, s.random);
      s.events.push('levelComplete');
    }
  }
  // Fell below the last checkpoint's screen: pop back to the checkpoint.
  const bottom = t.height - s.checkScreen * H;
  if (s.checkScreen > 0 && p.y > bottom + 40) {
    p.x = s.checkpoint.x;
    p.y = s.checkpoint.y;
    p.vx = 0;
    p.vy = 0;
  }
  // The camera shows one screen of the tower at a time.
  const screenTop = Math.floor((p.y + PS / 2) / H) * H;
  s.camY += (clamp(screenTop, 0, t.height - H) - s.camY) * Math.min(1, dt * 10);
}
