import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';
import { createRng } from '@/utils/random';

export const W = 360;
export const H = 600;
export const LEVEL_COUNT = 15;
export const COLS = 5;
export const ROWS = 2;
export const SLOTS = COLS * ROWS;
export const CELL = 64;
export const GRID_X = (W - COLS * CELL) / 2;
/** Player rows: front then back. Enemy rows: front then back (mirrored). */
export const PLAYER_Y = [404, 468];
export const ENEMY_Y = [176, 112];
export const MAX_LEVEL = 8;
export const COST = 3;
export const BATTLE_LIMIT = 45;

export type Kind = 'sword' | 'bow';
export interface Slot {
  kind: Kind;
  lvl: number;
}

export const STATS: Record<Kind, { hp: number; dmg: number; range: number; speed: number; cd: number }> = {
  sword: { hp: 60, dmg: 14, range: 30, speed: 55, cd: 0.8 },
  bow: { hp: 32, dmg: 11, range: 170, speed: 40, cd: 1 },
};
export const GROWTH = 2.1;

export interface Fighter {
  side: 0 | 1;
  kind: Kind;
  lvl: number;
  x: number;
  y: number;
  hp: number;
  max: number;
  cd: number;
  flash: number;
}

export interface Shot {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  t: number;
}

export interface State extends LevelState {
  random: () => number;
  phase: 'prep' | 'battle' | 'result';
  slots: (Slot | null)[];
  enemy: (Slot | null)[];
  coins: number;
  hearts: number;
  selected: number;
  fighters: Fighter[];
  shots: Shot[];
  battleT: number;
  resultT: number;
  lastWin: boolean;
  merges: number;
  topLevel: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { power: 0.75, hearts: 3 };
  if (d === 'hard') return { power: 1.15, hearts: 2 };
  return { power: 1, hearts: 3 };
}

/** Enemy strength for a wave, counted in level 1 soldiers. */
export function budget(wave: number, d: DifficultySetting) {
  return Math.max(2, Math.round(2 * Math.pow(1.36, wave) * tune(d).power));
}

export function reward(wave: number, d: DifficultySetting) {
  return Math.ceil(budget(wave, 'normal') * COST * 0.6) + 4 + (d === 'easy' ? 3 : 0);
}

export const unitCost = (lvl: number) => Math.pow(2, lvl - 1);

/** Builds an enemy army worth the budget that fits the ten slots. */
export function enemyArmy(wave: number, d: DifficultySetting): (Slot | null)[] {
  const r = createRng(`merge-legion-${wave}`).next;
  let left = budget(wave, d);
  const units: Slot[] = [];
  while (left > 0 && units.length < SLOTS) {
    const slotsLeft = SLOTS - units.length;
    let maxL = Math.min(MAX_LEVEL, Math.floor(Math.log2(left)) + 1);
    if (slotsLeft === 1) {
      units.push({ kind: r() < 0.5 ? 'sword' : 'bow', lvl: maxL });
      break;
    }
    let minL = 1;
    while (minL < maxL && left - unitCost(minL) > (slotsLeft - 1) * unitCost(MAX_LEVEL)) minL++;
    maxL = Math.max(minL, maxL);
    const lvl = minL + Math.floor(r() * (maxL - minL + 1) * 0.75 + (maxL - minL) * 0.25);
    const L = clamp(lvl, minL, maxL);
    units.push({ kind: r() < 0.55 ? 'sword' : 'bow', lvl: L });
    left -= unitCost(L);
  }
  const out: (Slot | null)[] = Array(SLOTS).fill(null);
  const swords = units.filter((u) => u.kind === 'sword');
  const bows = units.filter((u) => u.kind === 'bow');
  for (const u of [...swords, ...bows]) {
    const front = u.kind === 'sword';
    const order = front ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [5, 6, 7, 8, 9, 0, 1, 2, 3, 4];
    const at = order.find((k) => !out[k]);
    if (at !== undefined) out[at] = u;
  }
  return out;
}

export function slotPos(k: number, side: 0 | 1) {
  const row = Math.floor(k / COLS);
  const col = k % COLS;
  return { x: GRID_X + col * CELL + CELL / 2, y: side === 0 ? PLAYER_Y[row] : ENEMY_Y[row] };
}

export function slotAt(x: number, y: number) {
  for (let k = 0; k < SLOTS; k++) {
    const p = slotPos(k, 0);
    if (Math.abs(x - p.x) <= CELL / 2 && Math.abs(y - p.y) <= CELL / 2) return k;
  }
  return -1;
}

export const BUY_BTN: Record<Kind, { x: number; y: number; w: number; h: number }> = {
  sword: { x: 14, y: 530, w: 104, h: 54 },
  bow: { x: 128, y: 530, w: 104, h: 54 },
};
export const FIGHT_BTN = { x: 242, y: 530, w: 104, h: 54 };
/** Shown in place of the two buy buttons while a unit is picked. */
export const SELL_BTN = { x: 14, y: 530, w: 218, h: 54 };
const inBtn = (b: { x: number; y: number; w: number; h: number }, x: number, y: number) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

export function loadLevel(s: State) {
  s.enemy = enemyArmy(s.levelIndex, s.difficulty);
  s.phase = 'prep';
  s.fighters = [];
  s.shots = [];
  s.selected = -1;
  s.banner = `Wave ${s.levelIndex + 1}`;
  s.bannerT = 0.9;
}

export function create(difficulty: DifficultySetting, random: () => number, start = 0): State {
  const level = clamp(start, 0, LEVEL_COUNT - 1);
  let coins = 9;
  for (let k = 0; k < level; k++) coins += reward(k, difficulty);
  const s = {
    ...baseState(),
    difficulty,
    random,
    levelIndex: level,
    reached: Math.max(0, start),
    cleared: 0,
    won: false,
    cause: '',
    slots: Array(SLOTS).fill(null),
    coins,
    hearts: tune(difficulty).hearts,
    merges: 0,
    topLevel: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

export function buy(s: State, kind: Kind): boolean {
  if (s.phase !== 'prep' || s.coins < COST) return false;
  const order = kind === 'sword' ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [5, 6, 7, 8, 9, 0, 1, 2, 3, 4];
  const at = order.find((k) => !s.slots[k]);
  if (at === undefined) {
    // A full board: the recruit joins a level 1 soldier of the same kind.
    const mate = s.slots.findIndex((u) => u && u.kind === kind && u.lvl === 1);
    if (mate < 0) return false;
    s.coins -= COST;
    s.slots[mate] = { kind, lvl: 2 };
    s.merges++;
    s.topLevel = Math.max(s.topLevel, 2);
    s.events.push('powerup');
    return true;
  }
  s.slots[at] = { kind, lvl: 1 };
  s.coins -= COST;
  s.topLevel = Math.max(s.topLevel, 1);
  s.events.push('coin');
  return true;
}

/** Moves the unit in slot a onto slot b: merges a matching pair, moves to an empty slot or swaps. */
export function moveUnit(s: State, a: number, b: number): boolean {
  if (s.phase !== 'prep' || a === b) return false;
  const u = s.slots[a];
  const v = s.slots[b];
  if (!u) return false;
  if (v && v.kind === u.kind && v.lvl === u.lvl && u.lvl < MAX_LEVEL) {
    s.slots[b] = { kind: u.kind, lvl: u.lvl + 1 };
    s.slots[a] = null;
    s.merges++;
    s.topLevel = Math.max(s.topLevel, u.lvl + 1);
    const p = slotPos(b, 0);
    burst(s.sparks, p.x, p.y, '#facc15', 14, 140, s.random);
    s.events.push('powerup');
    return true;
  }
  s.slots[b] = u;
  s.slots[a] = v;
  s.events.push('select');
  return true;
}

export const sellValue = (lvl: number) => Math.ceil((COST * unitCost(lvl)) / 2);

export function sell(s: State, k: number): boolean {
  const u = s.slots[k];
  if (s.phase !== 'prep' || !u) return false;
  s.coins += sellValue(u.lvl);
  s.slots[k] = null;
  if (s.selected === k) s.selected = -1;
  s.events.push('coin');
  return true;
}

function spawn(kind: Kind, lvl: number, side: 0 | 1, k: number): Fighter {
  const st = STATS[kind];
  const m = Math.pow(GROWTH, lvl - 1);
  const p = slotPos(k, side);
  return { side, kind, lvl, x: p.x, y: p.y, hp: st.hp * m, max: st.hp * m, cd: 0.3 + (k % COLS) * 0.05, flash: 0 };
}

export function startBattle(s: State): boolean {
  if (s.phase !== 'prep' || !s.slots.some(Boolean)) return false;
  s.fighters = [];
  s.slots.forEach((u, k) => u && s.fighters.push(spawn(u.kind, u.lvl, 0, k)));
  s.enemy.forEach((u, k) => u && s.fighters.push(spawn(u.kind, u.lvl, 1, k)));
  s.phase = 'battle';
  s.battleT = 0;
  s.selected = -1;
  s.events.push('whoosh');
  return true;
}

function stepBattle(s: State, dt: number) {
  s.battleT += dt;
  for (const f of s.fighters) {
    if (f.hp <= 0) continue;
    f.flash = Math.max(0, f.flash - dt);
    f.cd -= dt;
    let best: Fighter | null = null;
    let bd = Infinity;
    for (const g of s.fighters) {
      if (g.side === f.side || g.hp <= 0) continue;
      const d = Math.hypot(g.x - f.x, g.y - f.y);
      if (d < bd) {
        bd = d;
        best = g;
      }
    }
    if (!best) continue;
    const st = STATS[f.kind];
    if (bd > st.range) {
      const sp = st.speed * dt;
      f.x += ((best.x - f.x) / bd) * sp;
      f.y += ((best.y - f.y) / bd) * sp;
    } else if (f.cd <= 0) {
      f.cd = st.cd;
      best.hp -= st.dmg * Math.pow(GROWTH, f.lvl - 1);
      best.flash = 0.15;
      if (f.kind === 'bow') s.shots.push({ x1: f.x, y1: f.y, x2: best.x, y2: best.y, t: 0.15 });
      if (best.hp <= 0) {
        burst(s.sparks, best.x, best.y, best.side === 0 ? '#60a5fa' : '#f87171', 10, 120, s.random);
        s.events.push(best.side === 1 ? 'pop' : 'hit');
      }
    }
  }
  // Keep fighters from stacking on one spot.
  const alive = s.fighters.filter((f) => f.hp > 0);
  for (let i = 0; i < alive.length; i++) {
    for (let j = i + 1; j < alive.length; j++) {
      const a = alive[i];
      const b = alive[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d < 22 && d > 0.01) {
        const push = (22 - d) / 2;
        a.x -= (dx / d) * push;
        a.y -= (dy / d) * push;
        b.x += (dx / d) * push;
        b.y += (dy / d) * push;
      }
    }
  }
  for (const f of alive) {
    f.x = clamp(f.x, 12, W - 12);
    f.y = clamp(f.y, 80, 500);
  }
  for (const sh of s.shots) sh.t -= dt;
  s.shots = s.shots.filter((sh) => sh.t > 0);
  const mine = alive.some((f) => f.side === 0);
  const theirs = alive.some((f) => f.side === 1);
  if (!mine || !theirs || s.battleT >= BATTLE_LIMIT) {
    s.lastWin = mine && !theirs;
    s.phase = 'result';
    s.resultT = 1.2;
    s.events.push(s.lastWin ? 'success' : 'failure');
  }
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 0);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  if (s.phase === 'battle') {
    stepBattle(s, dt);
    return;
  }
  if (s.phase === 'result') {
    s.resultT -= dt;
    if (s.resultT > 0) return;
    if (s.lastWin) {
      s.coins += reward(s.levelIndex, s.difficulty);
      s.score += 100 + s.levelIndex * 20;
      nextLevel(s, LEVEL_COUNT, loadLevel);
    } else {
      s.hearts--;
      if (s.hearts <= 0) loseRun(s, 'The legion fell');
      else {
        s.coins += Math.ceil(reward(s.levelIndex, s.difficulty) / 2);
        loadLevel(s);
        s.banner = 'Try again';
      }
    }
    return;
  }
  // Prep.
  if (input.pressed.has('action')) startBattle(s);
  const p = input.pointer;
  if (!p.pressed) return;
  if (s.selected >= 0 && inBtn(SELL_BTN, p.x, p.y)) sell(s, s.selected);
  else if (inBtn(BUY_BTN.sword, p.x, p.y)) buy(s, 'sword');
  else if (inBtn(BUY_BTN.bow, p.x, p.y)) buy(s, 'bow');
  else if (inBtn(FIGHT_BTN, p.x, p.y)) startBattle(s);
  else {
    const k = slotAt(p.x, p.y);
    if (k < 0) s.selected = -1;
    else if (s.selected >= 0) {
      moveUnit(s, s.selected, k);
      s.selected = -1;
    } else if (s.slots[k]) {
      s.selected = k;
      s.events.push('click');
    }
  }
}

/** Runs a battle to the end without input (for planning and tests). */
export function simulate(slots: (Slot | null)[], enemy: (Slot | null)[]) {
  const s = { phase: 'prep', slots, enemy, fighters: [], shots: [], sparks: [], events: [], random: () => 0.5, battleT: 0 } as unknown as State;
  startBattle(s);
  while (s.phase === 'battle') stepBattle(s, 1 / 30);
  return s.lastWin;
}
