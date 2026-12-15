import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';

export const W = 480;
export const H = 320;
export const LEVEL_COUNT = 10;
export const PAD = 18;
export const CAR_R = 14;
const ACCEL = 380;
const MAX = 220;
const TURN = 3.2;
const RAM = 170;
export const RAM_COOL = 2.4;
const DMG = 0.055;
const TIME = 90;
const WRENCH_EVERY = 11;

export interface Car {
  x: number;
  y: number;
  a: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  color: string;
  alive: boolean;
  flash: number;
  ramT: number;
  speed: number;
  /** Who hit this car last, for knockouts. -1 for nobody or a wall. */
  lastBy: number;
  name: string;
}

export interface Pillar {
  x: number;
  y: number;
  r: number;
}

export interface Arena {
  name: string;
  rivals: number;
  pillars: Pillar[];
  speed: number;
  hp: number;
}

const P = (x: number, y: number, r = 20): Pillar => ({ x, y, r });

export const ARENAS: Arena[] = [
  { name: 'County Fair', rivals: 2, pillars: [], speed: 0.78, hp: 70 },
  { name: 'Mud Pit', rivals: 2, pillars: [], speed: 0.82, hp: 80 },
  { name: 'Scrap Yard', rivals: 3, pillars: [P(240, 160, 24)], speed: 0.84, hp: 80 },
  { name: 'Hay Bale Bowl', rivals: 3, pillars: [P(160, 160), P(320, 160)], speed: 0.87, hp: 85 },
  { name: 'Car Park', rivals: 3, pillars: [P(240, 90), P(240, 230)], speed: 0.9, hp: 90 },
  { name: 'Night Arena', rivals: 4, pillars: [], speed: 0.9, hp: 90 },
  { name: 'Tyre Ring', rivals: 4, pillars: [P(240, 160, 30)], speed: 0.93, hp: 95 },
  { name: 'Quarry', rivals: 4, pillars: [P(150, 100), P(330, 220), P(330, 100), P(150, 220)], speed: 0.95, hp: 95 },
  { name: 'Stadium', rivals: 5, pillars: [P(240, 160, 22)], speed: 0.97, hp: 100 },
  { name: 'Grand Final', rivals: 5, pillars: [P(170, 160), P(310, 160)], speed: 1, hp: 105 },
];

const RIVAL_LOOKS: [string, string][] = [
  ['Rusty', '#ef4444'],
  ['Banger', '#f59e0b'],
  ['Dent', '#a855f7'],
  ['Clunk', '#22c55e'],
  ['Smash', '#ec4899'],
];

export interface Wrench {
  x: number;
  y: number;
}

export interface State extends LevelState {
  random: () => number;
  autoPlay: boolean;
  cars: Car[];
  wrench: Wrench | null;
  wrenchT: number;
  clock: number;
  hearts: number;
  knockouts: number;
  startT: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { hearts: 3, skill: 0.85, focus: 0.7 };
  if (d === 'hard') return { hearts: 2, skill: 1.02, focus: 0.25 };
  return { hearts: 3, skill: 0.95, focus: 0.45 };
}

export function arena(s: State) {
  return ARENAS[s.levelIndex];
}

export function me(s: State) {
  return s.cars[0];
}

function car(x: number, y: number, a: number, color: string, hp: number, speed: number, name: string): Car {
  return { x, y, a, vx: 0, vy: 0, hp, maxHp: hp, color, alive: true, flash: 0, ramT: 1, speed, lastBy: -1, name };
}

export function loadLevel(s: State) {
  const ar = arena(s);
  const skill = tune(s.difficulty).skill;
  s.cars = [car(W / 2, H - 50, -Math.PI / 2, '#14b8a6', 120, 1, 'You')];
  for (let k = 0; k < ar.rivals; k++) {
    const ang = Math.PI * (1.15 + (0.7 * k) / Math.max(1, ar.rivals - 1)) - (ar.rivals === 1 ? 0 : 0);
    const x = W / 2 + Math.cos(ang) * 190;
    const y = H / 2 + Math.sin(ang) * 110;
    const [name, color] = RIVAL_LOOKS[k];
    s.cars.push(car(x, y, Math.atan2(H / 2 - y, W / 2 - x), color, Math.round(ar.hp * (0.85 + skill * 0.15)), ar.speed * skill, name));
  }
  s.wrench = null;
  s.wrenchT = WRENCH_EVERY;
  s.clock = TIME;
  s.startT = 1.2;
  s.banner = `${ar.name}: ${ar.rivals} rivals`;
  s.bannerT = 1.2;
}

export function create(difficulty: DifficultySetting, random: () => number, start = 0): State {
  const s = {
    ...baseState(),
    difficulty,
    random,
    autoPlay: false,
    levelIndex: clamp(start, 0, LEVEL_COUNT - 1),
    reached: Math.max(0, start),
    cleared: 0,
    won: false,
    cause: '',
    hearts: tune(difficulty).hearts,
    knockouts: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

function angleDiff(a: number, b: number) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function forwardSpeed(c: Car) {
  return c.vx * Math.cos(c.a) + c.vy * Math.sin(c.a);
}

export function drive(c: Car, dt: number, turn: number, gas: number) {
  const fx = Math.cos(c.a);
  const fy = Math.sin(c.a);
  const fwd = c.vx * fx + c.vy * fy;
  const side = -c.vx * fy + c.vy * fx;
  let f = fwd + gas * ACCEL * c.speed * dt * (gas < 0 ? 0.6 : 1);
  const top = MAX * c.speed;
  f = clamp(f, -top * 0.5, Math.max(top, fwd));
  f *= Math.exp(-0.7 * dt);
  const sd = side * Math.exp(-7 * dt);
  c.vx = f * fx - sd * fy;
  c.vy = f * fy + sd * fx;
  c.a += turn * TURN * clamp(Math.abs(f) / 70, 0.25, 1) * Math.sign(f || 1) * dt;
}

export function ram(s: State, c: Car) {
  if (c.ramT > 0 || !c.alive) return;
  c.vx += Math.cos(c.a) * RAM;
  c.vy += Math.sin(c.a) * RAM;
  c.ramT = RAM_COOL;
  if (c === me(s)) s.events.push('whoosh');
}

function damage(s: State, c: Car, amount: number, by: number) {
  if (!c.alive || amount <= 0) return;
  c.hp -= amount;
  c.flash = 0.2;
  if (by >= 0) c.lastBy = by;
  if (c.hp <= 0) {
    c.hp = 0;
    c.alive = false;
    s.events.push('explosion');
    burst(s.sparks, c.x, c.y, '#f97316', 18, 160, s.random);
    if (c.lastBy === 0 && c !== me(s)) {
      s.knockouts++;
      s.score += 50;
    }
  }
}

function walls(s: State, c: Car) {
  let hit = 0;
  if (c.x < PAD + CAR_R) {
    hit = Math.max(hit, -c.vx);
    c.x = PAD + CAR_R;
    c.vx = Math.abs(c.vx) * 0.4;
  } else if (c.x > W - PAD - CAR_R) {
    hit = Math.max(hit, c.vx);
    c.x = W - PAD - CAR_R;
    c.vx = -Math.abs(c.vx) * 0.4;
  }
  if (c.y < PAD + CAR_R) {
    hit = Math.max(hit, -c.vy);
    c.y = PAD + CAR_R;
    c.vy = Math.abs(c.vy) * 0.4;
  } else if (c.y > H - PAD - CAR_R) {
    hit = Math.max(hit, c.vy);
    c.y = H - PAD - CAR_R;
    c.vy = -Math.abs(c.vy) * 0.4;
  }
  for (const p of arena(s).pillars) {
    const dx = c.x - p.x;
    const dy = c.y - p.y;
    const d = Math.hypot(dx, dy);
    const min = p.r + CAR_R;
    if (d >= min || d === 0) continue;
    const nx = dx / d;
    const ny = dy / d;
    c.x = p.x + nx * min;
    c.y = p.y + ny * min;
    const rel = c.vx * nx + c.vy * ny;
    if (rel < 0) {
      hit = Math.max(hit, -rel);
      c.vx -= 1.4 * rel * nx;
      c.vy -= 1.4 * rel * ny;
    }
  }
  // Hard wall hits hurt a little.
  if (hit > 160) damage(s, c, (hit - 160) * 0.05, -1);
}

/** Front of a ramming car is armoured, sides and back are not. */
export function crash(s: State, ia: number, ib: number) {
  const a = s.cars[ia];
  const b = s.cars[ib];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = CAR_R * 2;
  if (d >= min || d === 0) return;
  const nx = dx / d;
  const ny = dy / d;
  const over = (min - d) / 2;
  a.x -= nx * over;
  a.y -= ny * over;
  b.x += nx * over;
  b.y += ny * over;
  const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (rel <= 0) return;
  const ma = a.alive ? 1 : 2.5;
  const mb = b.alive ? 1 : 2.5;
  const j = (1.45 * rel) / (ma + mb);
  a.vx -= (j * mb * nx) / 1;
  a.vy -= (j * mb * ny) / 1;
  b.vx += (j * ma * nx) / 1;
  b.vy += (j * ma * ny) / 1;
  if (rel < 45) return;
  const fa = Math.max(0, Math.cos(a.a) * nx + Math.sin(a.a) * ny);
  const fb = Math.max(0, -(Math.cos(b.a) * nx + Math.sin(b.a) * ny));
  damage(s, b, rel * DMG * (0.25 + 0.75 * fa) * (1 - 0.6 * fb), ia);
  damage(s, a, rel * DMG * (0.25 + 0.75 * fb) * (1 - 0.6 * fa), ib);
  burst(s.sparks, (a.x + b.x) / 2, (a.y + b.y) / 2, '#fde68a', 6 + Math.round(rel / 40), 120, s.random);
  if (ia === 0 || ib === 0) s.events.push('hit');
}

/** Where a car wants to go: steer, gas and whether to ram. */
export function brain(s: State, i: number, skill: number, focus: number) {
  const c = s.cars[i];
  let best = -1;
  let bestScore = Infinity;
  s.cars.forEach((o, j) => {
    if (j === i || !o.alive) return;
    let score = Math.hypot(o.x - c.x, o.y - c.y) + o.hp * (i === 0 ? 2 : 0.8);
    // Rivals pick on each other too; lower difficulties leave you alone more.
    if (j === 0 && i !== 0) score *= 1 + focus;
    if (score < bestScore) {
      bestScore = score;
      best = j;
    }
  });
  // Low on health and a wrench is out: go get it.
  if (s.wrench && c.hp < c.maxHp * (i === 0 ? 0.7 : 0.5)) {
    const ang = Math.atan2(s.wrench.y - c.y, s.wrench.x - c.x);
    return { turn: clamp(angleDiff(c.a, ang) * 3, -1, 1), gas: 1, ram: false };
  }
  if (best < 0) return { turn: 0, gas: 0, ram: false };
  const t = s.cars[best];
  const dist = Math.hypot(t.x - c.x, t.y - c.y);
  const lead = (dist / 220) * skill;
  // Aim a little to the side of the target so the hit lands on a door.
  const side = Math.sin(t.a) * 10;
  const tx = t.x + t.vx * lead + side;
  const ty = t.y + t.vy * lead - Math.cos(t.a) * 10;
  const ang = Math.atan2(ty - c.y, tx - c.x);
  const diff = angleDiff(c.a, ang);
  const near = dist < 70;
  // Stuck facing a wall or the target behind us: back up and turn.
  if (Math.abs(diff) > 2.2 && near) return { turn: -Math.sign(diff), gas: -1, ram: false };
  return { turn: clamp(diff * 3, -1, 1), gas: Math.abs(diff) > 1.6 ? 0.4 : 1, ram: Math.abs(diff) < 0.25 && dist < 110 };
}

/** Autopilot: face anyone charging in (the front is armoured), else hunt the weakest. */
export function pilot(s: State) {
  const c = me(s);
  let threat: Car | null = null;
  let worst = 0;
  for (const o of s.cars.slice(1)) {
    if (!o.alive) continue;
    const dx = c.x - o.x;
    const dy = c.y - o.y;
    const d = Math.hypot(dx, dy);
    if (d > 130 || d === 0) continue;
    const closing = (o.vx * dx + o.vy * dy) / d - (c.vx * dx + c.vy * dy) / d;
    if (closing > 70 && closing / d > worst) {
      worst = closing / d;
      threat = o;
    }
  }
  if (threat) {
    const ang = Math.atan2(threat.y - c.y, threat.x - c.x);
    const diff = angleDiff(c.a, ang);
    if (Math.abs(diff) > 0.35) return { turn: clamp(diff * 3, -1, 1), gas: 0.5, ram: false };
    return { turn: clamp(diff * 3, -1, 1), gas: 1, ram: Math.hypot(threat.x - c.x, threat.y - c.y) < 100 };
  }
  return brain(s, 0, 1.1, 0);
}

function inputDrive(s: State, input: Input) {
  const c = me(s);
  let turn = 0;
  let gas = 0;
  if (input.held.has('left')) turn -= 1;
  if (input.held.has('right')) turn += 1;
  if (input.held.has('up')) gas += 1;
  if (input.held.has('down')) gas -= 1;
  if (input.pointer.down && input.pointer.active) {
    const ang = Math.atan2(input.pointer.y - c.y, input.pointer.x - c.x);
    turn = clamp(angleDiff(c.a, ang) * 3, -1, 1);
    gas = Math.hypot(input.pointer.x - c.x, input.pointer.y - c.y) > 20 ? 1 : 0;
  }
  return { turn, gas, ram: input.pressed.has('action') };
}

function endBout(s: State, won: boolean, why: string) {
  if (won) {
    s.score += 100 + Math.round(me(s).hp);
    s.events.push('levelComplete');
    nextLevel(s, LEVEL_COUNT, loadLevel);
    return;
  }
  s.hearts--;
  if (s.hearts <= 0) {
    loseRun(s, why);
    return;
  }
  s.events.push('failure');
  loadLevel(s);
  s.banner = `${why}. Back to the start of ${arena(s).name}`;
  s.bannerT = 1.6;
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 0);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  if (s.startT > 0) {
    s.startT -= dt;
    return;
  }
  const tn = tune(s.difficulty);
  for (let i = 0; i < s.cars.length; i++) {
    const c = s.cars[i];
    c.flash = Math.max(0, c.flash - dt);
    c.ramT = Math.max(0, c.ramT - dt);
    if (!c.alive) {
      c.vx *= Math.exp(-3 * dt);
      c.vy *= Math.exp(-3 * dt);
    } else {
      const ctl = i === 0 ? (s.autoPlay ? pilot(s) : inputDrive(s, input)) : brain(s, i, tn.skill, tn.focus);
      drive(c, dt, ctl.turn, ctl.gas);
      if (ctl.ram && (i === 0 || s.random() < dt * 3 * tn.skill)) ram(s, c);
    }
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    walls(s, c);
  }
  for (let i = 0; i < s.cars.length; i++) for (let j = i + 1; j < s.cars.length; j++) crash(s, i, j);
  // A wrench now and then repairs whoever grabs it.
  s.wrenchT -= dt;
  if (!s.wrench && s.wrenchT <= 0) {
    s.wrench = { x: 60 + s.random() * (W - 120), y: 50 + s.random() * (H - 100) };
    s.wrenchT = WRENCH_EVERY;
  }
  if (s.wrench) {
    for (const c of s.cars) {
      if (!c.alive || Math.hypot(c.x - s.wrench.x, c.y - s.wrench.y) > CAR_R + 10) continue;
      c.hp = Math.min(c.maxHp, c.hp + 30);
      if (c === me(s)) s.events.push('powerup');
      s.wrench = null;
      break;
    }
  }
  s.clock -= dt;
  const rivalsLeft = s.cars.slice(1).filter((c) => c.alive).length;
  if (!me(s).alive) endBout(s, false, 'Your car is wrecked');
  else if (rivalsLeft === 0) endBout(s, true, '');
  else if (s.clock <= 0) {
    const mine = me(s).hp / me(s).maxHp;
    const best = Math.max(...s.cars.slice(1).filter((c) => c.alive).map((c) => c.hp / c.maxHp));
    endBout(s, mine > best, 'Time up and a rival had more health');
  }
}
