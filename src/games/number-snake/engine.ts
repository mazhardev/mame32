import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { BaseState, Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';

export const W = 360;
export const H = 600;
export const LANES = 5;
export const LANE = W / LANES;
export const BLOCK = LANE - 6;
export const HEAD_Y = 440;
export const HEAD_R = 11;
export const SPACING = 17;
const SMASH_GAP = 0.055;
const KEY_SPEED = 380;
const DRAG_SPEED = 1100;

export interface Block {
  lane: number;
  y: number;
  value: number;
  max: number;
}

export interface Pickup {
  x: number;
  y: number;
  value: number;
}

/** A short fence on a lane boundary that the snake cannot slide through. */
export interface Fence {
  x: number;
  y: number;
  len: number;
}

interface Tuning {
  speed: number;
  /** How far above the snake's length block numbers may go. */
  over: number;
  /** Most balls in one group of pickups. */
  pickups: number;
  /** The weakest block in a full wall costs up to this share of the snake. */
  safe: number;
}

export const TUNING: Record<DifficultySetting, Tuning> = {
  easy: { speed: 165, over: 4, pickups: 4, safe: 0.3 },
  normal: { speed: 195, over: 9, pickups: 3, safe: 0.45 },
  hard: { speed: 225, over: 15, pickups: 3, safe: 0.6 },
};

export interface State extends BaseState {
  difficulty: DifficultySetting;
  random: () => number;
  headX: number;
  length: number;
  maxLength: number;
  blocks: Block[];
  pickups: Pickup[];
  fences: Fence[];
  trail: { x: number; y: number }[];
  smashing: Block | null;
  smashTimer: number;
  distance: number;
  toNext: number;
  spawns: number;
  smashed: number;
  bigSmash: number;
  sparks: Spark[];
  /** Tests and demos: steer by itself. */
  autoPlay?: boolean;
}

export const blockX = (b: Pick<Block, 'lane'>) => b.lane * LANE + 3;

export function create(difficulty: DifficultySetting, random: () => number): State {
  const s: State = {
    ...baseState(),
    difficulty,
    random,
    headX: W / 2,
    length: 4,
    maxLength: 4,
    blocks: [],
    pickups: [],
    fences: [],
    trail: [],
    smashing: null,
    smashTimer: 0,
    distance: 0,
    toNext: 120,
    spawns: 0,
    smashed: 0,
    bigSmash: 0,
    sparks: [],
  };
  for (let y = HEAD_Y; y < H + 40; y += 6) s.trail.unshift({ x: W / 2, y });
  return s;
}

export const speedOf = (s: State) => TUNING[s.difficulty].speed + Math.min(120, s.distance / 400);

const rint = (random: () => number, lo: number, hi: number) => lo + Math.floor(random() * (hi - lo + 1));

/**
 * Spawns the next piece of road above the screen. Full rows always keep at
 * least one block the snake can break through.
 */
export function spawn(s: State) {
  const t = TUNING[s.difficulty];
  const y = -BLOCK - 10;
  // The road repeats: a full wall, balls, a broken row, balls.
  const kind = [0, 2, 1, 2][s.spawns % 4];
  s.spawns++;
  const top = Math.max(2, s.length + t.over);
  if (kind === 0 && s.length >= 2) {
    // A full wall of five blocks: one of them is always weaker than the snake.
    const safe = rint(s.random, 0, LANES - 1);
    for (let lane = 0; lane < LANES; lane++) {
      const value = lane === safe ? rint(s.random, 1, Math.max(1, Math.min(s.length - 1, Math.ceil(s.length * t.safe)))) : rint(s.random, 1, top);
      s.blocks.push({ lane, y, value, max: value });
    }
    s.toNext = BLOCK + 150;
    return;
  }
  if (kind === 1 || s.length < 2) {
    // A few blocks with gaps, and fences hanging below some of them.
    const lanes = [0, 1, 2, 3, 4].filter(() => s.random() < 0.45);
    if (lanes.length === LANES) lanes.pop();
    for (const lane of lanes) {
      const value = rint(s.random, 1, top);
      s.blocks.push({ lane, y, value, max: value });
      if (s.random() < 0.5) {
        const side = s.random() < 0.5 ? lane : lane + 1;
        if (side > 0 && side < LANES) s.fences.push({ x: side * LANE, y: y + BLOCK, len: 70 + s.random() * 90 });
      }
    }
    s.toNext = BLOCK + 170;
    return;
  }
  // Balls to collect.
  const n = rint(s.random, 2, t.pickups);
  const used = new Set<number>();
  for (let k = 0; k < n; k++) {
    const lane = rint(s.random, 0, LANES - 1);
    if (used.has(lane)) continue;
    used.add(lane);
    s.pickups.push({ x: lane * LANE + LANE / 2, y: y + 30 + s.random() * 60, value: rint(s.random, 1, 5) });
  }
  s.toNext = 150;
}

/** How much of the head's width lies under a block (0 when it is clear of it). */
function overlapX(s: State, b: Block): number {
  const x0 = blockX(b);
  return Math.max(0, Math.min(s.headX + HEAD_R, x0 + BLOCK) - Math.max(s.headX - HEAD_R, x0));
}

/** The block in the snake's way, if its face is touching the head: the one most of the head is under. */
function blockAhead(s: State): Block | null {
  let best: Block | null = null;
  let most = 0;
  for (const b of s.blocks) {
    const bottom = b.y + BLOCK;
    if (bottom < HEAD_Y - HEAD_R - 2 || bottom > HEAD_Y) continue;
    const o = overlapX(s, b);
    if (o > most) {
      most = o;
      best = b;
    }
  }
  return best;
}

/** Moves the head toward `target` without sliding through blocks or fences beside it. */
function steer(s: State, target: number, maxStep: number) {
  let nx = s.headX + clamp(target - s.headX, -maxStep, maxStep);
  nx = clamp(nx, HEAD_R, W - HEAD_R);
  for (const b of s.blocks) {
    // Blocks level with the head, including ones just touching it, are walls to the side.
    if (!(b.y < HEAD_Y + HEAD_R && b.y + BLOCK > HEAD_Y - HEAD_R - 3)) continue;
    const x0 = blockX(b);
    if (s.headX <= x0) nx = Math.min(nx, x0 - HEAD_R);
    else if (s.headX >= x0 + BLOCK) nx = Math.max(nx, x0 + BLOCK + HEAD_R);
  }
  for (const f of s.fences) {
    if (!(f.y < HEAD_Y + HEAD_R && f.y + f.len > HEAD_Y - HEAD_R)) continue;
    if (s.headX <= f.x) nx = Math.min(nx, f.x - HEAD_R);
    else nx = Math.max(nx, f.x + HEAD_R);
  }
  s.headX = nx;
}

/** Autopilot target: the lane in the next row with the best number, or the nearest ball. */
export function autoTarget(s: State): number {
  const ahead = s.blocks.filter((b) => b.y + BLOCK < HEAD_Y - HEAD_R && b.y > -BLOCK - 20).sort((a, b) => b.y - a.y);
  const rowY = ahead.length ? ahead[0].y : null;
  const pick = s.pickups.filter((p) => p.y < HEAD_Y && p.y > HEAD_Y - 260).sort((a, b) => b.y - a.y)[0];
  if (rowY === null || (pick && pick.y > rowY + BLOCK)) return pick ? pick.x : s.headX;
  let best = s.headX;
  let bestCost = Infinity;
  for (let lane = 0; lane < LANES; lane++) {
    const b = s.blocks.find((x) => x.lane === lane && x.y === rowY);
    const cx = lane * LANE + LANE / 2;
    const cost = (b ? b.value * 10 : 0) + Math.abs(cx - s.headX) * 0.02;
    if (cost < bestCost) {
      bestCost = cost;
      best = cx;
    }
  }
  return best;
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 200);

  // Steering.
  if (s.autoPlay) steer(s, autoTarget(s), KEY_SPEED * 1.4 * dt);
  else {
    const p = input.pointer;
    if (p.active && (p.down || p.type !== 'touch')) steer(s, p.x, DRAG_SPEED * dt);
    if (input.held.has('left')) steer(s, -W, KEY_SPEED * dt);
    if (input.held.has('right')) steer(s, W * 2, KEY_SPEED * dt);
  }

  // Smashing through a block stops the road.
  const ahead = blockAhead(s);
  if (ahead) {
    if (s.smashing !== ahead) {
      s.smashing = ahead;
      s.smashTimer = 0;
    }
    s.smashTimer -= dt;
    while (s.smashTimer <= 0 && ahead.value > 0 && !s.over) {
      s.smashTimer += SMASH_GAP;
      ahead.value--;
      s.length--;
      s.smashed++;
      s.score++;
      s.events.push('tick');
      if (s.length <= 0) {
        s.length = 0;
        s.over = true;
        s.events.push('gameOver');
        return;
      }
    }
    if (ahead.value <= 0) {
      s.blocks.splice(s.blocks.indexOf(ahead), 1);
      s.smashing = null;
      s.bigSmash = Math.max(s.bigSmash, ahead.max);
      burst(s.sparks, blockX(ahead) + BLOCK / 2, ahead.y + BLOCK / 2, '#fde68a', 14, 160, s.random);
      s.events.push(ahead.max >= 20 ? 'explosion' : 'pop');
    }
    return;
  }
  s.smashing = null;

  let v = speedOf(s) * dt;
  // Never let a block in front of the head jump past its face in one step.
  for (const b of s.blocks) {
    const gap = HEAD_Y - HEAD_R - (b.y + BLOCK);
    if (gap >= 0 && gap < v && overlapX(s, b) > 0) v = gap;
  }
  s.distance += v;
  s.toNext -= v;
  if (s.toNext <= 0) spawn(s);
  for (const b of s.blocks) b.y += v;
  for (const p of s.pickups) p.y += v;
  for (const f of s.fences) f.y += v;
  for (const t of s.trail) t.y += v;
  s.trail.push({ x: s.headX, y: HEAD_Y });
  while (s.trail.length && s.trail[0].y > H + 30) s.trail.shift();
  s.blocks = s.blocks.filter((b) => b.y < H + 10);
  s.fences = s.fences.filter((f) => f.y < H + 10);

  for (let i = s.pickups.length - 1; i >= 0; i--) {
    const p = s.pickups[i];
    if (p.y > H + 20) s.pickups.splice(i, 1);
    else if ((p.x - s.headX) ** 2 + (p.y - HEAD_Y) ** 2 <= (HEAD_R + 13) ** 2) {
      s.length += p.value;
      s.maxLength = Math.max(s.maxLength, s.length);
      s.pickups.splice(i, 1);
      s.events.push('coin');
    }
  }
}

/** Where to draw each body ball, walking back along the head's trail. */
export function bodyPoints(s: State, max = 40): { x: number; y: number }[] {
  const out = [{ x: s.headX, y: HEAD_Y }];
  const n = Math.min(s.length, max);
  let need = SPACING;
  for (let i = s.trail.length - 1; i > 0 && out.length < n; i--) {
    const a = s.trail[i];
    const b = s.trail[i - 1];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    let along = 0;
    while (seg > 0 && along + need <= seg && out.length < n) {
      along += need;
      const k = along / seg;
      out.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
      need = SPACING;
    }
    need -= seg - along;
  }
  return out;
}
