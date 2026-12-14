import type { DifficultySetting } from '@/types';
import { baseState } from '../_shared/arcade/kit';
import type { BaseState, Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { EMPTY, SOLID, makeGrid, moveBody, overlaps, setCell } from '../_shared/platform/tiles';
import type { Body, Grid } from '../_shared/platform/tiles';
import { COLS, LEVELS, LEVEL_COUNT, ROWS, T } from './levels';
import type { DoorSpot, LevelSpec, TrapSpec } from './levels';

/**
 * Trap Trek: short single-room levels that look harmless and are not. Each
 * room is rebuilt from its spec when you enter it or die in it, so traps
 * always reset. The rules are plain functions over a state object.
 */

export const PHYS = {
  speed: 130,
  jump: 460,
  gravity: 1500,
  maxFall: 520,
  coyote: 0.08,
  buffer: 0.12,
};
export const PW = 12;
export const PH = 16;

export const LIVES: Record<DifficultySetting, number> = { easy: Infinity, normal: 25, hard: 10 };

export interface TrapState {
  spec: TrapSpec;
  cells: [number, number][];
  fired: boolean;
  /** Spikes: seconds left up; crusher: fall offset and speed. */
  timer: number;
  offset: number;
  vy: number;
  landed: boolean;
}

export interface Debris {
  x: number;
  y: number;
  vy: number;
}

export interface State extends BaseState {
  difficulty: DifficultySetting;
  levelIndex: number;
  level: LevelSpec;
  grid: Grid;
  /** Spike cells (static ones and raised trap spikes). */
  spikes: Set<number>;
  fakes: Set<number>;
  hidden: Set<number>;
  revealed: Set<number>;
  traps: TrapState[];
  debris: Debris[];
  p: Body;
  facing: 1 | -1;
  coyote: number;
  buffer: number;
  door: number;
  /** 'play' → 'dead' / 'clear' pause → next room or retry. */
  phase: 'play' | 'dead' | 'clear';
  phaseT: number;
  deaths: number;
  levelDeaths: number;
  lives: number;
  cleared: number;
  /** Furthest level index reached (for saved progress). */
  reached: number;
  won: boolean;
  sparks: Spark[];
  cause: string;
  /** Seconds spent in the current room. */
  roomTime: number;
  flawlessRooms: number;
}

const key = (c: number, r: number) => r * COLS + c;

export function loadRoom(s: State) {
  const lv = LEVELS[s.levelIndex];
  s.level = lv;
  const g = makeGrid(COLS, ROWS, T);
  s.spikes = new Set();
  s.fakes = new Set();
  s.hidden = new Set();
  s.revealed = new Set();
  const groups = new Map<string, [number, number][]>();
  lv.rows.forEach((line, r) => {
    for (let c = 0; c < COLS; c++) {
      const ch = line[c];
      if (ch === '#') setCell(g, c, r, SOLID);
      else if (ch === '^') s.spikes.add(key(c, r));
      else if (ch === 'f') s.fakes.add(key(c, r));
      else if (ch === 'h') s.hidden.add(key(c, r));
      else if (ch >= 'a' && ch <= 'e') {
        if (!groups.has(ch)) groups.set(ch, []);
        groups.get(ch)!.push([c, r]);
      }
    }
  });
  s.traps = (lv.traps ?? []).map((spec) => {
    const cells = groups.get(spec.id) ?? [];
    // Drop floors and crushers start solid; spikes start hidden.
    if (spec.kind !== 'spikes') for (const [c, r] of cells) setCell(g, c, r, SOLID);
    return { spec, cells, fired: false, timer: 0, offset: 0, vy: 0, landed: false };
  });
  s.grid = g;
  s.debris = [];
  s.door = 0;
  s.p = { x: lv.start * T + (T - PW) / 2, y: 12 * T - PH, w: PW, h: PH, vx: 0, vy: 0, ground: true };
  s.facing = 1;
  s.coyote = 0;
  s.buffer = 0;
  s.phase = 'play';
  s.phaseT = 0;
  s.roomTime = 0;
  s.cause = '';
}

export function create(difficulty: DifficultySetting, _random: () => number, start = 0): State {
  const s = {
    ...baseState(),
    difficulty,
    levelIndex: Math.max(0, Math.min(LEVEL_COUNT - 1, start)),
    deaths: 0,
    levelDeaths: 0,
    lives: LIVES[difficulty],
    cleared: 0,
    reached: Math.max(0, start),
    won: false,
    sparks: [],
    flawlessRooms: 0,
  } as unknown as State;
  loadRoom(s);
  return s;
}

export const doorSpot = (s: State): DoorSpot => s.level.doors[s.door];
export const doorBox = (d: DoorSpot) => ({ x: d.c * T + 2, y: (d.r - 1) * T + 4, w: T - 4, h: T * 2 - 4 });
export const centerCol = (s: State) => (s.p.x + PW / 2) / T;

function die(s: State, cause: string) {
  if (s.phase !== 'play') return;
  s.phase = 'dead';
  s.phaseT = 0.7;
  s.cause = cause;
  s.deaths++;
  s.levelDeaths++;
  if (Number.isFinite(s.lives)) s.lives--;
  s.events.push('hit');
  burst(s.sparks, s.p.x + PW / 2, s.p.y + PH / 2, '#f43f5e', 18, 170);
}

function fireTrap(s: State, t: TrapState) {
  t.fired = true;
  if (t.spec.kind === 'drop') {
    for (const [c, r] of t.cells) {
      setCell(s.grid, c, r, EMPTY);
      s.debris.push({ x: c * T, y: r * T, vy: 0 });
    }
    s.events.push('whoosh');
  } else if (t.spec.kind === 'spikes') {
    for (const [c, r] of t.cells) s.spikes.add(key(c, r));
    t.timer = t.spec.up ?? 0;
    s.events.push('blip');
  } else {
    for (const [c, r] of t.cells) setCell(s.grid, c, r, EMPTY);
    s.events.push('whoosh');
  }
}

/** The crusher's cells at its current offset, as a box. */
export function crusherBox(t: TrapState) {
  const cs = t.cells.map(([c]) => c);
  const rs = t.cells.map(([, r]) => r);
  const c0 = Math.min(...cs);
  const r0 = Math.min(...rs);
  return { x: c0 * T, y: r0 * T + t.offset, w: (Math.max(...cs) - c0 + 1) * T, h: (Math.max(...rs) - r0 + 1) * T };
}

function updateTraps(s: State, dt: number) {
  const cc = centerCol(s);
  for (const t of s.traps) {
    if (!t.fired) {
      if (s.phase === 'play' && cc >= t.spec.from && cc <= t.spec.to) fireTrap(s, t);
      continue;
    }
    if (t.spec.kind === 'spikes' && t.timer > 0) {
      t.timer -= dt;
      if (t.timer <= 0) for (const [c, r] of t.cells) s.spikes.delete(key(c, r));
    }
    if (t.spec.kind === 'crusher' && !t.landed) {
      t.vy = Math.min(900, t.vy + 2400 * dt);
      const box = crusherBox(t);
      let next = box.y + t.vy * dt;
      // Land on the first solid row under the block.
      const c0 = Math.floor(box.x / T);
      const c1 = c0 + box.w / T - 1;
      const bottomRow = Math.floor((next + box.h - 0.001) / T);
      let hit = false;
      for (let c = c0; c <= c1; c++) if (s.grid.cells[bottomRow * COLS + c] === SOLID) hit = true;
      if (hit) {
        next = bottomRow * T - box.h;
        t.landed = true;
        const shift = Math.round((next - (box.y - t.offset)) / T);
        t.offset = shift * T;
        for (const [c, r] of t.cells) setCell(s.grid, c, r + shift, SOLID);
        s.events.push('explosion');
      } else t.offset = next - (box.y - t.offset);
      if (s.phase === 'play' && overlaps({ x: s.p.x + 1, y: s.p.y + 1, w: PW - 2, h: PH - 2 }, crusherBox(t))) die(s, 'Squashed flat!');
    }
  }
}

function checkHidden(s: State, prevVy: number) {
  if (prevVy >= 0 || s.hidden.size === 0) return;
  const p = s.p;
  const c0 = Math.floor(p.x / T);
  const c1 = Math.floor((p.x + PW - 0.001) / T);
  const r = Math.floor(p.y / T);
  for (let c = c0; c <= c1; c++) {
    const k = key(c, r);
    if (!s.hidden.has(k) || s.revealed.has(k)) continue;
    // Only a bump from below reveals the block.
    if (p.y + PH <= (r + 1) * T) continue;
    s.revealed.add(k);
    setCell(s.grid, c, r, SOLID);
    p.y = (r + 1) * T;
    p.vy = 0;
    s.events.push('pop');
  }
}

function touchingSpikes(s: State): boolean {
  const p = s.p;
  const c0 = Math.floor((p.x + 2) / T);
  const c1 = Math.floor((p.x + PW - 2) / T);
  const r0 = Math.floor((p.y + 2) / T);
  const r1 = Math.floor((p.y + PH - 1) / T);
  for (let r = r0; r <= r1; r++)
    for (let c = c0; c <= c1; c++) {
      if (!s.spikes.has(key(c, r))) continue;
      // The deadly part is the lower two thirds of the tile.
      if (p.y + PH > r * T + T / 3) return true;
    }
  return false;
}

export function update(s: State, dt: number, input: Input) {
  if (s.over) return;
  updateSparks(s.sparks, dt, 400);
  for (let i = s.debris.length - 1; i >= 0; i--) {
    const d = s.debris[i];
    d.vy += 1500 * dt;
    d.y += d.vy * dt;
    if (d.y > ROWS * T + 40) s.debris.splice(i, 1);
  }
  if (s.phase !== 'play') {
    updateTraps(s, dt);
    s.phaseT -= dt;
    if (s.phaseT > 0) return;
    if (s.phase === 'dead') {
      if (s.lives <= 0) {
        s.over = true;
        s.events.push('gameOver');
        return;
      }
      loadRoom(s);
      return;
    }
    // Room cleared.
    s.levelIndex++;
    s.levelDeaths = 0;
    if (s.levelIndex >= LEVEL_COUNT) {
      s.levelIndex = LEVEL_COUNT - 1;
      s.won = true;
      s.over = true;
      s.events.push('levelComplete');
      return;
    }
    s.reached = Math.max(s.reached, s.levelIndex);
    loadRoom(s);
    return;
  }

  s.roomTime += dt;
  const lv = s.level;
  const p = s.p;
  let dir = (input.held.has('right') ? 1 : 0) - (input.held.has('left') ? 1 : 0);
  if (lv.mirror) dir = -dir;
  p.vx = dir * PHYS.speed;
  if (dir) s.facing = dir > 0 ? 1 : -1;
  const jumpPressed = input.pressed.has('up') || input.pressed.has('action');
  s.buffer = jumpPressed ? PHYS.buffer : Math.max(0, s.buffer - dt);
  s.coyote = p.ground ? PHYS.coyote : Math.max(0, s.coyote - dt);
  if (s.buffer > 0 && s.coyote > 0) {
    p.vy = -PHYS.jump;
    s.buffer = 0;
    s.coyote = 0;
    p.ground = false;
    s.events.push('jump');
  }
  p.vy = Math.min(PHYS.maxFall, p.vy + PHYS.gravity * dt);
  const prevVy = p.vy;
  moveBody(s.grid, p, dt);
  checkHidden(s, prevVy);

  updateTraps(s, dt);
  if (s.phase !== 'play') return;

  // The door may run away from you.
  const move = lv.moves?.[s.door];
  const cc = centerCol(s);
  if (move && cc >= move.from && cc <= move.to) {
    s.door++;
    s.events.push('whoosh');
  }
  if (p.y > ROWS * T) return die(s, 'Down you go!');
  if (touchingSpikes(s)) return die(s, 'Ouch, spikes!');
  const body = { x: p.x, y: p.y, w: PW, h: PH };
  if (lv.fakeDoor && overlaps(body, doorBox(lv.fakeDoor))) return die(s, 'That door was a fake!');
  if (overlaps(body, doorBox(doorSpot(s)))) {
    s.phase = 'clear';
    s.phaseT = 0.6;
    s.cleared++;
    if (s.levelDeaths === 0) s.flawlessRooms++;
    s.score += 200 + Math.max(0, 100 - s.levelDeaths * 20);
    s.events.push('success');
    burst(s.sparks, p.x + PW / 2, p.y + PH / 2, '#facc15', 16, 140);
  }
}
