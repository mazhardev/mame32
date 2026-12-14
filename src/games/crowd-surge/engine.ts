import type { DifficultySetting } from '@/types';
import { createRng } from '@/utils/random';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { BaseState, Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';

/**
 * Crowd Surge: steer a running crowd through number gates to grow it, past
 * saws that cut it down, through rival crowds that fight it, and into the
 * fort at the end. Every level is built from its number, so it is always
 * the same level.
 */

export const W = 420;
export const H = 640;
export const TRACK = 300;
export const TRACK_X = (W - TRACK) / 2;
export const CROWD_Y = 500;
export const SPEED = 230;
export const STEER = 300;
export const LEVEL_COUNT = 15;
export const START_COUNT = 5;
export const MAX_COUNT = 9999;

export type Op = '+' | '-' | 'x' | '÷';

export interface Gate {
  kind: 'gate';
  z: number;
  left: [Op, number];
  right: [Op, number];
  used: boolean;
  picked: -1 | 0 | 1;
}

export interface Rival {
  kind: 'rival';
  z: number;
  count: number;
  start: number;
}

export interface Saw {
  kind: 'saw';
  z: number;
  /** Centre x across the track (pixels from the track's left edge) and swing. */
  x: number;
  swing: number;
  speed: number;
  phase: number;
  w: number;
  hit: boolean;
}

export type Thing = Gate | Rival | Saw;

export interface Config {
  /** Share of the best possible crowd the fort's defenders make up. */
  fort: number;
  /** Share of the crowd a rival group makes up. */
  rival: number;
  sawSpeed: number;
}

export const CONFIG: Record<DifficultySetting, Config> = {
  easy: { fort: 0.42, rival: 0.28, sawSpeed: 0.8 },
  normal: { fort: 0.58, rival: 0.36, sawSpeed: 1 },
  hard: { fort: 0.72, rival: 0.44, sawSpeed: 1.25 },
};

export interface Level {
  things: Thing[];
  fortZ: number;
  fort: number;
  /** The biggest crowd a perfect run reaches before the fort. */
  best: number;
}

export function applyOp(n: number, [op, v]: [Op, number]): number {
  if (op === '+') return n + v;
  if (op === '-') return n - v;
  if (op === 'x') return n * v;
  return Math.floor(n / v);
}

const opValue = (n: number, o: [Op, number]) => applyOp(n, o);

/** Builds level `index` (0-based) for a difficulty. */
export function buildLevel(index: number, difficulty: DifficultySetting): Level {
  const cfg = CONFIG[difficulty];
  const rnd = createRng(`crowd-surge-${index}`).next;
  const things: Thing[] = [];
  let z = 500;
  let best = START_COUNT;
  const sections = 7 + Math.min(6, Math.floor(index / 2));
  for (let i = 0; i < sections; i++) {
    const roll = rnd();
    if (i === 0 || roll < 0.55 || best < 14) {
      // A gate pair: one side is always the better choice.
      const good: [Op, number] = rnd() < 0.35 && best < 400 ? ['x', 2 + Math.floor(rnd() * 2)] : ['+', 5 + Math.floor(rnd() * (6 + index * 2))];
      const badRoll = rnd();
      const bad: [Op, number] =
        badRoll < 0.35
          ? ['-', 3 + Math.floor(rnd() * 8)]
          : badRoll < 0.55 && best > 8
            ? ['÷', 2]
            : ['+', 1 + Math.floor(rnd() * 4)];
      const goodLeft = rnd() < 0.5;
      const gate: Gate = { kind: 'gate', z, left: goodLeft ? good : bad, right: goodLeft ? bad : good, used: false, picked: -1 };
      things.push(gate);
      best = Math.min(MAX_COUNT, Math.max(opValue(best, gate.left), opValue(best, gate.right)));
    } else if (roll < 0.8) {
      const count = Math.max(2, Math.round(best * cfg.rival * (0.7 + rnd() * 0.5)));
      things.push({ kind: 'rival', z, count, start: count });
      best -= count;
    } else {
      const w = 54 + rnd() * 30;
      things.push({
        kind: 'saw',
        z,
        x: TRACK / 2,
        swing: (TRACK - w) / 2,
        speed: (1.2 + rnd() * 1.2 + index * 0.05) * cfg.sawSpeed,
        phase: rnd() * Math.PI * 2,
        w,
        hit: false,
      });
    }
    z += 360 + rnd() * 160;
  }
  const fortZ = z + 200;
  const fort = Math.max(3, Math.round(best * cfg.fort));
  return { things, fortZ, fort, best };
}

export interface State extends BaseState {
  difficulty: DifficultySetting;
  cfg: Config;
  levelIndex: number;
  reached: number;
  level: Level;
  dist: number;
  /** Crowd centre, pixels from the track's left edge. */
  x: number;
  count: number;
  /** 'run', 'fight' (against a rival or the fort), 'clear', 'lost'. */
  phase: 'run' | 'fight' | 'clear' | 'lost';
  phaseT: number;
  foe: Rival | null;
  fortLeft: number;
  atFort: boolean;
  sparks: Spark[];
  floats: { text: string; x: number; y: number; t: number; good: boolean }[];
  cleared: number;
  peak: number;
  won: boolean;
  biggestWin: number;
  flawless: number;
  hitThisLevel: boolean;
  cause: string;
}

export function crowdRadius(n: number) {
  return Math.min(TRACK / 2 - 4, 8 + Math.sqrt(Math.max(1, n)) * 4.2);
}

function loadLevel(s: State) {
  s.level = buildLevel(s.levelIndex, s.difficulty);
  s.dist = 0;
  s.x = TRACK / 2;
  s.count = START_COUNT;
  s.phase = 'run';
  s.phaseT = 0;
  s.foe = null;
  s.fortLeft = s.level.fort;
  s.atFort = false;
  s.hitThisLevel = false;
  s.floats = [];
}

export function create(difficulty: DifficultySetting, _random: () => number, start = 0): State {
  const s = {
    ...baseState(),
    difficulty,
    cfg: CONFIG[difficulty],
    levelIndex: clamp(start, 0, LEVEL_COUNT - 1),
    reached: Math.max(0, start),
    sparks: [],
    cleared: 0,
    peak: START_COUNT,
    won: false,
    biggestWin: 0,
    flawless: 0,
    cause: '',
  } as unknown as State;
  loadLevel(s);
  return s;
}

/** Screen y of something at distance z. */
export const screenY = (s: State, z: number) => CROWD_Y - (z - s.dist);

export function sawX(s: State, saw: Saw) {
  return saw.x + Math.sin(s.time * saw.speed + saw.phase) * saw.swing;
}

const fmt = ([op, v]: [Op, number]) => `${op === 'x' ? '×' : op}${v}`;
export const opLabel = fmt;

function float(s: State, text: string, good: boolean) {
  s.floats.push({ text, x: TRACK_X + s.x, y: CROWD_Y - 50, t: 1, good });
}

export function steerTarget(_s: State, input: Input): number | null {
  if (input.pointer.down) return clamp(input.pointer.x - TRACK_X, 0, TRACK);
  return null;
}

export function update(s: State, dt: number, input: Input) {
  if (s.over) return;
  updateSparks(s.sparks, dt, 300);
  for (const f of s.floats) {
    f.t -= dt;
    f.y -= 40 * dt;
  }
  s.floats = s.floats.filter((f) => f.t > 0);

  if (s.phase === 'clear' || s.phase === 'lost') {
    s.phaseT -= dt;
    if (s.phaseT > 0) return;
    if (s.phase === 'lost') {
      s.over = true;
      s.events.push('gameOver');
      return;
    }
    if (s.levelIndex >= LEVEL_COUNT - 1) {
      s.won = true;
      s.over = true;
      return;
    }
    s.levelIndex++;
    s.reached = Math.max(s.reached, s.levelIndex);
    loadLevel(s);
    return;
  }

  // Steering works while running and fighting.
  const r = crowdRadius(s.count);
  const target = steerTarget(s, input);
  const dir = (input.held.has('right') ? 1 : 0) - (input.held.has('left') ? 1 : 0);
  if (target !== null) s.x += clamp(target - s.x, -STEER * 1.6 * dt, STEER * 1.6 * dt);
  else s.x += dir * STEER * dt;
  s.x = clamp(s.x, r, TRACK - r);

  if (s.phase === 'fight') {
    const foeCount = s.atFort ? s.fortLeft : s.foe!.count;
    const rate = Math.max(8, (s.count + foeCount) * 0.9) * dt;
    const take = Math.min(rate, foeCount, s.count);
    s.count -= take;
    if (s.atFort) s.fortLeft -= take;
    else s.foe!.count -= take;
    if (Math.random() < 0.5) s.events.push('hit');
    const foeLeft = s.atFort ? s.fortLeft : s.foe!.count;
    if (s.count <= 0.0001) {
      s.count = 0;
      s.phase = 'lost';
      s.phaseT = 1.2;
      s.cause = s.atFort ? 'The fort held out!' : 'Your crowd was beaten!';
      s.events.push('failure');
    } else if (foeLeft <= 0.0001) {
      s.count = Math.max(1, Math.round(s.count));
      if (s.atFort) {
        s.phase = 'clear';
        s.phaseT = 1.5;
        s.cleared++;
        s.biggestWin = Math.max(s.biggestWin, s.count);
        if (!s.hitThisLevel) s.flawless++;
        s.score += 500 + s.count * 10;
        s.events.push('levelComplete');
        burst(s.sparks, W / 2, 120, '#facc15', 40, 240);
      } else {
        s.foe!.count = 0;
        s.foe = null;
        s.phase = 'run';
        s.events.push('success');
      }
    }
    return;
  }

  const before = s.dist;
  s.dist += SPEED * dt;
  for (const t of s.level.things) {
    if (t.z > s.dist || t.z <= before) {
      if (t.kind === 'saw' && !t.hit && Math.abs(t.z - s.dist) < 14) checkSaw(s, t);
      continue;
    }
    if (t.kind === 'gate' && !t.used) {
      t.used = true;
      const side = s.x < TRACK / 2 ? 0 : 1;
      t.picked = side as 0 | 1;
      const op = side === 0 ? t.left : t.right;
      const next = clamp(applyOp(s.count, op), 0, MAX_COUNT);
      const good = next >= s.count;
      float(s, fmt(op), good);
      s.count = next;
      s.events.push(good ? 'powerup' : 'failure');
      if (!good) s.hitThisLevel = true;
      if (s.count <= 0) {
        s.phase = 'lost';
        s.phaseT = 1.2;
        s.cause = 'Your crowd ran out!';
        return;
      }
    } else if (t.kind === 'rival' && t.count > 0) {
      s.dist = t.z;
      s.foe = t;
      s.phase = 'fight';
      s.events.push('whoosh');
      return;
    } else if (t.kind === 'saw' && !t.hit) checkSaw(s, t);
  }
  s.peak = Math.max(s.peak, Math.round(s.count));
  if (s.dist >= s.level.fortZ) {
    s.dist = s.level.fortZ;
    s.atFort = true;
    s.phase = 'fight';
    s.events.push('whoosh');
  }
}

function checkSaw(s: State, t: Saw) {
  const r = crowdRadius(s.count);
  const overlap = r + t.w / 2 - Math.abs(TRACK_X + s.x - (TRACK_X + sawX(s, t)));
  if (overlap <= 0) return;
  t.hit = true;
  // The more of the crowd the saw cuts through, the more you lose.
  const share = clamp(overlap / (2 * r), 0.15, 0.6);
  const lost = Math.max(1, Math.round(s.count * share));
  s.count -= lost;
  s.hitThisLevel = true;
  float(s, `-${lost}`, false);
  s.events.push('hit');
  burst(s.sparks, TRACK_X + s.x, CROWD_Y, '#f43f5e', 14, 160);
  if (s.count <= 0) {
    s.count = 0;
    s.phase = 'lost';
    s.phaseT = 1.2;
    s.cause = 'Sawn to pieces!';
  }
}
