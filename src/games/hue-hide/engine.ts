import type { DifficultySetting } from '@/types';
import { createRng } from '@/utils/random';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { BaseState, Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';

/**
 * Hue Hide: a colour hide and seek. You are a little blob that can take on
 * the colour of the floor under it. Seekers sweep the room with torches: if
 * they see a blob that does not match its floor, they grow suspicious and
 * catch it. The floor keeps repainting itself, so you have to keep blending.
 * Survive the clock to clear a room.
 */

export const T = 32;
export const COLS = 15;
export const ROWS = 10;
export const W = COLS * T;
export const H = ROWS * T;
export const LEVEL_COUNT = 12;
export const WALL = -1;
/** A hider's colour before it blends: never matches any floor. */
export const PLAIN = -2;
export const PALETTE = ['#ef4444', '#facc15', '#22c55e', '#3b82f6'];
export const HIDER_R = 9;
export const SEEKER_R = 12;
export const PLAYER_SPEED = 100;
export const BLEND_CD = 0.25;
export const FOV = 0.62;
export const WARN = 1.5;

export interface Config {
  susRate: number;
  recolor: number;
  lives: number;
  seekerSpeed: number;
  range: number;
  extraSeekers: number;
}

export const CONFIG: Record<DifficultySetting, Config> = {
  easy: { susRate: 0.6, recolor: 10, lives: 5, seekerSpeed: 52, range: 140, extraSeekers: 0 },
  normal: { susRate: 0.9, recolor: 8, lives: 3, seekerSpeed: 62, range: 160, extraSeekers: 0 },
  hard: { susRate: 1.2, recolor: 6.5, lives: 3, seekerSpeed: 72, range: 180, extraSeekers: 1 },
};

export interface Hider {
  x: number;
  y: number;
  color: number;
  bot: boolean;
  caught: boolean;
  moving: boolean;
  sus: number;
  blendCd: number;
  /** Bot only: where it walks, how long it waits, and when it re-blends. */
  goal: [number, number] | null;
  wait: number;
  reblend: number;
  face: string;
}

export interface Seeker {
  x: number;
  y: number;
  dir: number;
  path: [number, number][];
  look: number;
  chasing: Hider | null;
}

export interface Repaint {
  cells: [number, number][];
  color: number;
  t: number;
}

export interface Level {
  index: number;
  tiles: number[][];
  start: [number, number];
  seekerStarts: [number, number][];
  botStarts: [number, number][];
  time: number;
}

export interface State extends BaseState {
  difficulty: DifficultySetting;
  cfg: Config;
  random: () => number;
  levelIndex: number;
  reached: number;
  level: Level;
  tiles: number[][];
  player: Hider;
  bots: Hider[];
  seekers: Seeker[];
  repaint: Repaint | null;
  repaintT: number;
  clock: number;
  lives: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
  cleared: number;
  ghostLevels: number;
  levelPeak: number;
  botsSaved: number;
  catches: number;
  blends: number;
  cause: string;
  won: boolean;
}

export const center = (c: number) => c * T + T / 2;
export const cellOf = (x: number, y: number): [number, number] => [Math.floor(x / T), Math.floor(y / T)];

export function tileAt(tiles: number[][], x: number, y: number): number {
  const [c, r] = cellOf(x, y);
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return WALL;
  return tiles[r][c];
}

function floorCells(tiles: number[][]): [number, number][] {
  const out: [number, number][] = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (tiles[r][c] !== WALL) out.push([c, r]);
  return out;
}

/** Shortest path between two cells over the floor, not counting the start cell. */
export function findPath(tiles: number[][], from: [number, number], to: [number, number]): [number, number][] {
  const key = (c: number, r: number) => r * COLS + c;
  const prev = new Map<number, number>();
  const q: [number, number][] = [from];
  prev.set(key(from[0], from[1]), -1);
  while (q.length) {
    const [c, r] = q.shift()!;
    if (c === to[0] && r === to[1]) break;
    for (const [dc, dr] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nc = c + dc;
      const nr = r + dr;
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || tiles[nr][nc] === WALL || prev.has(key(nc, nr))) continue;
      prev.set(key(nc, nr), key(c, r));
      q.push([nc, nr]);
    }
  }
  if (!prev.has(key(to[0], to[1]))) return [];
  const path: [number, number][] = [];
  let k = key(to[0], to[1]);
  while (k !== key(from[0], from[1]) && k !== -1) {
    path.unshift([k % COLS, Math.floor(k / COLS)]);
    k = prev.get(k)!;
  }
  return path;
}

function connected(tiles: number[][]): boolean {
  const cells = floorCells(tiles);
  if (!cells.length) return false;
  const seen = new Set<number>([cells[0][1] * COLS + cells[0][0]]);
  const q = [cells[0]];
  while (q.length) {
    const [c, r] = q.pop()!;
    for (const [nc, nr] of [
      [c + 1, r],
      [c - 1, r],
      [c, r + 1],
      [c, r - 1],
    ]) {
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || tiles[nr][nc] === WALL || seen.has(nr * COLS + nc)) continue;
      seen.add(nr * COLS + nc);
      q.push([nc, nr]);
    }
  }
  return seen.size === cells.length;
}

/** Every room is built the same way each time from its number. */
export function makeLevel(index: number): Level {
  const rnd = createRng(`hue-hide-${index}`).next;
  const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
  const tiles: number[][] = [];
  for (let r = 0; r < ROWS; r++) {
    tiles.push([]);
    for (let c = 0; c < COLS; c++) tiles[r].push(r === 0 || c === 0 || r === ROWS - 1 || c === COLS - 1 ? WALL : int(0, 3));
  }
  // Big patches of colour, so there are places to blend in.
  for (let i = 0; i < 10 + index; i++) {
    const w = int(2, 5);
    const h = int(2, 4);
    const c0 = int(1, COLS - 1 - w);
    const r0 = int(1, ROWS - 1 - h);
    const col = int(0, 3);
    for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) tiles[r][c] = col;
  }
  // Furniture to hide behind.
  const blocks = 3 + Math.floor(index / 2);
  for (let i = 0, tries = 0; i < blocks && tries < 200; tries++) {
    const w = int(1, 2);
    const h = int(1, 2);
    const c0 = int(2, COLS - 2 - w);
    const r0 = int(2, ROWS - 2 - h);
    const before: number[][] = tiles.map((row) => row.slice());
    for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) tiles[r][c] = WALL;
    if (connected(tiles) && tiles[1][1] !== WALL && tiles[ROWS - 2][COLS - 2] !== WALL && tiles[4][7] !== WALL) i++;
    else for (let r = 0; r < ROWS; r++) tiles[r] = before[r];
  }
  const floor = floorCells(tiles);
  const far = floor.filter(([c, r]) => Math.abs(c - 7) + Math.abs(r - 4) >= 6);
  const pick = (list: [number, number][]) => list[int(0, list.length - 1)];
  const seekerStarts: [number, number][] = [[7, 4]];
  if (index >= 4) seekerStarts.push([2, ROWS - 2]);
  if (index >= 9) seekerStarts.push([COLS - 2, 1]);
  return {
    index,
    tiles,
    start: pick(far),
    seekerStarts,
    botStarts: [pick(far), pick(floor), pick(far)].slice(0, 2 + (index % 2)),
    time: 30 + index * 2,
  };
}

function hider(cell: [number, number], bot: boolean, face: string): Hider {
  return {
    x: center(cell[0]),
    y: center(cell[1]),
    color: PLAIN,
    bot,
    caught: false,
    moving: false,
    sus: 0,
    blendCd: 0,
    goal: null,
    wait: 1,
    reblend: 0,
    face,
  };
}

const BOT_FACES = ['#a855f7', '#f97316', '#14b8a6'];

export function loadLevel(s: State) {
  const lv = makeLevel(s.levelIndex);
  s.level = lv;
  s.tiles = lv.tiles.map((row) => row.slice());
  s.player = hider(lv.start, false, '#f8fafc');
  s.bots = lv.botStarts.map((c, i) => hider(c, true, BOT_FACES[i % BOT_FACES.length]));
  const starts = lv.seekerStarts.slice();
  if (s.cfg.extraSeekers && starts.length < 3) starts.push([COLS - 2, ROWS - 2]);
  s.seekers = starts.map(([c, r]) => ({ x: center(c), y: center(r), dir: Math.PI / 2, path: [], look: 1.5, chasing: null }));
  s.repaint = null;
  s.repaintT = s.cfg.recolor;
  s.clock = lv.time;
  s.levelPeak = 0;
  s.banner = `Room ${s.levelIndex + 1}`;
  s.bannerT = 1.2;
}

export function create(difficulty: DifficultySetting, random: () => number, start = 0): State {
  const cfg = CONFIG[difficulty];
  const s = {
    ...baseState(),
    difficulty,
    cfg,
    random,
    levelIndex: clamp(start, 0, LEVEL_COUNT - 1),
    reached: Math.max(0, start),
    lives: cfg.lives,
    sparks: [],
    cleared: 0,
    ghostLevels: 0,
    botsSaved: 0,
    catches: 0,
    blends: 0,
    cause: '',
    won: false,
  } as unknown as State;
  loadLevel(s);
  return s;
}

/** True when nothing blocks a straight line between two points. */
export function lineOfSight(tiles: number[][], x0: number, y0: number, x1: number, y1: number): boolean {
  const d = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.ceil(d / 6);
  for (let i = 1; i < n; i++) {
    if (tileAt(tiles, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n) === WALL) return false;
  }
  return true;
}

const angDiff = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** 0 when perfectly hidden, up to 1 when standing out. */
export function exposure(s: State, h: Hider): number {
  const floor = tileAt(s.tiles, h.x, h.y);
  if (h.color !== floor) return 1;
  return h.moving ? 0.2 : 0;
}

/** Can this seeker's torch see that point? */
export function sees(s: State, k: Seeker, x: number, y: number): boolean {
  const d = Math.hypot(x - k.x, y - k.y);
  if (d > s.cfg.range) return false;
  if (d > SEEKER_R + 4 && Math.abs(angDiff(Math.atan2(y - k.y, x - k.x), k.dir)) > FOV) return false;
  return lineOfSight(s.tiles, k.x, k.y, x, y);
}

const walkable = (s: State, x: number, y: number, r: number) =>
  tileAt(s.tiles, x - r, y - r) !== WALL &&
  tileAt(s.tiles, x + r, y - r) !== WALL &&
  tileAt(s.tiles, x - r, y + r) !== WALL &&
  tileAt(s.tiles, x + r, y + r) !== WALL;

export function moveHider(s: State, h: Hider, dx: number, dy: number, dt: number, speed = PLAYER_SPEED) {
  const len = Math.hypot(dx, dy);
  h.moving = len > 0.01;
  if (!h.moving) return;
  const vx = (dx / len) * speed * dt;
  const vy = (dy / len) * speed * dt;
  if (walkable(s, h.x + vx, h.y, HIDER_R)) h.x += vx;
  if (walkable(s, h.x, h.y + vy, HIDER_R)) h.y += vy;
}

/** Take on the colour of the floor underneath. */
export function blend(s: State, h: Hider): boolean {
  if (h.blendCd > 0 || h.caught) return false;
  const floor = tileAt(s.tiles, h.x, h.y);
  if (floor === WALL) return false;
  h.color = floor;
  h.blendCd = BLEND_CD;
  if (!h.bot) {
    s.blends++;
    s.events.push('select');
    burst(s.sparks, h.x, h.y, PALETTE[floor], 6, 60);
  }
  return true;
}

export function playerDir(s: State, input: Input): [number, number] {
  let dx = (input.held.has('right') ? 1 : 0) - (input.held.has('left') ? 1 : 0);
  let dy = (input.held.has('down') ? 1 : 0) - (input.held.has('up') ? 1 : 0);
  if (!dx && !dy && input.pointer.down) {
    const px = input.pointer.x - s.player.x;
    const py = input.pointer.y - s.player.y;
    if (Math.hypot(px, py) > 6) {
      dx = px;
      dy = py;
    }
  }
  return [dx, dy];
}

function randomFloor(s: State, near?: Hider, within = 4): [number, number] {
  const cells = floorCells(s.tiles).filter(([c, r]) => {
    if (!near) return true;
    const [hc, hr] = cellOf(near.x, near.y);
    return Math.abs(c - hc) + Math.abs(r - hr) <= within;
  });
  const list = cells.length ? cells : floorCells(s.tiles);
  return list[Math.floor(s.random() * list.length)];
}

function updateBot(s: State, b: Hider, dt: number) {
  if (b.caught) return;
  b.blendCd = Math.max(0, b.blendCd - dt);
  if (b.reblend > 0) {
    b.reblend -= dt;
    if (b.reblend <= 0) {
      // Bots are not perfect: now and then they pick a colour slightly wrong.
      blend(s, b);
      if (s.random() < 0.12) b.color = (b.color + 1) % PALETTE.length;
    }
  }
  if (b.sus > 0.45 && !b.goal) b.goal = randomFloor(s, b, 6);
  if (b.goal) {
    const gx = center(b.goal[0]);
    const gy = center(b.goal[1]);
    const path = findPath(s.tiles, cellOf(b.x, b.y), b.goal);
    const next = path[0];
    if (!next || Math.hypot(gx - b.x, gy - b.y) < 3) {
      b.goal = null;
      b.moving = false;
      b.wait = 3 + s.random() * 5;
      b.reblend = 0.2 + s.random() * 0.4;
      return;
    }
    moveHider(s, b, center(next[0]) - b.x, center(next[1]) - b.y, dt, PLAYER_SPEED * 0.8);
    return;
  }
  b.moving = false;
  b.wait -= dt;
  if (b.wait <= 0) b.goal = randomFloor(s, b, 4);
}

function updateSeeker(s: State, k: Seeker, dt: number) {
  const speed = s.cfg.seekerSpeed * (k.chasing ? 1.35 : 1);
  // Chase the most suspicious hider it can see.
  const visible = [s.player, ...s.bots].filter((h) => !h.caught && h.sus > 0.3 && sees(s, k, h.x, h.y));
  if (visible.length) {
    const h = visible.reduce((a, b) => (b.sus > a.sus ? b : a));
    if (k.chasing !== h || !k.path.length) {
      k.chasing = h;
      k.path = findPath(s.tiles, cellOf(k.x, k.y), cellOf(h.x, h.y));
      k.look = 0;
    }
  }
  if (k.look > 0) {
    k.look -= dt;
    k.dir += Math.sin(k.look * 3) * 2.2 * dt;
    if (k.look <= 0) k.path = findPath(s.tiles, cellOf(k.x, k.y), randomFloor(s));
    return;
  }
  const next = k.path[0];
  if (!next) {
    k.chasing = null;
    k.look = 1.2 + s.random();
    return;
  }
  const tx = center(next[0]);
  const ty = center(next[1]);
  const d = Math.hypot(tx - k.x, ty - k.y);
  const want = Math.atan2(ty - k.y, tx - k.x);
  const turn = angDiff(want, k.dir);
  k.dir += clamp(turn, -5 * dt, 5 * dt);
  if (d <= speed * dt) {
    k.x = tx;
    k.y = ty;
    k.path.shift();
  } else {
    k.x += ((tx - k.x) / d) * speed * dt;
    k.y += ((ty - k.y) / d) * speed * dt;
  }
}

function catchHider(s: State, h: Hider) {
  h.caught = true;
  h.moving = false;
  for (const k of s.seekers) if (k.chasing === h) k.chasing = null;
  burst(s.sparks, h.x, h.y, '#f8fafc', 14, 120);
  if (h.bot) {
    s.events.push('hit');
    return;
  }
  s.catches++;
  s.lives--;
  s.events.push('failure');
  if (s.lives <= 0) {
    s.over = true;
    s.cause = 'Found!';
    s.events.push('gameOver');
    return;
  }
  s.banner = 'Found! Try the room again';
  s.bannerT = 1.4;
  const keep = { lives: s.lives };
  loadLevel(s);
  s.lives = keep.lives;
}

function startRepaint(s: State) {
  const w = 2 + Math.floor(s.random() * 4);
  const h = 2 + Math.floor(s.random() * 3);
  // Repaint around the player half the time, so standing still forever doesn't work.
  const [pc, pr] = cellOf(s.player.x, s.player.y);
  const aim = s.random() < 0.5;
  const c0 = clamp(aim ? pc - Math.floor(w / 2) : 1 + Math.floor(s.random() * (COLS - 2 - w)), 1, COLS - 1 - w);
  const r0 = clamp(aim ? pr - Math.floor(h / 2) : 1 + Math.floor(s.random() * (ROWS - 2 - h)), 1, ROWS - 1 - h);
  const cells: [number, number][] = [];
  for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) if (s.tiles[r][c] !== WALL) cells.push([c, r]);
  const old = s.tiles[r0][c0] === WALL ? 0 : s.tiles[r0][c0];
  const color = (old + 1 + Math.floor(s.random() * 3)) % PALETTE.length;
  s.repaint = { cells, color, t: WARN };
}

export function update(s: State, dt: number, input: Input) {
  if (s.over) return;
  updateSparks(s.sparks, dt, 0);
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    // Everything waits while the room name shows.
    if (s.bannerT > 0) return;
  }

  const p = s.player;
  p.blendCd = Math.max(0, p.blendCd - dt);
  const [dx, dy] = playerDir(s, input);
  moveHider(s, p, dx, dy, dt);
  if (input.pressed.has('action') || input.pressed.has('action2')) blend(s, p);
  for (const b of s.bots) updateBot(s, b, dt);

  // The floor repaints a patch every few seconds, after a warning flash.
  s.repaintT -= dt;
  if (!s.repaint && s.repaintT <= 0) startRepaint(s);
  if (s.repaint) {
    s.repaint.t -= dt;
    if (s.repaint.t <= 0) {
      for (const [c, r] of s.repaint.cells) s.tiles[r][c] = s.repaint.color;
      for (const b of s.bots) if (!b.caught && b.reblend <= 0) b.reblend = 0.4 + s.random() * 1.2;
      s.repaint = null;
      s.repaintT = s.cfg.recolor * (0.8 + s.random() * 0.4);
      s.events.push('whoosh');
    }
  }

  for (const k of s.seekers) updateSeeker(s, k, dt);

  // Suspicion grows while a seeker sees a blob that stands out.
  for (const h of [p, ...s.bots]) {
    if (h.caught) continue;
    let grow = 0;
    for (const k of s.seekers) {
      const d = Math.hypot(h.x - k.x, h.y - k.y);
      if (d < SEEKER_R + HIDER_R) {
        grow = 99;
        break;
      }
      if (!sees(s, k, h.x, h.y)) continue;
      grow = Math.max(grow, s.cfg.susRate * exposure(s, h) * (1 + (s.cfg.range - d) / s.cfg.range));
    }
    h.sus = grow > 0 ? h.sus + grow * dt : Math.max(0, h.sus - 0.5 * dt);
    if (!h.bot) s.levelPeak = Math.max(s.levelPeak, h.sus);
    if (h.sus >= 1) {
      catchHider(s, h);
      if (!h.bot) return;
    }
  }

  s.clock -= dt;
  s.score += Math.round(dt * 10 * 10) / 10;
  if (s.clock > 0) return;
  // Room survived.
  const saved = s.bots.filter((b) => !b.caught).length;
  s.botsSaved += saved;
  s.cleared++;
  if (s.levelPeak < 0.5) s.ghostLevels++;
  s.score = Math.round(s.score + 200 + saved * 100 + (s.levelPeak < 0.5 ? 150 : 0));
  s.events.push('levelComplete');
  if (s.levelIndex >= LEVEL_COUNT - 1) {
    s.won = true;
    s.over = true;
    s.events.push('success');
    return;
  }
  s.levelIndex++;
  s.reached = Math.max(s.reached, s.levelIndex);
  loadLevel(s);
}
