import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { BaseState, Input } from '../_shared/arcade/kit';

/**
 * Hungry Hole: steer a hole in the ground around a small town. Anything small
 * enough to fit falls in, and every bite makes the hole wider, so bigger and
 * bigger things start to fit. Computer holes are doing the same; a hole that
 * is clearly bigger can swallow a smaller one. Whoever is biggest when the
 * clock runs out wins.
 *
 * Sizes are radii in world units. A hole's area grows by each bite's points,
 * so its radius grows quickly at first and then more slowly.
 */
export const W = 420;
export const H = 640;
export const WORLD = 1600;
/** Roads run every BLOCK units in both directions. */
export const BLOCK = 320;
export const ROAD = 52;
export const START_R = 20;
/** Area (r²) added per point eaten. */
export const GROW = 22;
/** An object fits when its size is below this share of the hole's radius. */
export const FIT = 0.8;
/** A hole swallows another hole that is this much smaller. */
export const HOLE_MARGIN = 1.2;
const RESPAWN = 3;

export type KindId =
  | 'cone'
  | 'person'
  | 'hydrant'
  | 'bench'
  | 'bush'
  | 'car'
  | 'tree'
  | 'kiosk'
  | 'bus'
  | 'house'
  | 'tower';

export interface Kind {
  id: KindId;
  name: string;
  /** Radius-equivalent size. */
  size: number;
  points: number;
  /** Units per second for things that move by themselves. */
  speed?: number;
}

export const KINDS: Record<KindId, Kind> = {
  cone: { id: 'cone', name: 'Cone', size: 5, points: 1 },
  person: { id: 'person', name: 'Walker', size: 6, points: 2, speed: 22 },
  hydrant: { id: 'hydrant', name: 'Hydrant', size: 7, points: 2 },
  bench: { id: 'bench', name: 'Bench', size: 11, points: 4 },
  bush: { id: 'bush', name: 'Bush', size: 13, points: 5 },
  car: { id: 'car', name: 'Car', size: 18, points: 10, speed: 70 },
  tree: { id: 'tree', name: 'Tree', size: 22, points: 14 },
  kiosk: { id: 'kiosk', name: 'Kiosk', size: 28, points: 20 },
  bus: { id: 'bus', name: 'Bus', size: 36, points: 30, speed: 50 },
  house: { id: 'house', name: 'House', size: 52, points: 60 },
  tower: { id: 'tower', name: 'Tower', size: 80, points: 120 },
};

/** Small things that keep reappearing so a small hole always has food. */
const RESPAWNING: KindId[] = ['cone', 'person', 'hydrant', 'bench', 'bush'];

export interface Thing {
  id: number;
  kind: KindId;
  x: number;
  y: number;
  /** Heading in radians (movers) or a fixed rotation (others). */
  dir: number;
  /** Seconds until a walker picks a new direction. */
  turn: number;
  /** Variety for drawing (colour, shape). */
  look: number;
}

export interface Falling {
  kind: KindId;
  x: number;
  y: number;
  hole: number;
  t: number;
  look: number;
  dir: number;
}

export interface Hole {
  id: number;
  name: string;
  color: string;
  you: boolean;
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alive: boolean;
  /** Seconds until a swallowed hole comes back. */
  respawn: number;
  points: number;
  eaten: number;
  swallowed: number;
  timesSwallowed: number;
  biggest: KindId | null;
  /** Bot steering. */
  think: number;
  tx: number;
  ty: number;
}

interface Config {
  bots: number;
  botSpeed: number;
  /** Chance a bot goes after a smaller hole it can see. */
  hunt: number;
  /** Bots go after you too. */
  huntYou: boolean;
  time: number;
}

export const CONFIG: Record<DifficultySetting, Config> = {
  easy: { bots: 2, botSpeed: 0.75, hunt: 0, huntYou: false, time: 120 },
  normal: { bots: 3, botSpeed: 0.9, hunt: 0.35, huntYou: true, time: 120 },
  hard: { bots: 4, botSpeed: 1, hunt: 0.75, huntYou: true, time: 120 },
};

const BOTS = [
  { name: 'Gulp', color: '#ef4444' },
  { name: 'Munch', color: '#f59e0b' },
  { name: 'Chomp', color: '#a855f7' },
  { name: 'Nibble', color: '#10b981' },
];

export interface FloatText {
  x: number;
  y: number;
  text: string;
  t: number;
}

export interface State extends BaseState {
  difficulty: DifficultySetting;
  cfg: Config;
  holes: Hole[];
  things: Thing[];
  falling: Falling[];
  floats: FloatText[];
  nextId: number;
  spawnTimer: number;
  smallTarget: number;
  /** Seconds left in the round. */
  left: number;
  rank: number;
  won: boolean;
  /** Short message shown on the map (e.g. "Swallowed by Gulp!"). */
  notice: string;
  noticeT: number;
  /** Camera centre and zoom, eased towards your hole. */
  camX: number;
  camY: number;
  camZ: number;
}

export const canEat = (r: number, size: number) => size < r * FIT;
export const radiusFromArea = (area: number) => Math.sqrt(area);
export const holeSpeed = (r: number) => Math.min(250, 140 + r * 0.6);

/** Centre lines of the roads (both axes). */
export const ROADS: number[] = Array.from({ length: WORLD / BLOCK + 1 }, (_, i) => i * BLOCK);

export function onRoad(x: number, y: number): boolean {
  return ROADS.some((c) => Math.abs(x - c) < ROAD / 2 + 4 || Math.abs(y - c) < ROAD / 2 + 4);
}

function place(s: State, kind: KindId, x: number, y: number, random: () => number) {
  s.things.push({
    id: s.nextId++,
    kind,
    x,
    y,
    dir: kind === 'car' || kind === 'bus' ? 0 : random() * Math.PI * 2,
    turn: random() * 3,
    look: Math.floor(random() * 4),
  });
}

/** A random spot inside a block (off the roads), at least `margin` from road edges. */
function blockSpot(random: () => number, margin: number): [number, number] {
  const bx = Math.floor(random() * (WORLD / BLOCK));
  const by = Math.floor(random() * (WORLD / BLOCK));
  const inner = BLOCK - ROAD - margin * 2;
  const x = bx * BLOCK + ROAD / 2 + margin + random() * Math.max(0, inner);
  const y = by * BLOCK + ROAD / 2 + margin + random() * Math.max(0, inner);
  return [x, y];
}

/** A point on a road centre line, facing along it. */
function roadSpot(random: () => number): { x: number; y: number; dir: number } {
  const line = ROADS[1 + Math.floor(random() * (ROADS.length - 2))];
  const along = 40 + random() * (WORLD - 80);
  return random() < 0.5
    ? { x: along, y: line + (random() < 0.5 ? -12 : 12), dir: random() < 0.5 ? 0 : Math.PI }
    : { x: line + (random() < 0.5 ? -12 : 12), y: along, dir: random() < 0.5 ? Math.PI / 2 : -Math.PI / 2 };
}

function buildTown(s: State, random: () => number) {
  const n = WORLD / BLOCK;
  for (let bx = 0; bx < n; bx++)
    for (let by = 0; by < n; by++) {
      const x0 = bx * BLOCK + ROAD / 2;
      const y0 = by * BLOCK + ROAD / 2;
      const inner = BLOCK - ROAD;
      const cx = x0 + inner / 2;
      const cy = y0 + inner / 2;
      // One big building per block: towers in a chequered ring of central blocks, houses elsewhere.
      const mid = (n - 1) / 2;
      const central = Math.abs(bx - mid) <= 1 && Math.abs(by - mid) <= 1 && (bx + by) % 2 === 0;
      if (central) place(s, 'tower', cx, cy, random);
      else {
        place(s, 'house', x0 + 70, y0 + 70, random);
        if (random() < 0.6) place(s, 'house', x0 + inner - 70, y0 + inner - 70, random);
      }
      // A kiosk or two and trees around the edges of the block.
      if (random() < 0.7) place(s, 'kiosk', x0 + inner - 40, y0 + 40, random);
      for (let k = 0; k < 4; k++) {
        const corner = k % 4;
        const tx = corner % 2 === 0 ? x0 + 28 + random() * 30 : x0 + inner - 28 - random() * 30;
        const ty = corner < 2 ? y0 + inner - 28 - random() * 30 : y0 + 28 + random() * 30;
        place(s, 'tree', tx, ty, random);
      }
      for (let k = 0; k < 5; k++) place(s, 'bush', ...blockSpot(random, 18), random);
      for (let k = 0; k < 3; k++) place(s, 'bench', ...blockSpot(random, 14), random);
    }
  // Street furniture along the roads.
  for (let k = 0; k < 70; k++) {
    const spot = roadSpot(random);
    const side = ROAD / 2 + 6;
    const off = random() < 0.5 ? -side : side;
    const horizontal = Math.abs(Math.cos(spot.dir)) > 0.5;
    const x = horizontal ? spot.x : clamp(spot.x + off, 4, WORLD - 4);
    const y = horizontal ? clamp(spot.y + off, 4, WORLD - 4) : spot.y;
    place(s, k % 3 === 0 ? 'hydrant' : 'cone', x, y, random);
  }
  for (let k = 0; k < 45; k++) place(s, 'person', ...blockSpot(random, 6), random);
  for (let k = 0; k < 22; k++) {
    const spot = roadSpot(random);
    place(s, 'car', spot.x, spot.y, random);
    s.things[s.things.length - 1].dir = spot.dir;
  }
  for (let k = 0; k < 6; k++) {
    const spot = roadSpot(random);
    place(s, 'bus', spot.x, spot.y, random);
    s.things[s.things.length - 1].dir = spot.dir;
  }
}

function newHole(id: number, name: string, color: string, you: boolean, x: number, y: number): Hole {
  return {
    id,
    name,
    color,
    you,
    x,
    y,
    r: START_R,
    vx: 0,
    vy: 0,
    alive: true,
    respawn: 0,
    points: 0,
    eaten: 0,
    swallowed: 0,
    timesSwallowed: 0,
    biggest: null,
    think: 0,
    tx: x,
    ty: y,
  };
}

/** Start spots on road crossings, spread around the town. */
const STARTS: [number, number][] = [
  [640, 640],
  [320, 320],
  [1280, 1280],
  [1280, 320],
  [320, 1280],
];

export function create(difficulty: DifficultySetting, random: () => number): State {
  const cfg = CONFIG[difficulty];
  const s: State = {
    ...baseState(),
    difficulty,
    cfg,
    holes: [],
    things: [],
    falling: [],
    floats: [],
    nextId: 1,
    spawnTimer: 0,
    smallTarget: 0,
    left: cfg.time,
    rank: 1,
    won: false,
    notice: '',
    noticeT: 0,
    camX: STARTS[0][0],
    camY: STARTS[0][1],
    camZ: zoomFor(START_R),
  };
  buildTown(s, random);
  s.smallTarget = s.things.filter((t) => RESPAWNING.includes(t.kind)).length;
  s.holes.push(newHole(0, 'You', '#3b82f6', true, STARTS[0][0], STARTS[0][1]));
  for (let i = 0; i < cfg.bots; i++)
    s.holes.push(newHole(i + 1, BOTS[i].name, BOTS[i].color, false, STARTS[i + 1][0], STARTS[i + 1][1]));
  // Clear anything sitting right on a start spot so nobody falls in on frame one.
  s.things = s.things.filter((t) => !s.holes.some((h) => Math.hypot(t.x - h.x, t.y - h.y) < 30 && !canEat(h.r, KINDS[t.kind].size)));
  return s;
}

export const you = (s: State) => s.holes[0];

/** Holes sorted biggest first (swallowed holes count with their size of zero). */
export function standings(s: State): Hole[] {
  return [...s.holes].sort((a, b) => (b.alive ? b.r : 0) - (a.alive ? a.r : 0) || b.points - a.points);
}

function grow(h: Hole, points: number) {
  h.r = radiusFromArea(h.r * h.r + points * GROW);
}

function eatThings(s: State, h: Hole) {
  for (let i = s.things.length - 1; i >= 0; i--) {
    const t = s.things[i];
    const k = KINDS[t.kind];
    if (!canEat(h.r, k.size)) continue;
    const d = Math.hypot(t.x - h.x, t.y - h.y);
    // Most of the object has to be over the hole before it tips in.
    if (d > h.r - k.size * 0.4) continue;
    s.things.splice(i, 1);
    s.falling.push({ kind: t.kind, x: t.x, y: t.y, hole: h.id, t: 0, look: t.look, dir: t.dir });
    grow(h, k.points);
    h.points += k.points;
    h.eaten++;
    if (!h.biggest || KINDS[h.biggest].size < k.size) h.biggest = t.kind;
    if (h.you) {
      s.score += k.points;
      s.events.push(k.size >= 28 ? 'powerup' : k.size >= 13 ? 'pop' : 'blip');
      if (k.points >= 10) s.floats.push({ x: t.x, y: t.y, text: `+${k.points}`, t: 1 });
    }
  }
}

function swallowHoles(s: State) {
  for (const a of s.holes) {
    if (!a.alive) continue;
    for (const b of s.holes) {
      if (a === b || !b.alive) continue;
      if (a.r < b.r * HOLE_MARGIN) continue;
      if (Math.hypot(a.x - b.x, a.y - b.y) > a.r - b.r * 0.5) continue;
      b.alive = false;
      b.respawn = RESPAWN;
      b.timesSwallowed++;
      a.swallowed++;
      const gain = Math.round(b.r * b.r / GROW / 2);
      grow(a, gain);
      a.points += gain;
      if (a.you) {
        s.score += gain + 50;
        s.events.push('explosion');
        s.notice = `You swallowed ${b.name}!`;
        s.noticeT = 2;
      }
      if (b.you) {
        s.events.push('failure');
        s.notice = `Swallowed by ${a.name}! Back in ${RESPAWN}…`;
        s.noticeT = RESPAWN;
      }
    }
  }
}

function respawnHole(s: State, h: Hole, random: () => number) {
  // Pick the start spot farthest from every bigger hole.
  let best = STARTS[0];
  let bestD = -1;
  for (const p of STARTS) {
    const d = Math.min(...s.holes.filter((o) => o !== h && o.alive).map((o) => Math.hypot(o.x - p[0], o.y - p[1])), 9999);
    if (d > bestD) {
      bestD = d;
      best = p;
    }
  }
  h.x = best[0] + (random() - 0.5) * 40;
  h.y = best[1] + (random() - 0.5) * 40;
  h.r = START_R;
  h.vx = h.vy = 0;
  h.alive = true;
}

function moveThings(s: State, dt: number, random: () => number) {
  for (const t of s.things) {
    const k = KINDS[t.kind];
    if (!k.speed) continue;
    if (t.kind === 'person') {
      t.turn -= dt;
      if (t.turn <= 0) {
        t.dir = random() * Math.PI * 2;
        t.turn = 1.5 + random() * 3;
      }
      // Walkers keep away from a hole they could fall into.
      for (const h of s.holes) {
        if (!h.alive || !canEat(h.r, k.size)) continue;
        const d = Math.hypot(t.x - h.x, t.y - h.y);
        if (d < h.r + 60) t.dir = Math.atan2(t.y - h.y, t.x - h.x);
      }
      t.x = clamp(t.x + Math.cos(t.dir) * k.speed * dt, 4, WORLD - 4);
      t.y = clamp(t.y + Math.sin(t.dir) * k.speed * dt, 4, WORLD - 4);
      if (t.x <= 4 || t.x >= WORLD - 4 || t.y <= 4 || t.y >= WORLD - 4) t.dir += Math.PI;
      continue;
    }
    // Cars and buses drive along roads and may turn at crossings.
    const prevX = t.x;
    const prevY = t.y;
    t.x += Math.cos(t.dir) * k.speed * dt;
    t.y += Math.sin(t.dir) * k.speed * dt;
    const horizontal = Math.abs(Math.cos(t.dir)) > 0.5;
    const along = horizontal ? t.x : t.y;
    const prev = horizontal ? prevX : prevY;
    for (const c of ROADS) {
      if ((prev - c) * (along - c) > 0 || prev === along) continue;
      if (c <= 0 || c >= WORLD) {
        t.dir += Math.PI;
        break;
      }
      if (random() < 0.3) {
        // Turn onto the crossing road, staying in a lane.
        const lane = random() < 0.5 ? -12 : 12;
        if (horizontal) {
          t.x = c + lane;
          t.dir = lane < 0 ? -Math.PI / 2 : Math.PI / 2;
        } else {
          t.y = c + lane;
          t.dir = lane < 0 ? Math.PI : 0;
        }
      }
      break;
    }
    if (t.x < 10 || t.x > WORLD - 10 || t.y < 10 || t.y > WORLD - 10) {
      t.dir += Math.PI;
      t.x = clamp(t.x, 10, WORLD - 10);
      t.y = clamp(t.y, 10, WORLD - 10);
    }
  }
}

function respawnSmall(s: State, dt: number, random: () => number) {
  s.spawnTimer -= dt;
  if (s.spawnTimer > 0) return;
  s.spawnTimer = 0.8;
  const small = s.things.filter((t) => RESPAWNING.includes(t.kind)).length;
  if (small >= s.smallTarget) return;
  for (let tries = 0; tries < 6; tries++) {
    const kind = RESPAWNING[Math.floor(random() * RESPAWNING.length)];
    const [x, y] = blockSpot(random, 10);
    if (s.holes.some((h) => h.alive && Math.hypot(h.x - x, h.y - y) < h.r + 80)) continue;
    place(s, kind, x, y, random);
    return;
  }
}

/** Where a bot wants to go next. */
export function botThink(s: State, h: Hole, random: () => number) {
  const cfg = s.cfg;
  // Run from anything that could swallow us.
  let fx = 0;
  let fy = 0;
  for (const o of s.holes) {
    if (o === h || !o.alive || o.r < h.r * HOLE_MARGIN) continue;
    const d = Math.hypot(h.x - o.x, h.y - o.y);
    if (d < o.r + 170) {
      fx += (h.x - o.x) / (d + 1);
      fy += (h.y - o.y) / (d + 1);
    }
  }
  if (fx || fy) {
    h.tx = clamp(h.x + fx * 300, 0, WORLD);
    h.ty = clamp(h.y + fy * 300, 0, WORLD);
    return;
  }
  let best = -1;
  let bx = h.x;
  let by = h.y;
  for (const t of s.things) {
    const k = KINDS[t.kind];
    if (!canEat(h.r, k.size)) continue;
    const d = Math.hypot(t.x - h.x, t.y - h.y);
    if (d > 700) continue;
    const v = k.points / (d + 60);
    if (v > best) {
      best = v;
      bx = t.x;
      by = t.y;
    }
  }
  if (cfg.hunt > 0 && random() < cfg.hunt) {
    for (const o of s.holes) {
      if (o === h || !o.alive || h.r < o.r * HOLE_MARGIN) continue;
      if (o.you && !cfg.huntYou) continue;
      const d = Math.hypot(o.x - h.x, o.y - h.y);
      if (d > 320) continue;
      const v = (o.r * o.r) / GROW / 2 / (d + 60);
      if (v > best) {
        best = v;
        bx = o.x;
        by = o.y;
      }
    }
  }
  if (best < 0) {
    // Nothing in reach: wander towards the middle of town.
    bx = WORLD / 2 + (random() - 0.5) * 900;
    by = WORLD / 2 + (random() - 0.5) * 900;
  }
  h.tx = bx;
  h.ty = by;
}

function steer(h: Hole, dx: number, dy: number, speed: number, dt: number) {
  const len = Math.hypot(dx, dy);
  const tvx = len > 0.001 ? (dx / len) * speed * Math.min(1, len) : 0;
  const tvy = len > 0.001 ? (dy / len) * speed * Math.min(1, len) : 0;
  const k = Math.min(1, dt * 8);
  h.vx += (tvx - h.vx) * k;
  h.vy += (tvy - h.vy) * k;
  h.x = clamp(h.x + h.vx * dt, 0, WORLD);
  h.y = clamp(h.y + h.vy * dt, 0, WORLD);
}

/** Direction the player asks for, as a vector of length 0..1. */
export function playerAim(input: Input, originX = W / 2, originY = H / 2): [number, number] {
  let dx = 0;
  let dy = 0;
  if (input.held.has('left')) dx -= 1;
  if (input.held.has('right')) dx += 1;
  if (input.held.has('up')) dy -= 1;
  if (input.held.has('down')) dy += 1;
  if (dx || dy) {
    const l = Math.hypot(dx, dy);
    return [dx / l, dy / l];
  }
  const p = input.pointer;
  const hovering = p.active && p.type !== 'touch' && p.type !== 'pen';
  if (p.down || hovering) {
    const ox = p.x - originX;
    const oy = p.y - originY;
    const l = Math.hypot(ox, oy);
    if (l < 6) return [0, 0];
    const m = Math.min(1, l / 70);
    return [(ox / l) * m, (oy / l) * m];
  }
  return [0, 0];
}

export function update(s: State, dt: number, input: Input, random: () => number) {
  if (s.over) return;
  s.left = Math.max(0, s.left - dt);
  const me = you(s);
  if (me.alive) {
    const [ax, ay] = playerAim(input, W / 2 + (me.x - s.camX) * s.camZ, H / 2 + (me.y - s.camY) * s.camZ);
    steer(me, ax, ay, holeSpeed(me.r), dt);
  }
  for (const h of s.holes) {
    if (h.you) continue;
    if (!h.alive) continue;
    h.think -= dt;
    if (h.think <= 0) {
      h.think = 0.3 + random() * 0.2;
      botThink(s, h, random);
    }
    steer(h, (h.tx - h.x) / 40, (h.ty - h.y) / 40, holeSpeed(h.r) * s.cfg.botSpeed, dt);
  }
  moveThings(s, dt, random);
  for (const h of s.holes) if (h.alive) eatThings(s, h);
  swallowHoles(s);
  for (const h of s.holes) {
    if (h.alive) continue;
    h.respawn -= dt;
    if (h.respawn <= 0) respawnHole(s, h, random);
  }
  respawnSmall(s, dt, random);
  for (let i = s.falling.length - 1; i >= 0; i--) {
    s.falling[i].t += dt / 0.4;
    if (s.falling[i].t >= 1) s.falling.splice(i, 1);
  }
  for (let i = s.floats.length - 1; i >= 0; i--) {
    s.floats[i].t -= dt;
    if (s.floats[i].t <= 0) s.floats.splice(i, 1);
  }
  if (s.noticeT > 0) s.noticeT = Math.max(0, s.noticeT - dt);
  const ease = Math.min(1, dt * 6);
  s.camX += (me.x - s.camX) * ease;
  s.camY += (me.y - s.camY) * ease;
  s.camZ += (zoomFor(me.r) - s.camZ) * Math.min(1, dt * 1.5);
  s.rank = standings(s).indexOf(me) + 1;
  if (s.left <= 0) finish(s);
}

export const PLACE_BONUS = [300, 150, 50];

export function finish(s: State) {
  const me = you(s);
  s.rank = standings(s).indexOf(me) + 1;
  s.won = s.rank === 1;
  s.score += PLACE_BONUS[s.rank - 1] ?? 0;
  s.over = true;
  s.events.push(s.won ? 'levelComplete' : 'gameOver');
}

/** Camera zoom: zoom out as the hole grows so the screen always has room. */
export function zoomFor(r: number) {
  return clamp(1.35 * Math.pow(START_R / r, 0.55), 0.38, 1.35);
}

