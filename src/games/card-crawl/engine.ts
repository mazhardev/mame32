import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';
import { CARDS, FOES, REWARD_POOL, START_DECK } from './cards';
import type { CardDef, Intent } from './cards';

export const W = 360;
export const H = 600;
export const LEVEL_COUNT = FOES.length;
export const ENERGY = 3;
export const HAND = 5;
export const CARD_W = 72;
export const CARD_H = 100;
export const HAND_Y = 470;
export const END_BTN = { x: 248, y: 400, w: 100, h: 40 };
export const SKIP_BTN = { x: 130, y: 430, w: 100, h: 40 };
export const REWARD_Y = 230;

export interface Foe {
  name: string;
  icon: string;
  hp: number;
  maxHp: number;
  block: number;
  str: number;
  weak: number;
  poison: number;
  move: number;
  moves: Intent[];
  shake: number;
}

export interface State extends LevelState {
  random: () => number;
  deckList: string[];
  hp: number;
  maxHp: number;
  draw: string[];
  hand: string[];
  discard: string[];
  energy: number;
  block: number;
  strength: number;
  foe: Foe;
  phase: 'player' | 'enemy' | 'victory' | 'reward';
  phaseT: number;
  rewards: string[];
  turn: number;
  hurt: number;
  floats: { text: string; x: number; y: number; t: number; color: string }[];
  biggestHit: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { hp: 85, heal: 16, foeHp: 0.8, foeDmg: 0.85 };
  if (d === 'hard') return { hp: 66, heal: 9, foeHp: 1.08, foeDmg: 1.08 };
  return { hp: 72, heal: 12, foeHp: 1, foeDmg: 1 };
}

function shuffle<T>(list: T[], random: () => number) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function float(s: State, text: string, x: number, y: number, color: string) {
  s.floats.push({ text, x, y, t: 0.9, color });
}

export function drawCards(s: State, n: number) {
  for (let k = 0; k < n && s.hand.length < 8; k++) {
    if (!s.draw.length) {
      if (!s.discard.length) return;
      s.draw = shuffle(s.discard, s.random);
      s.discard = [];
    }
    s.hand.push(s.draw.pop() as string);
  }
}

function startTurn(s: State) {
  s.phase = 'player';
  s.turn++;
  s.energy = ENERGY;
  s.block = 0;
  drawCards(s, HAND);
}

export function loadLevel(s: State) {
  const f = FOES[s.levelIndex];
  const t = tune(s.difficulty);
  const hp = Math.round(f.hp * t.foeHp);
  s.foe = { name: f.name, icon: f.icon, hp, maxHp: hp, block: 0, str: 0, weak: 0, poison: 0, move: 0, moves: f.moves, shake: 0 };
  s.draw = shuffle(s.deckList, s.random);
  s.hand = [];
  s.discard = [];
  s.strength = 0;
  s.turn = 0;
  s.rewards = [];
  s.floats = [];
  startTurn(s);
  s.banner = `Floor ${s.levelIndex + 1}: ${f.name}`;
  s.bannerT = 1;
}

export function create(difficulty: DifficultySetting, random: () => number, start = 0): State {
  const t = tune(difficulty);
  const s = {
    ...baseState(),
    difficulty,
    random,
    levelIndex: clamp(start, 0, LEVEL_COUNT - 1),
    reached: Math.max(0, start),
    cleared: 0,
    won: false,
    cause: '',
    deckList: [...START_DECK],
    hp: t.hp,
    maxHp: t.hp,
    hurt: 0,
    biggestHit: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  // Starting later in the dungeon comes with a few cards already earned.
  const extra = ['heavy', 'wall', 'twin', 'leech', 'flurry', 'cry'];
  for (let k = 0; k < Math.min(extra.length, s.levelIndex); k++) s.deckList.push(extra[k]);
  loadLevel(s);
  return s;
}

export function intent(s: State): Intent {
  return s.foe.moves[s.foe.move % s.foe.moves.length];
}

/** Damage one enemy hit would do to you right now. */
export function foeHit(s: State, atk: number) {
  const base = (atk + s.foe.str) * tune(s.difficulty).foeDmg;
  return Math.max(0, Math.floor(s.foe.weak > 0 ? base * 0.7 : base));
}

export function incoming(s: State) {
  const i = intent(s);
  return i.atk ? foeHit(s, i.atk) * (i.times ?? 1) : 0;
}

export function card(id: string): CardDef {
  return CARDS[id];
}

function hitFoe(s: State, amount: number) {
  const f = s.foe;
  const soak = Math.min(f.block, amount);
  f.block -= soak;
  f.hp -= amount - soak;
  f.shake = 0.25;
  float(s, soak >= amount ? 'Blocked' : `-${amount - soak}`, 180 + (s.random() - 0.5) * 60, 140, '#fca5a5');
  s.biggestHit = Math.max(s.biggestHit, amount - soak);
}

export function canPlay(s: State, index: number) {
  const id = s.hand[index];
  return s.phase === 'player' && !!id && card(id).cost <= s.energy && s.foe.hp > 0;
}

export function playCard(s: State, index: number) {
  if (!canPlay(s, index)) return false;
  const id = s.hand[index];
  const c = card(id);
  s.energy -= c.cost;
  s.hand.splice(index, 1);
  if (c.dmg) {
    for (let k = 0; k < (c.hits ?? 1); k++) hitFoe(s, c.dmg + s.strength);
    s.events.push(c.dmg + s.strength >= 14 ? 'explosion' : 'hit');
    burst(s.sparks, 180, 150, '#f87171', 10, 160, s.random);
  }
  if (c.block) {
    s.block += c.block;
    float(s, `+${c.block} block`, 90, 330, '#93c5fd');
    s.events.push('blip');
  }
  if (c.heal) {
    s.hp = Math.min(s.maxHp, s.hp + c.heal);
    float(s, `+${c.heal}`, 90, 310, '#86efac');
  }
  if (c.poison) s.foe.poison += c.poison;
  if (c.weak) s.foe.weak += c.weak;
  if (c.strength) {
    s.strength += c.strength;
    s.events.push('powerup');
  }
  if (c.energy) s.energy += c.energy;
  if (!c.exhaust) s.discard.push(id);
  if (c.draw) drawCards(s, c.draw);
  if (!c.dmg && !c.block) s.events.push('card');
  if (s.foe.hp <= 0) winFight(s);
  return true;
}

function winFight(s: State) {
  s.foe.hp = 0;
  s.phase = 'victory';
  s.phaseT = 0.9;
  s.events.push('success');
  burst(s.sparks, 180, 150, '#facc15', 24, 180, s.random);
}

export function endTurn(s: State) {
  if (s.phase !== 'player') return;
  s.discard.push(...s.hand);
  s.hand = [];
  s.phase = 'enemy';
  s.phaseT = 0.55;
}

function enemyTurn(s: State) {
  const f = s.foe;
  if (f.poison > 0) {
    f.hp -= f.poison;
    float(s, `-${f.poison} poison`, 180, 120, '#a3e635');
    f.poison--;
    if (f.hp <= 0) return winFight(s);
  }
  const i = intent(s);
  f.block = i.block ?? 0;
  if (i.str) f.str += i.str;
  if (i.atk) {
    let total = 0;
    for (let k = 0; k < (i.times ?? 1); k++) {
      const d = foeHit(s, i.atk);
      const soak = Math.min(s.block, d);
      s.block -= soak;
      s.hp -= d - soak;
      total += d - soak;
    }
    s.hurt += total;
    float(s, total > 0 ? `-${total}` : 'Blocked!', 90, 300, total > 0 ? '#f87171' : '#93c5fd');
    s.events.push(total > 0 ? 'hit' : 'blip');
  }
  if (f.weak > 0) f.weak--;
  f.move++;
  if (s.hp <= 0) {
    s.hp = 0;
    loseRun(s, `Defeated by the ${f.name}`);
    return;
  }
  startTurn(s);
}

export function makeRewards(s: State) {
  s.rewards = shuffle(REWARD_POOL, s.random).slice(0, 3);
}

export function pickReward(s: State, index: number) {
  if (s.phase !== 'reward') return;
  if (index >= 0 && s.rewards[index]) {
    s.deckList.push(s.rewards[index]);
    s.events.push('coin');
  }
  s.hp = Math.min(s.maxHp, s.hp + tune(s.difficulty).heal);
  nextLevel(s, LEVEL_COUNT, loadLevel);
}

/** Card positions in the hand, left to right. */
export function handX(s: State, index: number) {
  const n = s.hand.length;
  const step = n <= 1 ? 0 : Math.min(CARD_W + 4, (W - 16 - CARD_W) / (n - 1));
  const width = step * (n - 1) + CARD_W;
  return (W - width) / 2 + index * step;
}

export function cardAt(s: State, x: number, y: number) {
  if (y < HAND_Y || y > HAND_Y + CARD_H) return -1;
  for (let k = s.hand.length - 1; k >= 0; k--) {
    const cx = handX(s, k);
    if (x >= cx && x <= cx + CARD_W) return k;
  }
  return -1;
}

export function rewardX(index: number) {
  return 18 + index * 112;
}

const inBox = (x: number, y: number, b: { x: number; y: number; w: number; h: number }) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

/** One move of a simple, careful player: block what is coming, then hit as hard as possible. */
export function botStep(s: State) {
  if (s.phase === 'reward') {
    const want = ['crush', 'flurry', 'heavy', 'cry', 'leech', 'wall', 'venom', 'wind', 'twin', 'study', 'ward', 'hamstring', 'bash'];
    const ranked = [...s.rewards].sort((a, b) => want.indexOf(a) - want.indexOf(b));
    pickReward(s, s.rewards.indexOf(ranked[0]));
    return;
  }
  if (s.phase !== 'player') return;
  const options = s.hand.map((id, i) => ({ c: card(id), i })).filter((o) => o.c.cost <= s.energy);
  const free = options.find((o) => o.c.cost === 0 || o.c.strength);
  if (free) return void playCard(s, free.i);
  const need = incoming(s) - s.block;
  const value = (c: CardDef) => ((c.dmg ?? 0) + s.strength) * (c.dmg ? (c.hits ?? 1) : 0) + (c.poison ?? 0) * 2 + (c.heal ?? 0);
  const lethal = options.find((o) => (o.c.dmg ? (o.c.dmg + s.strength) * (o.c.hits ?? 1) : 0) >= s.foe.hp + s.foe.block);
  if (lethal) return void playCard(s, lethal.i);
  if (need > 0) {
    const guard = options.filter((o) => o.c.block).sort((a, b) => (b.c.block ?? 0) / Math.max(1, b.c.cost) - (a.c.block ?? 0) / Math.max(1, a.c.cost))[0];
    if (guard && (s.hp - need < s.maxHp * 0.6 || need >= 8)) return void playCard(s, guard.i);
    const soft = options.find((o) => o.c.weak);
    if (soft && need >= 8) return void playCard(s, soft.i);
  }
  const attack = options.filter((o) => value(o.c) > 0).sort((a, b) => value(b.c) / Math.max(1, b.c.cost) - value(a.c) / Math.max(1, a.c.cost))[0];
  if (attack) return void playCard(s, attack.i);
  const rest = options[0];
  if (rest) return void playCard(s, rest.i);
  endTurn(s);
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 200);
  for (const f of s.floats) {
    f.t -= dt;
    f.y -= 30 * dt;
  }
  s.floats = s.floats.filter((f) => f.t > 0);
  s.foe.shake = Math.max(0, s.foe.shake - dt);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  if (s.phase === 'enemy' || s.phase === 'victory') {
    s.phaseT -= dt;
    if (s.phaseT > 0) return;
    if (s.phase === 'enemy') return enemyTurn(s);
    if (s.levelIndex >= LEVEL_COUNT - 1) {
      nextLevel(s, LEVEL_COUNT, loadLevel);
      return;
    }
    s.phase = 'reward';
    makeRewards(s);
    return;
  }
  const p = input.pointer;
  if (s.phase === 'reward') {
    if (p.pressed) {
      if (inBox(p.x, p.y, SKIP_BTN)) return pickReward(s, -1);
      for (let k = 0; k < 3; k++) if (inBox(p.x, p.y, { x: rewardX(k), y: REWARD_Y, w: 100, h: 140 })) return pickReward(s, k);
    }
    for (let k = 0; k < 3; k++) if (input.keys.has(String(k + 1))) return pickReward(s, k);
    if (input.keys.has('0')) pickReward(s, -1);
    return;
  }
  if (p.pressed) {
    if (inBox(p.x, p.y, END_BTN)) return endTurn(s);
    const k = cardAt(s, p.x, p.y);
    if (k >= 0) {
      if (!playCard(s, k)) s.events.push('failure');
    }
  }
  for (let k = 0; k < 8; k++) if (input.keys.has(String(k + 1))) playCard(s, k);
  if (input.keys.has('e') || input.pressed.has('action')) endTurn(s);
}
