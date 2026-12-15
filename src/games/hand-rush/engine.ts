import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';
import { CHARMS, newDeck, scoreHand } from './cards';
import type { Card, HandKind } from './cards';

export const W = 360;
export const H = 600;
export const LEVEL_COUNT = 12;
export const HAND_SIZE = 8;
export const MAX_CHARMS = 5;
export const CARD_W = 40;
export const CARD_H = 58;
export const HAND_Y = 420;
export const PLAY_BTN = { x: 20, y: 530, w: 150, h: 48 };
export const DISCARD_BTN = { x: 190, y: 530, w: 150, h: 48 };
export const OFFER_Y = 190;

export interface Played {
  cards: Card[];
  kind: HandKind;
  chips: number;
  mult: number;
  total: number;
  t: number;
}

export interface State extends LevelState {
  random: () => number;
  phase: 'play' | 'pick';
  deck: Card[];
  hand: Card[];
  selected: number[];
  cursor: number;
  charms: string[];
  offers: string[];
  target: number;
  tableScore: number;
  handsLeft: number;
  discardsLeft: number;
  played: Played | null;
  best: number;
  bestKind: string;
  kinds: Set<string>;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function targetFor(index: number, d: DifficultySetting) {
  const base = d === 'easy' ? 170 : d === 'hard' ? 240 : 220;
  return Math.round((base * Math.pow(1.36, index)) / 10) * 10;
}
export const handsFor = (d: DifficultySetting) => (d === 'easy' ? 5 : 4);
export const discardsFor = (d: DifficultySetting) => (d === 'hard' ? 2 : 3);

export const cardPos = (i: number, n: number, raised: boolean) => {
  const gap = Math.min(CARD_W + 4, (W - 24 - CARD_W) / Math.max(1, n - 1));
  const x0 = (W - (gap * (n - 1) + CARD_W)) / 2;
  return { x: x0 + i * gap, y: HAND_Y - (raised ? 18 : 0) };
};
export const offerRect = (k: number) => ({ x: 16 + k * 112, y: OFFER_Y, w: 104, h: 170 });

function draw(s: State) {
  while (s.hand.length < HAND_SIZE && s.deck.length) s.hand.push(s.deck.pop()!);
  s.hand.sort((a, b) => b.rank - a.rank || a.suit - b.suit);
}

function deal(s: State) {
  s.phase = 'play';
  s.deck = newDeck(s.random);
  s.hand = [];
  s.selected = [];
  s.cursor = 0;
  s.target = targetFor(s.levelIndex, s.difficulty);
  s.tableScore = 0;
  s.handsLeft = handsFor(s.difficulty);
  s.discardsLeft = discardsFor(s.difficulty);
  s.played = null;
  draw(s);
  s.banner = `Table ${s.levelIndex + 1}: ${s.target.toLocaleString()}`;
  s.bannerT = 1;
}

function offer(s: State) {
  const pool = CHARMS.map((c) => c.id).filter((id) => !s.charms.includes(id));
  const offers: string[] = [];
  while (offers.length < 3 && pool.length) offers.push(pool.splice(Math.floor(s.random() * pool.length), 1)[0]);
  s.offers = offers;
  s.phase = 'pick';
}

export function loadLevel(s: State) {
  offer(s);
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
    charms: [],
    offers: [],
    best: 0,
    bestKind: '',
    kinds: new Set<string>(),
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  // A later start gets one charm for each table skipped, picked at random.
  for (let k = 0; k < Math.min(start, MAX_CHARMS - 1); k++) {
    const pool = CHARMS.filter((c) => !s.charms.includes(c.id));
    s.charms.push(pool[Math.floor(random() * pool.length)].id);
  }
  offer(s);
  return s;
}

/** Take one of the offered charms; when full it replaces the oldest. */
export function pick(s: State, k: number): boolean {
  if (s.phase !== 'pick' || !s.offers[k]) return false;
  if (s.charms.length >= MAX_CHARMS) s.charms.shift();
  s.charms.push(s.offers[k]);
  s.offers = [];
  s.events.push('powerup');
  deal(s);
  return true;
}

export function toggle(s: State, i: number) {
  if (s.phase !== 'play' || i < 0 || i >= s.hand.length) return;
  const at = s.selected.indexOf(i);
  if (at >= 0) s.selected.splice(at, 1);
  else if (s.selected.length < 5) s.selected.push(i);
  else {
    s.events.push('blip');
    return;
  }
  s.events.push('card');
}

export function preview(s: State) {
  if (!s.selected.length) return null;
  return scoreHand(s.selected.map((i) => s.hand[i]), s.charms, { lastHand: s.handsLeft === 1, discardsLeft: s.discardsLeft });
}

function removeSelected(s: State): Card[] {
  const out = s.selected.map((i) => s.hand[i]);
  s.hand = s.hand.filter((_, i) => !s.selected.includes(i));
  s.selected = [];
  s.cursor = Math.min(s.cursor, Math.max(0, s.hand.length - 1));
  return out;
}

export function play(s: State): boolean {
  if (s.phase !== 'play' || !s.selected.length || s.handsLeft <= 0 || s.played) return false;
  const result = preview(s)!;
  const cards = removeSelected(s);
  s.handsLeft--;
  s.played = { cards, kind: result.kind, chips: result.chips, mult: result.mult, total: result.total, t: 1.1 };
  s.tableScore += result.total;
  s.score += result.total;
  s.kinds.add(result.kind);
  if (result.total > s.best) {
    s.best = result.total;
    s.bestKind = result.kind;
  }
  s.events.push(result.total >= s.target / 2 ? 'success' : 'coin');
  burst(s.sparks, W / 2, 230, '#fde047', 10 + Math.min(20, Math.floor(result.total / 200)), 180, s.random);
  draw(s);
  return true;
}

export function discard(s: State): boolean {
  if (s.phase !== 'play' || !s.selected.length || s.discardsLeft <= 0 || s.played) return false;
  removeSelected(s);
  s.discardsLeft--;
  s.events.push('whoosh');
  draw(s);
  return true;
}

function settle(s: State) {
  if (s.tableScore >= s.target) {
    s.score += 50 * s.handsLeft;
    nextLevel(s, LEVEL_COUNT, loadLevel);
  } else if (s.handsLeft <= 0) loseRun(s, 'Out of hands');
}

const inside = (r: { x: number; y: number; w: number; h: number }, x: number, y: number) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 200);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  if (s.played) {
    s.played.t -= dt;
    if (input.pointer.pressed || input.pressed.has('action')) s.played.t = Math.min(s.played.t, 0.05);
    if (s.played.t <= 0) {
      s.played = null;
      settle(s);
    }
    return;
  }
  const p = input.pointer;
  if (s.phase === 'pick') {
    if (p.pressed) for (let k = 0; k < 3; k++) if (inside(offerRect(k), p.x, p.y)) pick(s, k);
    if (input.pressed.has('left')) s.cursor = (s.cursor + 2) % 3;
    if (input.pressed.has('right')) s.cursor = (s.cursor + 1) % 3;
    if (input.pressed.has('action')) pick(s, s.cursor % 3);
    return;
  }
  if (p.pressed) {
    if (inside(PLAY_BTN, p.x, p.y)) {
      if (!play(s)) s.events.push('blip');
    } else if (inside(DISCARD_BTN, p.x, p.y)) {
      if (!discard(s)) s.events.push('blip');
    } else {
      for (let i = s.hand.length - 1; i >= 0; i--) {
        const c = cardPos(i, s.hand.length, s.selected.includes(i));
        if (p.x >= c.x && p.x <= c.x + CARD_W && p.y >= c.y && p.y <= c.y + CARD_H) {
          toggle(s, i);
          break;
        }
      }
    }
  }
  if (input.pressed.has('left')) s.cursor = (s.cursor + s.hand.length - 1) % s.hand.length;
  if (input.pressed.has('right')) s.cursor = (s.cursor + 1) % s.hand.length;
  if (input.pressed.has('up') || input.pressed.has('down')) toggle(s, s.cursor);
  if (input.pressed.has('action') && !play(s)) s.events.push('blip');
  if (input.pressed.has('action2') && !discard(s)) s.events.push('blip');
}
