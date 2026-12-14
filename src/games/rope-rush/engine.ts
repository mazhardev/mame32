import type { DifficultySetting } from '@/types';
import { baseState } from '../_shared/arcade/kit';
import type { BaseState, Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';

/**
 * Rope Rush: hold to shoot a rope at the nearest hook ahead, swing, and let
 * go to fly. Fall into the river and the run is over. The world is made up
 * as you go, from a seeded random source.
 */

export const W = 480;
export const H = 360;
export const WATER = H - 28;
export const START_X = 60;
export const START_Y = 230;
export const R = 9;
export const GRAVITY = 720;
export const MAX_SPEED = 720;
export const MIN_ROPE = 50;
/** The rope reels in to this share of its length when it catches. */
export const REEL_TO = 0.78;
export const REEL_SPEED = 170;

export interface Config {
  reach: number;
  gapMin: number;
  gapMax: number;
  /** Hooks bob up and down this far (pixels). */
  bob: number;
}

export const CONFIG: Record<DifficultySetting, Config> = {
  easy: { reach: 260, gapMin: 140, gapMax: 200, bob: 0 },
  normal: { reach: 235, gapMin: 160, gapMax: 230, bob: 0 },
  hard: { reach: 215, gapMin: 180, gapMax: 255, bob: 22 },
};

export interface Hook {
  x: number;
  baseY: number;
  y: number;
  phase: number;
}

export interface Star {
  x: number;
  y: number;
  taken: boolean;
}

export interface State extends BaseState {
  difficulty: DifficultySetting;
  cfg: Config;
  random: () => number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Index into hooks of the hook the rope is tied to, or -1. */
  rope: number;
  ropeLen: number;
  /** The rope reels in toward this length, which speeds up the swing. */
  ropeTarget: number;
  hooks: Hook[];
  stars: Star[];
  camX: number;
  /** Furthest x reached. */
  far: number;
  starCount: number;
  swings: number;
  started: boolean;
  /** Longest flight without a rope, in pixels. */
  longFlight: number;
  flightFrom: number;
  sparks: Spark[];
  dead: boolean;
  deadT: number;
}

export function create(difficulty: DifficultySetting, random: () => number): State {
  const s = {
    ...baseState(),
    difficulty,
    cfg: CONFIG[difficulty],
    random,
    x: START_X,
    y: START_Y,
    vx: 0,
    vy: 0,
    rope: -1,
    ropeLen: 0,
    ropeTarget: 0,
    hooks: [],
    stars: [],
    camX: 0,
    far: START_X,
    starCount: 0,
    swings: 0,
    started: false,
    longFlight: 0,
    flightFrom: START_X,
    sparks: [],
    dead: false,
    deadT: 0,
  } as State;
  // The first hook hangs just ahead of the start ledge.
  s.hooks.push({ x: START_X + 110, baseY: 70, y: 70, phase: 0 });
  extend(s, W * 2);
  return s;
}

/** Gap to the next hook: short at the start, widening the further you get. */
export function gapAt(cfg: Config, x: number, random: () => number) {
  const ramp = Math.min(1, 0.65 + x / 4000);
  const grow = Math.min(40, x / 400);
  return (cfg.gapMin + random() * (cfg.gapMax - cfg.gapMin)) * ramp + grow;
}

function extend(s: State, until: number) {
  let last = s.hooks[s.hooks.length - 1];
  while (last.x < until) {
    const x = last.x + gapAt(s.cfg, last.x, s.random);
    const baseY = 50 + s.random() * 90;
    const hook = { x, baseY, y: baseY, phase: s.random() * Math.PI * 2 };
    s.hooks.push(hook);
    // Stars sit low between hooks, where a good swing passes.
    if (s.random() < 0.7) {
      const mx = (last.x + x) / 2;
      const my = 150 + s.random() * 80;
      for (let k = -1; k <= 1; k++) s.stars.push({ x: mx + k * 22, y: my + Math.abs(k) * 10, taken: false });
    }
    last = hook;
  }
  // Forget what is far behind.
  const cut = s.camX - 200;
  if (s.hooks.length > 12 && s.hooks[0].x < cut && s.rope !== 0) {
    const drop = s.hooks.findIndex((h) => h.x >= cut);
    if (drop > 0 && (s.rope < 0 || s.rope >= drop)) {
      s.hooks.splice(0, drop);
      if (s.rope >= 0) s.rope -= drop;
    }
  }
  s.stars = s.stars.filter((st) => st.x > cut);
}

/** The hook a rope would catch now: the closest one ahead within reach. */
export function pickHook(s: State): number {
  let best = -1;
  let bestD = Infinity;
  s.hooks.forEach((h, i) => {
    if (h.x < s.x - 30 || h.y > s.y - 20) return;
    const d = Math.hypot(h.x - s.x, h.y - s.y);
    if (d > s.cfg.reach) return;
    // Prefer hooks ahead of you.
    const score = d - (h.x - s.x) * 0.6;
    if (score < bestD) {
      bestD = score;
      best = i;
    }
  });
  return best;
}

export function attach(s: State): boolean {
  const i = pickHook(s);
  if (i < 0) return false;
  const h = s.hooks[i];
  s.rope = i;
  s.ropeLen = Math.max(MIN_ROPE, Math.hypot(h.x - s.x, h.y - s.y));
  s.ropeTarget = Math.max(MIN_ROPE, Math.min(s.ropeLen * REEL_TO, WATER - 70 - h.y));
  s.swings++;
  if (!s.started) {
    // Hop off the ledge as the rope catches.
    s.vx = 170;
    s.vy = -140;
  }
  s.started = true;
  s.events.push('whoosh');
  return true;
}

export function release(s: State) {
  if (s.rope < 0) return;
  s.rope = -1;
  s.flightFrom = s.x;
  // A little kick for letting go on the up-swing.
  if (s.vx > 0) {
    s.vx *= 1.04;
    s.vy -= 30;
  }
}

export const holding = (input: Input) =>
  input.held.has('action') || input.held.has('up') || input.pointer.down;

export function update(s: State, dt: number, input: Input) {
  if (s.over) return;
  updateSparks(s.sparks, dt, 500);
  if (s.dead) {
    s.deadT -= dt;
    if (s.deadT <= 0) {
      s.over = true;
      s.events.push('gameOver');
    }
    return;
  }
  for (const h of s.hooks) h.y = h.baseY + Math.sin(s.time * 1.6 + h.phase) * s.cfg.bob;

  const hold = holding(input);
  if (!s.started) {
    // Waiting on the start ledge until the first grab.
    if (hold) attach(s);
    return;
  }
  if (hold && s.rope < 0) attach(s);
  if (!hold && s.rope >= 0) release(s);

  s.vy += GRAVITY * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  if (s.rope >= 0) {
    const h = s.hooks[s.rope];
    if (s.ropeLen > s.ropeTarget) s.ropeLen = Math.max(s.ropeTarget, s.ropeLen - REEL_SPEED * dt);
    const dx = s.x - h.x;
    const dy = s.y - h.y;
    const d = Math.hypot(dx, dy);
    if (d > s.ropeLen) {
      const nx = dx / d;
      const ny = dy / d;
      s.x = h.x + nx * s.ropeLen;
      s.y = h.y + ny * s.ropeLen;
      const out = s.vx * nx + s.vy * ny;
      if (out > 0) {
        s.vx -= out * nx;
        s.vy -= out * ny;
      }
    }
  } else if (s.x - s.flightFrom > s.longFlight) s.longFlight = s.x - s.flightFrom;
  const sp = Math.hypot(s.vx, s.vy);
  if (sp > MAX_SPEED) {
    s.vx *= MAX_SPEED / sp;
    s.vy *= MAX_SPEED / sp;
  }
  // The sky has a ceiling.
  if (s.y < R) {
    s.y = R;
    s.vy = Math.max(0, s.vy);
  }

  for (const st of s.stars) {
    if (st.taken || Math.abs(st.x - s.x) > 18 || Math.abs(st.y - s.y) > 18) continue;
    st.taken = true;
    s.starCount++;
    s.events.push('coin');
    burst(s.sparks, st.x, st.y, '#facc15', 6, 90);
  }

  if (s.x > s.far) s.far = s.x;
  s.score = Math.floor((s.far - START_X) / 10) + s.starCount * 25;
  s.camX = Math.max(s.camX, s.x - W * 0.35);
  extend(s, s.camX + W * 2);

  if (s.y > WATER - R) {
    s.dead = true;
    s.deadT = 0.9;
    s.rope = -1;
    s.events.push('failure');
    burst(s.sparks, s.x, WATER, '#7dd3fc', 24, 220);
  }
}

/** Metres travelled, for the HUD. */
export const metres = (s: State) => Math.floor((s.far - START_X) / 20);
