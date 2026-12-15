import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';
import { ROOMS } from './rooms';
import type { RoomObj } from './rooms';

export const W = 360;
export const H = 600;
export const LEVEL_COUNT = ROOMS.length;
export const ROOM_TOP = 60;
export const ROOM_BOTTOM = 420;
export const INV_Y = 436;
export const HINT_BTN = { x: 230, y: 14, w: 116, h: 34 };
export const WHEEL_W = 56;
export const OPEN_BTN = { x: 70, y: 380, w: 100, h: 46 };
export const CLOSE_BTN = { x: 190, y: 380, w: 100, h: 46 };

export interface Item {
  id: string;
  icon: string;
  name: string;
}

export interface State extends LevelState {
  random: () => number;
  opened: Set<string>;
  revealed: Set<string>;
  inventory: Item[];
  used: Set<string>;
  message: string;
  messageT: number;
  /** Open note or code panel. */
  panel: { kind: 'note'; text: string } | { kind: 'code'; id: string; digits: number[]; shake: number } | null;
  hintsLeft: number;
  hintId: string;
  hintT: number;
  timeLeft: number;
  timed: boolean;
  wrongCodes: number;
  noHintRooms: number;
  usedHintHere: boolean;
  exitT: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { hints: 3, time: 0 };
  if (d === 'hard') return { hints: 0, time: 180 };
  return { hints: 1, time: 300 };
}

export const room = (s: State) => ROOMS[s.levelIndex];
export const visible = (s: State) => room(s).objects.filter((o) => !o.hidden || s.revealed.has(o.id));
export const has = (s: State, id: string) => s.inventory.some((i) => i.id === id);

export function loadLevel(s: State) {
  const t = tune(s.difficulty);
  s.opened = new Set();
  s.revealed = new Set();
  s.inventory = [];
  s.used = new Set();
  s.message = '';
  s.messageT = 0;
  s.panel = null;
  s.hintsLeft = t.hints;
  s.hintId = '';
  s.hintT = 0;
  s.timeLeft = t.time;
  s.timed = t.time > 0;
  s.usedHintHere = false;
  s.exitT = 0;
  s.banner = room(s).name;
  s.bannerT = 1;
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
    wrongCodes: 0,
    noHintRooms: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

function say(s: State, text: string) {
  s.message = text;
  s.messageT = 3;
}

function openObj(s: State, o: RoomObj) {
  s.opened.add(o.id);
  if (o.needs) s.used.add(o.needs);
  for (const g of o.gives ?? []) if (!has(s, g.id)) s.inventory.push({ ...g });
  for (const r of o.reveals ?? []) s.revealed.add(r);
  burst(s.sparks, o.x + o.w / 2, o.y + o.h / 2, '#fde047', 12, 120, s.random);
  if (o.kind === 'door') {
    s.exitT = 1.2;
    s.events.push('levelComplete');
    say(s, 'The door swings open!');
    return;
  }
  s.events.push('success');
  const found = (o.gives ?? []).map((g) => `${g.icon} ${g.name}`).join(', ');
  if (o.note) s.panel = { kind: 'note', text: o.note + (found ? ` You got: ${found}.` : '') };
  else if (found) say(s, `Found: ${found}`);
  else if (o.reveals?.length) say(s, 'Something was hidden underneath!');
  else say(s, 'Opened.');
}

/** What happens when the player taps an object. */
export function interact(s: State, id: string) {
  const o = visible(s).find((v) => v.id === id);
  if (!o || s.exitT > 0) return;
  if (s.hintId === id) s.hintT = 0;
  if (o.kind === 'clue') {
    s.panel = { kind: 'note', text: o.note ?? '' };
    s.events.push('card');
    return;
  }
  if (s.opened.has(o.id)) {
    say(s, `The ${o.label.toLowerCase()} is already open.`);
    return;
  }
  if (o.code) {
    s.panel = { kind: 'code', id: o.id, digits: Array(o.code.length).fill(0), shake: 0 };
    s.events.push('click');
    return;
  }
  if (o.needs && !has(s, o.needs)) {
    say(s, `The ${o.label.toLowerCase()} is locked.`);
    s.events.push('failure');
    return;
  }
  openObj(s, o);
}

export function tryCode(s: State, id: string, code: string): boolean {
  const o = visible(s).find((v) => v.id === id);
  if (!o || !o.code || s.opened.has(id)) return false;
  if (code === o.code) {
    s.panel = null;
    openObj(s, o);
    return true;
  }
  s.wrongCodes++;
  if (s.panel?.kind === 'code') s.panel.shake = 0.4;
  s.events.push('failure');
  say(s, 'Wrong code.');
  return false;
}

/** The next useful thing to tap: drives hints and the test bot. */
export function nextStep(s: State): RoomObj | null {
  const objs = visible(s);
  const ready = (o: RoomObj) => !s.opened.has(o.id) && o.kind !== 'clue' && (!o.needs || has(s, o.needs));
  const nonDoor = objs.find((o) => ready(o) && o.kind !== 'door');
  if (nonDoor) return nonDoor;
  return objs.find((o) => ready(o)) ?? null;
}


export function takeHint(s: State): boolean {
  if (s.hintsLeft <= 0 || s.exitT > 0) return false;
  const o = nextStep(s);
  if (!o) return false;
  s.hintsLeft--;
  s.usedHintHere = true;
  s.hintId = o.id;
  s.hintT = 6;
  s.events.push('powerup');
  // A coded lock's hint also names the clue it comes from.
  if (o.code) say(s, `Try the ${o.label.toLowerCase()}. Its code hides in a clue.`);
  else say(s, `Try the ${o.label.toLowerCase()}.`);
  return true;
}

const inBox = (b: { x: number; y: number; w: number; h: number }, x: number, y: number) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

export function wheelBox(k: number, n: number) {
  const total = n * WHEEL_W + (n - 1) * 10;
  return { x: (W - total) / 2 + k * (WHEEL_W + 10), y: 270, w: WHEEL_W, h: 76 };
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 120);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  if (s.messageT > 0) s.messageT -= dt;
  if (s.hintT > 0) s.hintT -= dt;
  if (s.exitT > 0) {
    s.exitT -= dt;
    if (s.exitT <= 0) {
      s.score += 100 + (s.timed ? Math.round(s.timeLeft) : 60) + s.hintsLeft * 20;
      if (!s.usedHintHere) s.noHintRooms++;
      nextLevel(s, LEVEL_COUNT, loadLevel);
    }
    return;
  }
  if (s.timed) {
    s.timeLeft -= dt;
    if (s.timeLeft <= 0) {
      s.timeLeft = 0;
      loseRun(s, 'Time ran out before the door opened');
      return;
    }
  }
  const p = input.pointer;
  if (s.panel) {
    if (s.panel.kind === 'code') {
      const panel = s.panel;
      panel.shake = Math.max(0, panel.shake - dt);
      if (!p.pressed) return;
      for (let k = 0; k < panel.digits.length; k++) {
        const b = wheelBox(k, panel.digits.length);
        if (inBox(b, p.x, p.y)) {
          panel.digits[k] = (panel.digits[k] + (p.y < b.y + b.h / 2 ? 1 : 9)) % 10;
          s.events.push('tick');
          return;
        }
      }
      if (inBox(OPEN_BTN, p.x, p.y)) tryCode(s, panel.id, panel.digits.join(''));
      else if (inBox(CLOSE_BTN, p.x, p.y)) s.panel = null;
    } else if (p.pressed) {
      s.panel = null;
    }
    return;
  }
  if (!p.pressed) return;
  if (inBox(HINT_BTN, p.x, p.y)) {
    takeHint(s);
    return;
  }
  const objs = visible(s);
  for (let k = objs.length - 1; k >= 0; k--) {
    if (inBox(objs[k], p.x, p.y)) {
      interact(s, objs[k].id);
      return;
    }
  }
}
