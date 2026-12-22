import type { DifficultySetting } from '@/types';
import { baseState } from '../_shared/arcade/kit';
import type { BaseState, Input } from '../_shared/arcade/kit';

export const W = 400;
export const H = 600;
export const WORLD = 2000;
export const PELLETS = 700;
export const START_MASS = 12;
export const MIN_SPLIT = 30;
export const MAX_CELLS = 8;
export const MERGE_TIME = 9;
export const THORN_R = 34;
/** A cell must outweigh another by this much to swallow it. */
export const EAT_RATIO = 1.25;

export const radius = (mass: number) => 4 + Math.sqrt(mass) * 4.2;
export const speedFor = (mass: number) => 250 * Math.pow(mass, -0.2);

export interface Cell {
  id: number;
  owner: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  mass: number;
  /** Seconds before this cell may merge back with its siblings. */
  mergeT: number;
}

export interface Pellet {
  x: number;
  y: number;
  hue: number;
  mass: number;
}

export interface Thorn {
  x: number;
  y: number;
}

export interface Owner {
  name: string;
  color: string;
  /** Unit aim direction and throttle (0 to 1). */
  ax: number;
  ay: number;
  throttle: number;
  think: number;
  respawn: number;
  alive: boolean;
  peak: number;
}

export interface State extends BaseState {
  difficulty: DifficultySetting;
  random: () => number;
  cells: Cell[];
  pellets: Pellet[];
  thorns: Thorn[];
  owners: Owner[];
  nextId: number;
  duration: number;
  eaten: number;
  peak: number;
  won: boolean;
  /** Best rank you held during the round (1 = top). */
  bestRank: number;
  autoPlay?: boolean;
}

const NAMES = ['Pebble', 'Mochi', 'Zippy', 'Nova', 'Biscuit', 'Comet', 'Jelly', 'Rascal', 'Pixel', 'Bubbles', 'Orbit', 'Waffle', 'Sprout', 'Gizmo'];
const COLORS = ['#f472b6', '#facc15', '#34d399', '#60a5fa', '#fb923c', '#a78bfa', '#f87171', '#2dd4bf', '#a3e635', '#e879f9', '#fbbf24', '#38bdf8', '#4ade80', '#c084fc'];
const SETTINGS = {
  easy: { bots: 9, smart: 0.35, maxStart: 40, reaction: 0.6 },
  normal: { bots: 11, smart: 0.55, maxStart: 60, reaction: 0.35 },
  hard: { bots: 13, smart: 0.9, maxStart: 110, reaction: 0.2 },
} as const;

const rnd = (s: State, lo: number, hi: number) => lo + (hi - lo) * s.random();

export function totalMass(s: State, owner: number): number {
  let m = 0;
  for (const c of s.cells) if (c.owner === owner) m += c.mass;
  return m;
}

export function centre(s: State, owner: number): { x: number; y: number } {
  let x = 0;
  let y = 0;
  let m = 0;
  for (const c of s.cells) {
    if (c.owner !== owner) continue;
    x += c.x * c.mass;
    y += c.y * c.mass;
    m += c.mass;
  }
  return m ? { x: x / m, y: y / m } : { x: WORLD / 2, y: WORLD / 2 };
}

/** Owners sorted by total mass, biggest first. */
export function leaderboard(s: State): { owner: number; mass: number }[] {
  return s.owners
    .map((_, owner) => ({ owner, mass: totalMass(s, owner) }))
    .filter((e) => e.mass > 0)
    .sort((a, b) => b.mass - a.mass);
}

export function rankOf(s: State, owner = 0): number {
  const i = leaderboard(s).findIndex((e) => e.owner === owner);
  return i < 0 ? s.owners.length : i + 1;
}

function addPellet(s: State, x = rnd(s, 20, WORLD - 20), y = rnd(s, 20, WORLD - 20), mass = 1) {
  s.pellets.push({ x, y, hue: Math.floor(s.random() * 360), mass });
}

function spawnCell(s: State, owner: number, mass: number) {
  const me = s.cells.find((c) => c.owner === 0);
  let x = 0;
  let y = 0;
  for (let k = 0; k < 20; k++) {
    x = rnd(s, 100, WORLD - 100);
    y = rnd(s, 100, WORLD - 100);
    if (!me || Math.hypot(x - me.x, y - me.y) > 500) break;
  }
  s.cells.push({ id: s.nextId++, owner, x, y, vx: 0, vy: 0, mass, mergeT: 0 });
}

export function create(difficulty: DifficultySetting, random: () => number, duration = 180): State {
  const set = SETTINGS[difficulty];
  const s: State = {
    ...baseState(),
    difficulty,
    random,
    cells: [],
    pellets: [],
    thorns: [],
    owners: [],
    nextId: 1,
    duration,
    eaten: 0,
    peak: START_MASS,
    won: false,
    bestRank: 99,
  };
  s.owners.push({ name: 'You', color: '#38bdf8', ax: 1, ay: 0, throttle: 0, think: 0, respawn: 0, alive: true, peak: START_MASS });
  s.cells.push({ id: s.nextId++, owner: 0, x: WORLD / 2, y: WORLD / 2, vx: 0, vy: 0, mass: START_MASS, mergeT: 0 });
  for (let b = 0; b < set.bots; b++) {
    s.owners.push({ name: NAMES[b], color: COLORS[b], ax: 0, ay: 0, throttle: 1, think: 0, respawn: 0, alive: true, peak: 0 });
    spawnCell(s, b + 1, Math.round(rnd(s, 8, set.maxStart)));
  }
  for (let k = 0; k < PELLETS; k++) addPellet(s);
  for (let k = 0; k < 9; k++) s.thorns.push({ x: rnd(s, 150, WORLD - 150), y: rnd(s, 150, WORLD - 150) });
  return s;
}

/** Splits every cell of an owner that is big enough, shooting the halves along the aim. */
export function split(s: State, owner: number): boolean {
  const o = s.owners[owner];
  const mine = s.cells.filter((c) => c.owner === owner && c.mass >= MIN_SPLIT);
  let count = s.cells.filter((c) => c.owner === owner).length;
  let did = false;
  for (const c of mine) {
    if (count >= MAX_CELLS) break;
    const half = c.mass / 2;
    c.mass = half;
    c.mergeT = MERGE_TIME;
    const r = radius(half);
    s.cells.push({ id: s.nextId++, owner, x: c.x + o.ax * r, y: c.y + o.ay * r, vx: o.ax * 620, vy: o.ay * 620, mass: half, mergeT: MERGE_TIME });
    count++;
    did = true;
  }
  if (did && owner === 0) s.events.push('whoosh');
  return did;
}

/** Steering for a computer blob (also the player's autopilot): flee, hunt or graze. */
export function think(s: State, owner: number, smart: number) {
  const o = s.owners[owner];
  const me = centre(s, owner);
  const mass = totalMass(s, owner);
  const biggest = Math.max(...s.cells.filter((c) => c.owner === owner).map((c) => c.mass));
  let fx = 0;
  let fy = 0;
  let prey: Cell | null = null;
  let preyScore = 0;
  for (const c of s.cells) {
    if (c.owner === owner) continue;
    const d = Math.hypot(c.x - me.x, c.y - me.y) || 1;
    if (c.mass > biggest * EAT_RATIO && d < 260 + radius(c.mass) * 2) {
      const w = (c.mass / biggest) * (smart + 0.3) * 400;
      fx -= ((c.x - me.x) / d) * (w / d);
      fy -= ((c.y - me.y) / d) * (w / d);
    } else if (c.mass * EAT_RATIO < biggest && d < 420) {
      const score = (c.mass / d) * (0.4 + smart);
      if (score > preyScore) {
        preyScore = score;
        prey = c;
      }
    }
  }
  if (biggest > 110) {
    for (const t of s.thorns) {
      const d = Math.hypot(t.x - me.x, t.y - me.y) || 1;
      if (d < 160 + radius(biggest)) {
        fx -= ((t.x - me.x) / d) * (90 / d);
        fy -= ((t.y - me.y) / d) * (90 / d);
      }
    }
  }
  let tx: number;
  let ty: number;
  if (Math.hypot(fx, fy) > 0.25) {
    tx = me.x + fx * 1000;
    ty = me.y + fy * 1000;
  } else if (prey && s.random() < 0.5 + smart / 2) {
    tx = prey.x;
    ty = prey.y;
    const d = Math.hypot(prey.x - me.x, prey.y - me.y);
    const canSplit = owner !== 0 || s.autoPlay;
    if (canSplit && smart > 0.6 && biggest > prey.mass * 2.7 && d < 200 + radius(biggest) && s.random() < 0.3) {
      o.ax = (prey.x - me.x) / (d || 1);
      o.ay = (prey.y - me.y) / (d || 1);
      split(s, owner);
    }
  } else {
    let best = Infinity;
    tx = me.x + o.ax * 200;
    ty = me.y + o.ay * 200;
    for (const p of s.pellets) {
      const d = (p.x - me.x) ** 2 + (p.y - me.y) ** 2;
      if (d < best) {
        best = d;
        tx = p.x;
        ty = p.y;
      }
    }
  }
  // Keep away from the walls.
  const m = 60 + radius(mass) / 2;
  if (me.x < m) tx = Math.max(tx, me.x + 200);
  if (me.x > WORLD - m) tx = Math.min(tx, me.x - 200);
  if (me.y < m) ty = Math.max(ty, me.y + 200);
  if (me.y > WORLD - m) ty = Math.min(ty, me.y - 200);
  const d = Math.hypot(tx - me.x, ty - me.y) || 1;
  o.ax = (tx - me.x) / d;
  o.ay = (ty - me.y) / d;
  o.throttle = 1;
}

function steerPlayer(s: State, input: Input, viewScale: number) {
  const o = s.owners[0];
  let kx = 0;
  let ky = 0;
  if (input.held.has('left')) kx--;
  if (input.held.has('right')) kx++;
  if (input.held.has('up')) ky--;
  if (input.held.has('down')) ky++;
  if (kx || ky) {
    const d = Math.hypot(kx, ky);
    o.ax = kx / d;
    o.ay = ky / d;
    o.throttle = 1;
    return;
  }
  const p = input.pointer;
  const touchLifted = p.type === 'touch' && !p.down;
  if (!p.active || touchLifted) return;
  const dx = (p.x - W / 2) / viewScale;
  const dy = (p.y - H / 2) / viewScale;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    o.throttle = 0;
    return;
  }
  o.ax = dx / d;
  o.ay = dy / d;
  o.throttle = Math.min(1, d / 90);
}

/** Zoom out as you grow so you can still see around you. */
export function viewScale(s: State): number {
  const m = totalMass(s, 0) || START_MASS;
  return Math.max(0.38, Math.min(1.1, 1.25 - Math.sqrt(m) / 28));
}

function eatPellets(s: State, c: Cell) {
  const r = radius(c.mass);
  for (let i = s.pellets.length - 1; i >= 0; i--) {
    const p = s.pellets[i];
    const dx = p.x - c.x;
    const dy = p.y - c.y;
    if (dx * dx + dy * dy < r * r) {
      c.mass += p.mass;
      s.pellets.splice(i, 1);
      if (c.owner === 0 && s.random() < 0.15) s.events.push('pop');
    }
  }
}

function burst(s: State, c: Cell) {
  const lose = c.mass * 0.35;
  c.mass -= lose;
  const n = Math.min(14, Math.round(lose / 3));
  for (let k = 0; k < n; k++) {
    const a = s.random() * Math.PI * 2;
    const d = radius(c.mass) + 20 + s.random() * 80;
    addPellet(s, Math.max(10, Math.min(WORLD - 10, c.x + Math.cos(a) * d)), Math.max(10, Math.min(WORLD - 10, c.y + Math.sin(a) * d)), lose / n);
  }
  if (c.owner === 0) s.events.push('hit');
}

export function update(s: State, dt: number, input: Input) {
  if (s.over) return;
  const set = SETTINGS[s.difficulty];
  if (s.autoPlay) {
    s.owners[0].think -= dt;
    if (s.owners[0].think <= 0) {
      s.owners[0].think = 0.2;
      think(s, 0, 0.9);
    }
  } else {
    steerPlayer(s, input, viewScale(s));
    if (input.pressed.has('action')) split(s, 0);
  }
  // Computer blobs think a few times a second.
  for (let i = 1; i < s.owners.length; i++) {
    const o = s.owners[i];
    if (!o.alive) {
      o.respawn -= dt;
      if (o.respawn <= 0) {
        o.alive = true;
        spawnCell(s, i, Math.round(rnd(s, 8, 26)));
      }
      continue;
    }
    o.think -= dt;
    if (o.think <= 0) {
      o.think = set.reaction * (0.6 + s.random() * 0.8);
      think(s, i, set.smart);
    }
  }
  // Movement. Pieces of one blob drift toward each other, faster once they may merge.
  const centres = s.owners.map((_, i) => centre(s, i));
  for (const c of s.cells) {
    const o = s.owners[c.owner];
    const v = speedFor(c.mass) * o.throttle;
    const m = centres[c.owner];
    const dx = m.x - c.x;
    const dy = m.y - c.y;
    const d = Math.hypot(dx, dy);
    const pull = d > 1 ? Math.min(d, c.mergeT > 0 ? 25 : 90) / d : 0;
    c.x += (o.ax * v + c.vx + dx * pull) * dt;
    c.y += (o.ay * v + c.vy + dy * pull) * dt;
    const damp = Math.pow(0.02, dt);
    c.vx *= damp;
    c.vy *= damp;
    const r = radius(c.mass) * 0.6;
    c.x = Math.max(r, Math.min(WORLD - r, c.x));
    c.y = Math.max(r, Math.min(WORLD - r, c.y));
    if (c.mergeT > 0) c.mergeT -= dt;
    if (c.mass > 120) c.mass -= c.mass * 0.002 * dt;
    eatPellets(s, c);
  }
  // Cells of one owner push apart until they may merge, then merge.
  for (let i = 0; i < s.cells.length; i++) {
    for (let j = i + 1; j < s.cells.length; j++) {
      const a = s.cells[i];
      const b = s.cells[j];
      if (!a.mass || !b.mass) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 0.01;
      const ra = radius(a.mass);
      const rb = radius(b.mass);
      if (a.owner === b.owner) {
        if (a.mergeT <= 0 && b.mergeT <= 0) {
          if (d < Math.max(ra, rb) * 0.8) {
            a.mass += b.mass;
            b.mass = 0;
          }
        } else if (d < ra + rb) {
          const push = (ra + rb - d) / 2;
          a.x -= (dx / d) * push;
          a.y -= (dy / d) * push;
          b.x += (dx / d) * push;
          b.y += (dy / d) * push;
        }
        continue;
      }
      const [big, small, rBig, rSmall] = a.mass >= b.mass ? [a, b, ra, rb] : [b, a, rb, ra];
      if (big.mass >= small.mass * EAT_RATIO && d < rBig - rSmall * 0.4) {
        big.mass += small.mass;
        small.mass = 0;
        if (big.owner === 0) {
          s.eaten++;
          s.events.push('success');
          s.score += 10;
        } else if (small.owner === 0) s.events.push('hit');
      }
    }
  }
  s.cells = s.cells.filter((c) => c.mass > 0);
  // Thorn bushes burst big cells and then regrow somewhere else.
  for (const t of s.thorns) {
    for (const c of s.cells) {
      if (c.mass > 110 && Math.hypot(c.x - t.x, c.y - t.y) < radius(c.mass) - THORN_R * 0.3) {
        burst(s, c);
        t.x = rnd(s, 150, WORLD - 150);
        t.y = rnd(s, 150, WORLD - 150);
        break;
      }
    }
  }
  while (s.pellets.length < PELLETS) addPellet(s);
  // Owners with no cells left.
  for (let i = 1; i < s.owners.length; i++) {
    const o = s.owners[i];
    if (o.alive && !s.cells.some((c) => c.owner === i)) {
      o.alive = false;
      o.respawn = 3;
    }
  }
  const mine = totalMass(s, 0);
  s.peak = Math.max(s.peak, mine);
  s.owners[0].peak = s.peak;
  s.score = Math.floor(s.peak) + s.eaten * 10;
  if (mine > 0) s.bestRank = Math.min(s.bestRank, rankOf(s));
  if (!mine) {
    s.over = true;
    s.events.push('gameOver');
    return;
  }
  if (s.time >= s.duration) {
    s.over = true;
    s.won = rankOf(s) === 1;
    if (s.won) s.score += 250;
    s.events.push(s.won ? 'levelComplete' : 'gameOver');
  }
}
