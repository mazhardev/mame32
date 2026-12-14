import type { DifficultySetting } from '@/types';
import { Box, Circle, Edge, World } from 'planck';
import type { Body, Contact } from 'planck';
import { createRng } from '@/utils/random';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { BaseState, Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';

/**
 * Smash Lab: a destruction playground. Each stage is a set of towers made of
 * glass, wood and stone, with a few boom crates. Drop bombs and meteors
 * where you like and let the physics do the rest. Knock down enough of the
 * stage to move on. Metres with y up; the screen shows 16 by about 10.7.
 */

export const W = 480;
export const H = 320;
export const SCALE = 30;
export const WORLD_W = W / SCALE;
export const STEP = 1 / 60;
export const STAGE_COUNT = 12;
export const SOFT = 1.2;
export const BOMB_R = 1.8;
export const CRATE_R = 1.9;
export const SETTLE_TIME = 2;

export type Material = 'glass' | 'wood' | 'stone' | 'crate';
export type Tool = 'bomb' | 'meteor';

export const MATERIALS: Record<Material, { density: number; hp: number; points: number }> = {
  glass: { density: 1.2, hp: 5, points: 50 },
  wood: { density: 0.8, hp: 16, points: 80 },
  stone: { density: 2.2, hp: 45, points: 120 },
  crate: { density: 0.7, hp: 3, points: 150 },
};

export interface Piece {
  body: Body;
  mat: Material;
  hw: number;
  hh: number;
  hp: number;
  startY: number;
  startAngle: number;
  broken: boolean;
  /** Fell off the side of the stage. */
  gone: boolean;
}

export interface Meteor {
  body: Body;
  age: number;
}

export interface Blast {
  x: number;
  y: number;
  r: number;
  t: number;
}

export interface Config {
  target: number;
  extraBombs: number;
}

export const CONFIG: Record<DifficultySetting, Config> = {
  easy: { target: 0.5, extraBombs: 1 },
  normal: { target: 0.65, extraBombs: 0 },
  hard: { target: 0.75, extraBombs: 0 },
};

export interface PieceSpec {
  mat: Material;
  x: number;
  y: number;
  hw: number;
  hh: number;
}

export interface Stage {
  index: number;
  pieces: PieceSpec[];
  bombs: number;
  meteors: number;
}

export interface State extends BaseState {
  difficulty: DifficultySetting;
  cfg: Config;
  stageIndex: number;
  reached: number;
  stage: Stage;
  world: World;
  pieces: Piece[];
  meteors: Meteor[];
  blasts: Blast[];
  pendingBlasts: { x: number; y: number; r: number; power: number }[];
  bombs: number;
  meteorsLeft: number;
  tool: Tool;
  cursor: { x: number; y: number };
  /** Seconds since things last moved fast; the stage is judged once still. */
  calm: number;
  sinceUse: number;
  used: number;
  acc: number;
  live: boolean;
  sparks: Spark[];
  banner: string;
  bannerT: number;
  phase: 'play' | 'judge' | 'between';
  cleared: number;
  totalBroken: number;
  crates: number;
  bestPct: number;
  perfect: number;
  lastPct: number;
  won: boolean;
  cause: string;
}

const px = (x: number) => x * SCALE;
const py = (y: number) => H - y * SCALE;
export const toWorld = (x: number, y: number) => ({ x: x / SCALE, y: (H - y) / SCALE });
export const toScreen = (x: number, y: number) => ({ x: px(x), y: py(y) });

/** Stages are built the same way every time from their number. */
export function makeStage(index: number): Stage {
  const rnd = createRng(`smash-lab-${index}`).next;
  const pick = <T,>(list: T[]) => list[Math.floor(rnd() * list.length)];
  const pieces: PieceSpec[] = [];
  const towers = index < 2 ? 1 : index < 6 ? 2 : 3;
  const spread = 10.5 / towers;
  for (let t = 0; t < towers; t++) {
    const cx = 4.5 + spread * (t + 0.5) + (rnd() - 0.5) * 0.6;
    const floors = 2 + Math.floor(rnd() * 2) + Math.floor(index / 4);
    const wide = rnd() < 0.5 && index >= 3;
    const half = wide ? 1.25 : 0.85;
    let y = 0;
    for (let f = 0; f < Math.min(floors, 5); f++) {
      const mats: Material[] = index < 3 ? ['glass', 'wood', 'wood'] : index < 7 ? ['glass', 'wood', 'stone'] : ['wood', 'stone', 'stone', 'glass'];
      const mat = pick(mats);
      const postH = 0.55;
      pieces.push({ mat, x: cx - half + 0.12, y: y + postH, hw: 0.12, hh: postH });
      pieces.push({ mat, x: cx + half - 0.12, y: y + postH, hw: 0.12, hh: postH });
      if (wide) pieces.push({ mat: pick(mats), x: cx, y: y + postH, hw: 0.12, hh: postH });
      if (index >= 2 && rnd() < 0.35) pieces.push({ mat: 'crate', x: cx + (wide ? 0.6 : 0), y: y + 0.3, hw: 0.3, hh: 0.3 });
      y += postH * 2;
      pieces.push({ mat: pick(mats), x: cx, y: y + 0.13, hw: half + 0.1, hh: 0.13 });
      y += 0.26;
    }
  }
  const total = pieces.length;
  return {
    index,
    pieces,
    bombs: 2 + Math.floor(total / 20),
    meteors: 1 + Math.floor(index / 6),
  };
}

function buildWorld(s: State) {
  const world = new World({ gravity: { x: 0, y: -10 } });
  const ground = world.createBody();
  ground.createFixture({ shape: new Edge({ x: -2, y: 0 }, { x: WORLD_W + 2, y: 0 }), friction: 0.8 });
  s.world = world;
  s.pieces = s.stage.pieces.map((p) => {
    const body = world.createDynamicBody({ position: { x: p.x, y: p.y } });
    body.createFixture({ shape: new Box(p.hw, p.hh), density: MATERIALS[p.mat].density, friction: 0.7, restitution: 0.05 });
    body.setSleepingAllowed(true);
    const piece: Piece = { body, mat: p.mat, hw: p.hw, hh: p.hh, hp: MATERIALS[p.mat].hp, startY: p.y, startAngle: 0, broken: false, gone: false };
    body.setUserData(piece);
    return piece;
  });
  world.on('pre-solve', (c: Contact) => preSolve(s, c));
}

function damage(s: State, piece: Piece, amount: number) {
  if (piece.broken || piece.gone) return;
  piece.hp -= amount;
  if (piece.hp > 0) return;
  piece.broken = true;
  const p = piece.body.getPosition();
  const color = piece.mat === 'glass' ? '#bae6fd' : piece.mat === 'wood' ? '#d97706' : piece.mat === 'stone' ? '#94a3b8' : '#ef4444';
  burst(s.sparks, px(p.x), py(p.y), color, 8, 120);
  s.score += MATERIALS[piece.mat].points;
  s.totalBroken++;
  s.events.push(piece.mat === 'glass' ? 'hit' : 'pop');
  if (piece.mat === 'crate') {
    s.crates++;
    s.pendingBlasts.push({ x: p.x, y: p.y, r: CRATE_R, power: 6 });
  }
}

function preSolve(s: State, c: Contact) {
  if (!s.live) return;
  const ba = c.getFixtureA().getBody();
  const bb = c.getFixtureB().getBody();
  const a = ba.getUserData() as Piece | null;
  const b = bb.getUserData() as Piece | null;
  if ((a && a.broken) || (b && b.broken)) {
    c.setEnabled(false);
    return;
  }
  const n = c.getManifold().pointCount;
  if (!n) return;
  const wm = c.getWorldManifold(null);
  if (!wm) return;
  let vn = 0;
  for (let i = 0; i < n; i++) {
    const pt = wm.points[i];
    const va = ba.getLinearVelocityFromWorldPoint(pt);
    const vb = bb.getLinearVelocityFromWorldPoint(pt);
    vn = Math.max(vn, (va.x - vb.x) * wm.normal.x + (va.y - vb.y) * wm.normal.y);
  }
  if (vn <= SOFT) return;
  const ma = ba.isStatic() ? 0 : ba.getMass();
  const mb = bb.isStatic() ? 0 : bb.getMass();
  const mu = ma === 0 ? mb : mb === 0 ? ma : (ma * mb) / (ma + mb);
  const e = 0.5 * mu * (vn - SOFT) ** 2 * 6;
  if (a && !a.broken) damage(s, a, e);
  if (b && !b.broken) damage(s, b, e);
}

export function loadStage(s: State) {
  s.stage = makeStage(s.stageIndex);
  s.live = false;
  buildWorld(s);
  // Let the towers settle before anything can break.
  for (let i = 0; i < 60; i++) s.world.step(STEP);
  for (const p of s.pieces) {
    p.startY = p.body.getPosition().y;
    p.startAngle = p.body.getAngle();
  }
  s.live = true;
  s.meteors = [];
  s.blasts = [];
  s.pendingBlasts = [];
  s.bombs = s.stage.bombs + s.cfg.extraBombs;
  s.meteorsLeft = s.stage.meteors;
  s.tool = 'bomb';
  s.calm = 0;
  s.sinceUse = 0;
  s.used = 0;
  s.acc = 0;
  s.phase = 'play';
  s.banner = `Stage ${s.stageIndex + 1}`;
  s.bannerT = 1;
}

export function create(difficulty: DifficultySetting, _random: () => number, start = 0): State {
  const s = {
    ...baseState(),
    difficulty,
    cfg: CONFIG[difficulty],
    stageIndex: clamp(start, 0, STAGE_COUNT - 1),
    reached: Math.max(0, start),
    cursor: { x: W * 0.7, y: H * 0.6 },
    sparks: [],
    cleared: 0,
    totalBroken: 0,
    crates: 0,
    bestPct: 0,
    perfect: 0,
    lastPct: 0,
    won: false,
    cause: '',
  } as unknown as State;
  loadStage(s);
  return s;
}

/** Is this piece knocked down: broken, gone, dropped a metre or tipped over? */
export function isDown(p: Piece): boolean {
  if (p.broken || p.gone) return true;
  const pos = p.body.getPosition();
  const tilt = Math.abs(Math.atan2(Math.sin(p.body.getAngle() - p.startAngle), Math.cos(p.body.getAngle() - p.startAngle)));
  return pos.y < p.startY - 0.8 || (tilt > 0.9 && tilt < Math.PI - 0.3) || pos.y < -1;
}

export function destroyed(s: State): number {
  const total = s.pieces.length;
  return total ? s.pieces.filter(isDown).length / total : 0;
}

function explode(s: State, x: number, y: number, r: number, power: number) {
  s.blasts.push({ x, y, r, t: 0.4 });
  s.events.push('explosion');
  burst(s.sparks, px(x), py(y), '#fb923c', 22, 220);
  for (const p of s.pieces) {
    if (p.broken || p.gone) continue;
    const c = p.body.getPosition();
    const dx = c.x - x;
    const dy = c.y - y;
    const d = Math.hypot(dx, dy);
    if (d > r) continue;
    const f = 1 - d / r;
    const len = d || 1;
    const j = power * f * p.body.getMass();
    p.body.setAwake(true);
    p.body.applyLinearImpulse({ x: (dx / len) * j, y: (dy / len) * j + j * 0.3 }, c, true);
    damage(s, p, 16 * f * f);
  }
}

/** Use the chosen tool at a point on the screen. */
export function fireTool(s: State, sx: number, sy: number): boolean {
  if (s.phase !== 'play' || s.bannerT > 0) return false;
  const w = toWorld(sx, sy);
  if (s.tool === 'bomb') {
    if (s.bombs <= 0) return false;
    s.bombs--;
    s.pendingBlasts.push({ x: w.x, y: Math.max(0.2, w.y), r: BOMB_R, power: 6 });
  } else {
    if (s.meteorsLeft <= 0) return false;
    s.meteorsLeft--;
    const body = s.world.createDynamicBody({ position: { x: w.x, y: H / SCALE + 1 }, bullet: true });
    body.createFixture({ shape: new Circle(0.5), density: 8, friction: 0.4, restitution: 0.1 });
    body.setLinearVelocity({ x: 0, y: -16 });
    s.meteors.push({ body, age: 0 });
    s.events.push('whoosh');
  }
  s.used++;
  s.sinceUse = 0;
  s.calm = 0;
  return true;
}

export function switchTool(s: State) {
  s.tool = s.tool === 'bomb' ? 'meteor' : 'bomb';
  if (s.tool === 'meteor' && s.meteorsLeft <= 0 && s.bombs > 0) s.tool = 'bomb';
  if (s.tool === 'bomb' && s.bombs <= 0 && s.meteorsLeft > 0) s.tool = 'meteor';
  s.events.push('select');
}

function judge(s: State) {
  const pct = destroyed(s);
  s.lastPct = pct;
  s.bestPct = Math.max(s.bestPct, pct);
  if (pct >= s.cfg.target) {
    const left = s.bombs + s.meteorsLeft;
    s.score += 500 + left * 300 + Math.round(pct * 1000);
    if (pct >= 0.999) s.perfect++;
    s.cleared++;
    s.events.push('levelComplete');
    s.banner = pct >= 0.999 ? 'Total wipeout!' : `Stage clear! ${Math.round(pct * 100)}%`;
    s.bannerT = 1.6;
    s.phase = 'between';
    return;
  }
  s.over = true;
  s.cause = `Only ${Math.round(pct * 100)}% knocked down`;
  s.events.push('gameOver');
}

export function update(s: State, dt: number, input: Input) {
  if (s.over) return;
  updateSparks(s.sparks, dt, 300);
  for (const b of s.blasts) b.t -= dt;
  s.blasts = s.blasts.filter((b) => b.t > 0);
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT > 0) return;
    s.banner = '';
    if (s.phase === 'between') {
      if (s.stageIndex >= STAGE_COUNT - 1) {
        s.won = true;
        s.over = true;
        s.events.push('success');
        return;
      }
      s.stageIndex++;
      s.reached = Math.max(s.reached, s.stageIndex);
      loadStage(s);
      return;
    }
  }

  // Aim with the keys or the pointer.
  const dx = (input.held.has('right') ? 1 : 0) - (input.held.has('left') ? 1 : 0);
  const dy = (input.held.has('down') ? 1 : 0) - (input.held.has('up') ? 1 : 0);
  s.cursor.x = clamp(s.cursor.x + dx * 220 * dt, 0, W);
  s.cursor.y = clamp(s.cursor.y + dy * 220 * dt, 0, H);
  if (input.pointer.pressed || input.pointer.down) {
    s.cursor.x = input.pointer.x;
    s.cursor.y = input.pointer.y;
  }
  if (input.pressed.has('action2')) switchTool(s);
  if (input.pointer.pressed || input.pressed.has('action')) fireTool(s, s.cursor.x, s.cursor.y);

  s.acc = Math.min(0.1, s.acc + dt);
  while (s.acc >= STEP) {
    s.acc -= STEP;
    const blasts = s.pendingBlasts.splice(0);
    for (const b of blasts) explode(s, b.x, b.y, b.r, b.power);
    s.world.step(STEP);
    for (const p of s.pieces) {
      if (p.broken && p.body.isActive()) p.body.setActive(false);
      const pos = p.body.getPosition();
      if (!p.gone && !p.broken && (pos.x < -1 || pos.x > WORLD_W + 1 || pos.y < -2)) {
        p.gone = true;
        p.body.setActive(false);
        s.score += MATERIALS[p.mat].points;
      }
    }
    for (const m of s.meteors) {
      m.age += STEP;
      if (m.age > 4 || m.body.getPosition().y < -2) m.body.setActive(false);
    }
  }

  let moving = false;
  for (const p of s.pieces) {
    if (p.broken || p.gone) continue;
    const v = p.body.getLinearVelocity();
    if (Math.hypot(v.x, v.y) > 0.25 || Math.abs(p.body.getAngularVelocity()) > 0.4) moving = true;
  }
  s.calm = moving || s.pendingBlasts.length ? 0 : s.calm + dt;
  s.sinceUse += dt;

  if (s.phase !== 'play') return;
  const out = s.bombs <= 0 && s.meteorsLeft <= 0;
  // Everything knocked down already, or no tools left and the dust has settled.
  if (destroyed(s) >= 0.999 && s.calm > 0.5) judge(s);
  else if (out && s.sinceUse > 1 && (s.calm > SETTLE_TIME || s.sinceUse > 10)) judge(s);
}
