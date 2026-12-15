import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';
import { KINDS, kind } from './critters';

export const W = 360;
export const H = 600;
export const LEVEL_COUNT = 10;
export const SLOTS = 5;
export const COST = 3;
export const GOLD = 10;
export const SLOT = 62;
export const TEAM_Y = 190;
export const SHOP_Y = 350;
export const slotX = (i: number) => 14 + i * 67;
export const REROLL_BTN = { x: 14, y: 450, w: 100, h: 40 };
export const SELL_BTN = { x: 130, y: 450, w: 100, h: 40 };
export const FIGHT_BTN = { x: 246, y: 450, w: 100, h: 40 };

export interface Unit {
  id: string;
  atk: number;
  hp: number;
  level: number;
}

export interface Fighter extends Unit {
  max: number;
  flash: number;
}

export interface State extends LevelState {
  random: () => number;
  team: (Unit | null)[];
  shop: (string | null)[];
  gold: number;
  hearts: number;
  selected: number;
  phase: 'shop' | 'battle' | 'result';
  mine: Fighter[];
  theirs: Fighter[];
  clashT: number;
  outcome: 'win' | 'loss' | 'draw' | '';
  resultT: number;
  log: string;
  topLevel: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { hearts: 5, foe: 0.85 };
  if (d === 'hard') return { hearts: 3, foe: 1.2 };
  return { hearts: 4, foe: 1.05 };
}

export function maxTier(level: number) {
  return level >= 6 ? 3 : level >= 2 ? 2 : 1;
}

export function rollShop(s: State) {
  const pool = KINDS.filter((k) => k.tier <= maxTier(s.levelIndex));
  s.shop = Array.from({ length: SLOTS }, () => pool[Math.floor(s.random() * pool.length)].id);
}

/** The foe team for a battle: more critters, higher tiers and levels as you go deeper. */
export function foeTeam(level: number, d: DifficultySetting, seed: () => number): Unit[] {
  const count = Math.min(SLOTS, 2 + Math.ceil(level / 2));
  const pool = KINDS.filter((k) => k.tier <= maxTier(level));
  const boost = tune(d).foe;
  const out: Unit[] = [];
  for (let k = 0; k < count; k++) {
    const kd = pool[Math.floor(seed() * pool.length)];
    const lv = 1 + Math.floor((level * boost) / 2.6 + seed() * 0.8);
    out.push({ id: kd.id, atk: Math.max(1, Math.round((kd.atk + (lv - 1)) * boost)), hp: Math.max(1, Math.round((kd.hp + 2 * (lv - 1)) * boost)), level: lv });
  }
  // Tough ones in front.
  return out.sort((a, b) => b.hp - a.hp);
}

export function loadLevel(s: State) {
  s.phase = 'shop';
  s.gold = GOLD;
  s.selected = -1;
  s.outcome = '';
  s.log = '';
  rollShop(s);
  s.banner = s.levelIndex === LEVEL_COUNT - 1 ? 'Final battle' : `Battle ${s.levelIndex + 1}`;
  s.bannerT = 0.9;
}

export function create(difficulty: DifficultySetting, random: () => number, start = 0): State {
  const s = {
    ...baseState(),
    difficulty,
    random,
    levelIndex: clamp(start, 0, LEVEL_COUNT - 1),
    reached: Math.max(0, start),
    cleared: 0,
    won: false,
    cause: '',
    team: Array(SLOTS).fill(null),
    hearts: tune(difficulty).hearts,
    mine: [],
    theirs: [],
    topLevel: 1,
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  // A later start comes with a small team.
  if (s.levelIndex > 0) {
    const seedTeam = foeTeam(Math.max(0, s.levelIndex - 1), 'easy', random);
    seedTeam.slice(0, 3).forEach((u, i) => (s.team[i] = u));
  }
  loadLevel(s);
  return s;
}

function levelUp(u: Unit) {
  u.level++;
  u.atk += 1;
  u.hp += 2;
}

/** Buys a shop critter: joins a matching critter (levelling it up) or takes the first empty slot. */
export function buy(s: State, index: number) {
  const id = s.shop[index];
  if (s.phase !== 'shop' || !id || s.gold < COST) return false;
  const same = s.team.findIndex((u) => u?.id === id);
  const empty = s.team.findIndex((u) => !u);
  if (same >= 0) {
    levelUp(s.team[same] as Unit);
    s.topLevel = Math.max(s.topLevel, (s.team[same] as Unit).level);
    s.events.push('powerup');
  } else if (empty >= 0) {
    const k = kind(id);
    s.team[empty] = { id, atk: k.atk, hp: k.hp, level: 1 };
    s.events.push('coin');
  } else return false;
  s.gold -= COST;
  s.shop[index] = null;
  return true;
}

export function reroll(s: State) {
  if (s.phase !== 'shop' || s.gold < 1) return false;
  s.gold--;
  rollShop(s);
  s.events.push('card');
  return true;
}

export function sell(s: State, slot: number) {
  if (s.phase !== 'shop' || !s.team[slot]) return false;
  s.gold += (s.team[slot] as Unit).level;
  s.team[slot] = null;
  s.selected = -1;
  s.events.push('coin');
  return true;
}

export function swap(s: State, a: number, b: number) {
  [s.team[a], s.team[b]] = [s.team[b], s.team[a]];
}

const fighters = (list: (Unit | null)[]): Fighter[] => list.filter((u): u is Unit => !!u).map((u) => ({ ...u, max: u.hp, flash: 0 }));

function startSkills(side: Fighter[], other: Fighter[]) {
  side.forEach((f, i) => {
    const sk = kind(f.id).skill;
    if (sk === 'snipe' && other.length) other[other.length - 1].hp -= 2 * f.level;
    if (sk === 'mend' && i > 0) side[i - 1].hp += 3 * f.level;
    if (sk === 'rally') for (let j = i + 1; j < side.length; j++) side[j].atk += f.level;
  });
}

export function fight(s: State) {
  if (s.phase !== 'shop' || !s.team.some(Boolean)) return false;
  s.mine = fighters(s.team);
  s.theirs = fighters(foeTeam(s.levelIndex, s.difficulty, mulberry(s.levelIndex * 7919 + 13)));
  startSkills(s.mine, s.theirs);
  startSkills(s.theirs, s.mine);
  clearFallen(s);
  s.phase = 'battle';
  s.clashT = 0.8;
  s.events.push('whoosh');
  return true;
}

/** A small seeded generator so each battle's foes are the same on every try. */
function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hurt(target: Fighter, amount: number) {
  const armor = kind(target.id).skill === 'armor' ? target.level : 0;
  target.hp -= Math.max(1, amount - armor);
  target.flash = 0.3;
}

function clearFallen(s: State) {
  for (const [side, other] of [
    [s.mine, s.theirs],
    [s.theirs, s.mine],
  ] as const) {
    for (let i = side.length - 1; i >= 0; i--) {
      if (side[i].hp > 0) continue;
      const f = side[i];
      side.splice(i, 1);
      if (kind(f.id).skill === 'sting' && other.length) hurt(other[0], 2 * f.level);
    }
  }
  // A sting can fell another critter.
  if (s.mine.some((f) => f.hp <= 0) || s.theirs.some((f) => f.hp <= 0)) clearFallen(s);
}

/** One exchange between the two front critters. */
export function clash(s: State) {
  const a = s.mine[0];
  const b = s.theirs[0];
  if (!a || !b) return;
  hurt(b, a.atk);
  hurt(a, b.atk);
  if (kind(a.id).skill === 'thorns') hurt(b, 2 * a.level);
  if (kind(b.id).skill === 'thorns') hurt(a, 2 * b.level);
  s.events.push('hit');
  burst(s.sparks, 180, 260, '#fbbf24', 8, 120, s.random);
  clearFallen(s);
}

function finishBattle(s: State) {
  s.outcome = s.mine.length && !s.theirs.length ? 'win' : !s.mine.length && s.theirs.length ? 'loss' : 'draw';
  s.phase = 'result';
  s.resultT = 1.3;
  if (s.outcome === 'win') s.events.push('success');
  else if (s.outcome === 'loss') {
    s.hearts--;
    s.events.push('failure');
  }
}

/** Simulates a whole battle at once (for tests and the bot). */
export function resolve(s: State) {
  for (let k = 0; k < 200 && s.mine.length && s.theirs.length; k++) clash(s);
  finishBattle(s);
}

/** A simple shopper: level up what it has, buy the best value, keep the toughest in front. */
export function botShop(s: State) {
  if (s.phase !== 'shop') return;
  const score = (id: string) => {
    const k = kind(id);
    return k.atk + k.hp + k.tier * 2 + (k.skill === 'none' ? 0 : 1.5);
  };
  for (let guard = 0; guard < 20 && s.gold >= COST; guard++) {
    const merge = s.shop.findIndex((id) => id && s.team.some((u) => u?.id === id));
    if (merge >= 0) {
      buy(s, merge);
      continue;
    }
    const best = s.shop.map((id, i) => ({ id, i })).filter((o) => o.id).sort((a, b) => score(b.id as string) - score(a.id as string))[0];
    if (!best) {
      if (!reroll(s)) break;
      continue;
    }
    if (!s.team.some((u) => !u)) {
      // Full: swap the weakest for something clearly better.
      const weakest = s.team.map((u, i) => ({ u: u as Unit, i })).sort((a, b) => a.u.atk + a.u.hp - (b.u.atk + b.u.hp))[0];
      const k = kind(best.id as string);
      if (k.atk + k.hp > weakest.u.atk + weakest.u.hp + 2) sell(s, weakest.i);
      else if (s.gold >= COST + 1) {
        reroll(s);
        continue;
      } else break;
    }
    buy(s, best.i);
  }
  const units = s.team.filter((u): u is Unit => !!u).sort((a, b) => b.hp + (kind(b.id).skill === 'armor' ? 4 : 0) - (a.hp + (kind(a.id).skill === 'armor' ? 4 : 0)));
  s.team = [...units, ...Array(SLOTS - units.length).fill(null)];
}

const inBox = (x: number, y: number, b: { x: number; y: number; w: number; h: number }) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 200);
  for (const f of [...s.mine, ...s.theirs]) f.flash = Math.max(0, f.flash - dt);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  if (s.phase === 'battle') {
    s.clashT -= dt;
    if (s.clashT <= 0) {
      if (!s.mine.length || !s.theirs.length) return finishBattle(s);
      clash(s);
      s.clashT = 0.6;
    }
    return;
  }
  if (s.phase === 'result') {
    s.resultT -= dt;
    if (s.resultT > 0) return;
    if (s.outcome === 'win') {
      s.score += 100 + s.hearts * 20;
      nextLevel(s, LEVEL_COUNT, loadLevel);
      return;
    }
    if (s.hearts <= 0) {
      loseRun(s, 'Your critters ran out of hearts');
      return;
    }
    loadLevel(s);
    return;
  }
  const p = input.pointer;
  if (p.pressed) {
    if (inBox(p.x, p.y, REROLL_BTN)) return void reroll(s);
    if (inBox(p.x, p.y, SELL_BTN)) return void (s.selected >= 0 && sell(s, s.selected));
    if (inBox(p.x, p.y, FIGHT_BTN)) return void fight(s);
    for (let i = 0; i < SLOTS; i++) {
      if (inBox(p.x, p.y, { x: slotX(i), y: SHOP_Y, w: SLOT, h: SLOT })) {
        if (!buy(s, i)) s.events.push('failure');
        return;
      }
      if (inBox(p.x, p.y, { x: slotX(i), y: TEAM_Y, w: SLOT, h: SLOT })) {
        if (s.selected >= 0 && s.selected !== i) {
          swap(s, s.selected, i);
          s.selected = -1;
          s.events.push('select');
        } else s.selected = s.selected === i || !s.team[i] ? -1 : i;
        return;
      }
    }
  }
  if (input.keys.has('r')) reroll(s);
  if (input.keys.has('s') && s.selected >= 0) sell(s, s.selected);
  if (input.pressed.has('action')) fight(s);
  for (let i = 0; i < SLOTS; i++) if (input.keys.has(String(i + 1))) buy(s, i);
}
