import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { BaseState, Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';

export const W = 360;
export const H = 600;
export const SKIER_Y = 210;
export const SKIER_R = 8;
/** Pixels of slope per metre shown to the player. */
export const PX_PER_M = 8;
/** Headings from hard left (-3) to hard right (3), in radians from straight down. */
export const ANGLES = [-1.3, -0.85, -0.42, 0, 0.42, 0.85, 1.3];
const MAX_SPEED = 300;
const AIR_TIME = 1.1;

export type Kind = 'tree' | 'rock' | 'stump' | 'mogul' | 'ramp' | 'flag' | 'cocoa';

export interface Thing {
  kind: Kind;
  x: number;
  y: number;
  /** Flags come in pairs: the gate id links them; the left flag carries `left`. */
  gate?: number;
  left?: boolean;
  r: number;
  used?: boolean;
}

interface Tuning {
  monsterAt: number;
  density: number;
  monsterSpeed: number;
}

export const TUNING: Record<DifficultySetting, Tuning> = {
  easy: { monsterAt: 1800, density: 0.8, monsterSpeed: 0.9 },
  normal: { monsterAt: 1100, density: 1, monsterSpeed: 0.95 },
  hard: { monsterAt: 600, density: 1.25, monsterSpeed: 1 },
};

export interface State extends BaseState {
  difficulty: DifficultySetting;
  random: () => number;
  x: number;
  heading: number;
  speed: number;
  air: number;
  hop: number;
  hopCool: number;
  down: number;
  hearts: number;
  things: Thing[];
  traveled: number;
  toSpawn: number;
  nextGate: number;
  gateId: number;
  gates: number;
  gatesMissed: number;
  jumps: number;
  crashes: number;
  /** How far behind the snow beast is, in pixels; Infinity until it shows up. */
  beast: number;
  beastAwake: boolean;
  trail: { x: number; y: number }[];
  steerT: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
  caught: boolean;
  /** Tests and demos: steers by itself. */
  autoPlay?: boolean;
}

export const metres = (s: Pick<State, 'traveled'>) => Math.floor(s.traveled / PX_PER_M);
export const angle = (s: State) => ANGLES[s.heading + 3];

export function create(difficulty: DifficultySetting, random: () => number): State {
  return {
    ...baseState(),
    difficulty,
    random,
    x: W / 2,
    heading: 0,
    speed: 80,
    air: 0,
    hop: 0,
    hopCool: 0,
    down: 0,
    hearts: 3,
    things: [],
    traveled: 0,
    toSpawn: 40,
    nextGate: 500,
    gateId: 0,
    gates: 0,
    gatesMissed: 0,
    jumps: 0,
    crashes: 0,
    beast: Infinity,
    beastAwake: false,
    trail: [],
    steerT: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
    caught: false,
  };
}

const RADIUS: Record<Kind, number> = { tree: 11, rock: 9, stump: 7, mogul: 12, ramp: 14, flag: 5, cocoa: 9 };

function place(s: State, kind: Kind, x: number, y: number, extra: Partial<Thing> = {}) {
  s.things.push({ kind, x, y, r: RADIUS[kind], ...extra });
}

/** Scatters new obstacles below the screen as the slope scrolls up. */
export function spawn(s: State) {
  const t = TUNING[s.difficulty];
  const y = H + 30;
  const roll = s.random();
  const count = s.random() < 0.55 * t.density ? 2 : 1;
  for (let k = 0; k < count; k++) {
    const x = 16 + s.random() * (W - 32);
    if (s.things.some((o) => Math.abs(o.y - y) < 40 && Math.abs(o.x - x) < 40)) continue;
    const r = s.random();
    const kind: Kind = r < 0.42 ? 'tree' : r < 0.58 ? 'rock' : r < 0.7 ? 'stump' : r < 0.86 ? 'mogul' : r < 0.95 ? 'ramp' : 'cocoa';
    if (kind === 'cocoa' && s.hearts >= 3 && !s.beastAwake) continue;
    place(s, kind, x, y + s.random() * 20);
  }
  s.toSpawn = (70 + roll * 70) / t.density;
}

function spawnGate(s: State) {
  const width = s.difficulty === 'easy' ? 90 : s.difficulty === 'normal' ? 74 : 62;
  const cx = width / 2 + 20 + s.random() * (W - width - 40);
  const id = ++s.gateId;
  // Keep the gate clear of other obstacles.
  s.things = s.things.filter((o) => !(Math.abs(o.y - (H + 40)) < 50 && Math.abs(o.x - cx) < width));
  place(s, 'flag', cx - width / 2, H + 40, { gate: id, left: true });
  place(s, 'flag', cx + width / 2, H + 40, { gate: id });
  s.nextGate = 420 + s.random() * 260;
}

/** Autopilot: look down the slope and turn toward the clearest line. */
export function autoHeading(s: State): number {
  let best = s.heading;
  let bestV = -Infinity;
  for (let h = -2; h <= 2; h++) {
    const a = ANGLES[h + 3];
    let v = Math.cos(a) * 30 - Math.abs(h - s.heading) * 2;
    for (const o of s.things) {
      if (o.kind === 'flag' || o.kind === 'cocoa' || o.kind === 'ramp') continue;
      const dy = o.y - SKIER_Y;
      if (dy < -10 || dy > 220) continue;
      const px = s.x + Math.tan(a) * dy;
      const gap = Math.abs(px - o.x);
      if (gap < o.r + SKIER_R + 14) v -= 200 / (1 + dy / 60);
    }
    const edge = s.x + Math.tan(a) * 120;
    if (edge < 24 || edge > W - 24) v -= 120;
    for (const o of s.things) {
      if (o.kind === 'cocoa' || (o.kind === 'flag' && o.left)) {
        const dy = o.y - SKIER_Y;
        if (dy < 0 || dy > 240) continue;
        const target = o.kind === 'flag' ? o.x + (s.difficulty === 'easy' ? 45 : s.difficulty === 'normal' ? 37 : 31) : o.x;
        v -= Math.abs(s.x + Math.tan(a) * dy - target) * 0.08;
      }
    }
    if (v > bestV) {
      bestV = v;
      best = h;
    }
  }
  return best;
}

function crash(s: State, o: Thing) {
  s.down = 0.9;
  s.speed = 0;
  s.hearts--;
  s.crashes++;
  burst(s.sparks, s.x, SKIER_Y, '#f1f5f9', 14, 120, s.random);
  s.events.push('hit');
  o.used = true;
  if (s.hearts <= 0) {
    s.over = true;
    s.events.push('gameOver');
  }
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 200);
  if (s.bannerT > 0) s.bannerT -= dt;
  if (s.hopCool > 0) s.hopCool -= dt;

  // Steering: arrows step the heading; the pointer points it.
  s.steerT -= dt;
  if (s.autoPlay) {
    if (s.steerT <= 0) {
      const h = autoHeading(s);
      s.heading += Math.sign(h - s.heading);
      s.steerT = 0.08;
    }
  } else {
    const p = input.pointer;
    if (p.active && (p.down || p.type !== 'touch')) {
      const want = clamp(Math.round(((p.x - s.x) / 70) * 1.2), -3, 3);
      if (s.steerT <= 0 && want !== s.heading) {
        s.heading += Math.sign(want - s.heading);
        s.steerT = 0.07;
      }
    }
    for (const [a, d] of [
      ['left', -1],
      ['right', 1],
    ] as const) {
      if (input.pressed.has(a) || (input.held.has(a) && s.steerT <= 0)) {
        s.heading = clamp(s.heading + d, -3, 3);
        s.steerT = input.pressed.has(a) ? 0.22 : 0.12;
      }
    }
    if (input.pressed.has('down')) s.heading = 0;
    if ((input.pressed.has('action') || input.pressed.has('up')) && s.air <= 0 && s.hop <= 0 && s.hopCool <= 0 && s.down <= 0) {
      s.hop = 0.45;
      s.hopCool = 0.9;
      s.events.push('jump');
    }
  }

  // Speed builds up when pointing downhill.
  const a = angle(s);
  if (s.down > 0) {
    s.down -= dt;
  } else if (s.air <= 0) {
    const target = MAX_SPEED * (0.25 + 0.75 * Math.cos(a)) * (1 + Math.min(0.35, s.traveled / 60000));
    s.speed += (target - s.speed) * Math.min(1, dt * (target > s.speed ? 1.2 : 2.5));
  }
  if (s.air > 0) s.air -= dt;
  if (s.hop > 0) s.hop -= dt;
  const vy = s.down > 0 ? 0 : s.speed * Math.cos(a);
  const vx = s.down > 0 ? 0 : s.speed * Math.sin(a);
  s.x = clamp(s.x + vx * dt, 12, W - 12);
  const dy = vy * dt;
  s.traveled += dy;
  for (const o of s.things) o.y -= dy;
  for (const t of s.trail) t.y -= dy;
  if (s.air <= 0 && s.down <= 0) s.trail.push({ x: s.x, y: SKIER_Y + 6 });
  while (s.trail.length && s.trail[0].y < -20) s.trail.shift();
  if (s.trail.length > 200) s.trail.shift();

  s.toSpawn -= dy;
  s.nextGate -= dy;
  if (s.toSpawn <= 0) spawn(s);
  if (s.nextGate <= 0) spawnGate(s);

  // Collisions.
  const flying = s.air > 0 || s.hop > 0;
  for (const o of s.things) {
    if (o.used) continue;
    if (o.kind === 'flag') {
      if (o.left && o.y < SKIER_Y && o.y > SKIER_Y - 40) {
        o.used = true;
        const right = s.things.find((f) => f.gate === o.gate && !f.left);
        if (right) right.used = true;
        if (s.x > o.x && right && s.x < right.x) {
          s.gates++;
          s.score += 50;
          s.banner = 'Gate! +50';
          s.bannerT = 0.8;
          s.events.push('coin');
        } else s.gatesMissed++;
      }
      continue;
    }
    const dx = o.x - s.x;
    const dyy = o.y - SKIER_Y;
    if (dx * dx + dyy * dyy > (o.r + SKIER_R) ** 2) continue;
    if (o.kind === 'cocoa') {
      o.used = true;
      s.hearts = Math.min(3, s.hearts + 1);
      if (s.beastAwake) s.beast += 160;
      s.banner = 'Hot cocoa! +1 heart';
      s.bannerT = 1;
      s.events.push('powerup');
    } else if (o.kind === 'ramp') {
      if (s.air <= 0 && s.down <= 0) {
        o.used = true;
        s.air = AIR_TIME;
        s.jumps++;
        s.score += 100;
        s.speed = Math.max(s.speed, MAX_SPEED * 0.85);
        s.banner = 'Big air! +100';
        s.bannerT = 0.9;
        s.events.push('whoosh');
      }
    } else if (!flying && s.down <= 0) {
      if (o.kind === 'mogul') {
        o.used = true;
        s.speed *= 0.55;
        s.events.push('tick');
      } else crash(s, o);
    }
  }
  s.things = s.things.filter((o) => o.y > -40);

  // The snow beast wakes up further down the mountain and gives chase.
  const t = TUNING[s.difficulty];
  if (!s.beastAwake && metres(s) >= t.monsterAt) {
    s.beastAwake = true;
    s.beast = 520;
    s.banner = 'The snow beast is awake! Ski fast!';
    s.bannerT = 2.2;
    s.events.push('failure');
  }
  if (s.beastAwake) {
    const chase = MAX_SPEED * t.monsterSpeed * (1 + Math.min(0.3, (metres(s) - t.monsterAt) / 9000));
    s.beast = Math.min(900, s.beast - (chase - vy) * dt);
    if (s.beast <= 0) {
      s.beast = 0;
      s.caught = true;
      s.over = true;
      s.events.push('gameOver');
    }
  }
  s.score = Math.max(s.score, 0);
}

/** Final score: distance in metres plus gate and jump points. */
export const totalScore = (s: State) => metres(s) + s.score;
