import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';

export const W = 480;
export const H = 300;
export const LEVEL_COUNT = 10;
/** The flag has to cross this far to one side to win the round. */
export const LINE = 90;
const TAP = 14;
const HEAVE = 95;
const DAMP = 3;
/** Taps closer together than this do not add more pull. */
const MIN_GAP = 0.075;
const CUE_OPEN = 0.42;
const ROUND_TIME = 25;
export const ONE_BTN = { x: 90, y: 110, w: 300, h: 56 };
export const TWO_BTN = { x: 90, y: 182, w: 300, h: 56 };

export type Mode = 'pick' | 'cpu' | 'duo';

export interface Team {
  lastTap: number;
  taps: number;
  heaved: boolean;
  lean: number;
}

export interface Rival {
  name: string;
  color: string;
  /** Taps a second at Normal. */
  rate: number;
  /** Chance of catching each heave call. */
  heave: number;
}

export const RIVALS: Rival[] = [
  { name: 'Sleepy Sloths', color: '#a3a3a3', rate: 4.2, heave: 0.3 },
  { name: 'Garden Gnomes', color: '#22c55e', rate: 4.8, heave: 0.35 },
  { name: 'Pancake Club', color: '#f59e0b', rate: 5.3, heave: 0.4 },
  { name: 'Harbour Crew', color: '#0ea5e9', rate: 5.7, heave: 0.45 },
  { name: 'Farm Hands', color: '#a16207', rate: 6.1, heave: 0.5 },
  { name: 'Mountain Goats', color: '#78716c', rate: 6.5, heave: 0.55 },
  { name: 'Iron Grips', color: '#475569', rate: 6.9, heave: 0.6 },
  { name: 'Thunder Mums', color: '#c026d3', rate: 7.2, heave: 0.65 },
  { name: 'Village Giants', color: '#b91c1c', rate: 7.5, heave: 0.7 },
  { name: 'The Unbreakables', color: '#111827', rate: 7.8, heave: 0.75 },
];

export interface State extends LevelState {
  random: () => number;
  autoPlay: boolean;
  mode: Mode;
  /** Flag position: below 0 is toward blue (left), above 0 toward red (right). */
  x: number;
  v: number;
  t: number;
  blue: Team;
  red: Team;
  /** Time until the next HEAVE call; while open counts the window down. */
  cueT: number;
  cueOpen: number;
  botT: number;
  botHeaveT: number;
  roundT: number;
  rounds: [number, number];
  tally: [number, number];
  hearts: number;
  pauseT: number;
  roundsWon: number;
  heaves: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { hearts: 3, skill: 0.85 };
  if (d === 'hard') return { hearts: 2, skill: 1.08 };
  return { hearts: 3, skill: 1 };
}

export function rival(s: State) {
  return RIVALS[s.levelIndex];
}

const team = (): Team => ({ lastTap: -1, taps: 0, heaved: false, lean: 0 });

function nextCue(s: State) {
  s.cueT = 2.4 + s.random() * 1.8;
  s.cueOpen = 0;
}

export function startRound(s: State) {
  s.x = 0;
  s.v = 0;
  s.blue = team();
  s.red = team();
  s.roundT = 0;
  s.pauseT = 0.9;
  s.botT = 0.3;
  nextCue(s);
}

export function loadLevel(s: State) {
  s.rounds = [0, 0];
  startRound(s);
  if (s.mode === 'cpu') {
    s.banner = `Match ${s.levelIndex + 1}: ${rival(s).name}`;
    s.bannerT = 1.2;
  }
}

export function create(difficulty: DifficultySetting, random: () => number, start = 0): State {
  const s = {
    ...baseState(),
    difficulty,
    random,
    autoPlay: false,
    mode: 'pick',
    levelIndex: clamp(start, 0, LEVEL_COUNT - 1),
    reached: Math.max(0, start),
    cleared: 0,
    won: false,
    cause: '',
    t: 0,
    hearts: tune(difficulty).hearts,
    tally: [0, 0],
    botHeaveT: -1,
    roundsWon: 0,
    heaves: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

export function pickMode(s: State, mode: 'cpu' | 'duo') {
  s.mode = mode;
  loadLevel(s);
  if (mode === 'duo') {
    s.banner = 'Blue: A or left side · Red: L or right side';
    s.bannerT = 1.6;
  }
}

/** One tap from a side. dir is -1 for blue (pulls left), +1 for red. */
export function tap(s: State, side: Team, dir: -1 | 1) {
  if (s.t - side.lastTap < MIN_GAP) return;
  side.lastTap = s.t;
  side.taps++;
  side.lean = 1;
  if (s.cueOpen > 0 && !side.heaved) {
    side.heaved = true;
    s.v += dir * HEAVE;
    if (side === s.blue && s.mode === 'cpu') s.heaves++;
    if (side === s.blue || s.mode === 'duo') s.events.push('powerup');
    burst(s.sparks, W / 2 + s.x, 150, dir < 0 ? '#60a5fa' : '#f87171', 10, 120, s.random);
    return;
  }
  s.v += dir * TAP;
  if (side === s.blue || s.mode === 'duo') s.events.push('tick');
}

function endRound(s: State, winner: 0 | 1) {
  s.rounds[winner]++;
  const duo = s.mode === 'duo';
  if (winner === 0 && !duo) {
    s.roundsWon++;
    s.score += 60;
  }
  s.events.push(winner === 0 || duo ? 'success' : 'failure');
  s.banner = duo ? `${winner === 0 ? 'Blue' : 'Red'} wins the round` : winner === 0 ? 'Round to you!' : `${rival(s).name} take the round`;
  s.bannerT = 1;
  if (s.rounds[winner] < 2) {
    startRound(s);
    return;
  }
  if (duo) {
    s.tally[winner]++;
    s.banner = `${winner === 0 ? 'Blue' : 'Red'} wins the match! ${s.tally[0]}-${s.tally[1]}`;
    s.bannerT = 1.6;
    s.rounds = [0, 0];
    startRound(s);
    return;
  }
  if (winner === 0) {
    s.score += 150 + s.hearts * 20;
    nextLevel(s, LEVEL_COUNT, loadLevel);
    return;
  }
  s.hearts--;
  if (s.hearts <= 0) {
    loseRun(s, `${rival(s).name} pulled you over`);
    return;
  }
  loadLevel(s);
  s.banner = 'Lost the match, try again';
}

function inside(b: { x: number; y: number; w: number; h: number }, x: number, y: number) {
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 200);
  if (s.over) return;
  if (s.mode === 'pick') {
    if (s.autoPlay || input.keys.has('1') || (input.pointer.pressed && inside(ONE_BTN, input.pointer.x, input.pointer.y))) pickMode(s, 'cpu');
    else if (input.keys.has('2') || (input.pointer.pressed && inside(TWO_BTN, input.pointer.x, input.pointer.y))) pickMode(s, 'duo');
    return;
  }
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  s.t += dt;
  s.blue.lean = Math.max(0, s.blue.lean - dt * 5);
  s.red.lean = Math.max(0, s.red.lean - dt * 5);
  if (s.pauseT > 0) {
    s.pauseT -= dt;
    return;
  }
  const duo = s.mode === 'duo';
  let b1 = input.keys.has('a') || input.pressed.has('action') || input.pressed.has('left');
  let b2 = input.keys.has('l') || input.pressed.has('action2') || input.pressed.has('right');
  if (input.pointer.pressed) {
    if (!duo || input.pointer.x < W / 2) b1 = true;
    else b2 = true;
  }
  if (!duo) b1 = b1 || b2;
  // HEAVE calls: a short window where one tap counts for a lot.
  if (s.cueOpen > 0) {
    s.cueOpen -= dt;
    if (s.cueOpen <= 0) nextCue(s);
  } else {
    s.cueT -= dt;
    if (s.cueT <= 0) {
      s.cueOpen = CUE_OPEN;
      s.blue.heaved = false;
      s.red.heaved = false;
      s.events.push('blip');
      const r = rival(s);
      const skill = tune(s.difficulty).skill;
      s.botHeaveT = s.random() < r.heave * skill ? 0.12 + s.random() * 0.25 : -1;
    }
  }
  if (s.autoPlay) {
    // Steady nine taps a second and every heave call.
    b1 = s.t - s.blue.lastTap >= 1 / 9 || (s.cueOpen > 0 && !s.blue.heaved && s.t - s.blue.lastTap >= MIN_GAP);
  }
  if (b1) tap(s, s.blue, -1);
  if (duo) {
    if (b2) tap(s, s.red, 1);
  } else {
    const r = rival(s);
    const skill = tune(s.difficulty).skill;
    if (s.cueOpen > 0 && s.botHeaveT >= 0) {
      s.botHeaveT -= dt;
      if (s.botHeaveT < 0) tap(s, s.red, 1);
    }
    s.botT -= dt;
    if (s.botT <= 0) {
      tap(s, s.red, 1);
      const rate = r.rate * skill;
      s.botT = (1 / rate) * (0.7 + s.random() * 0.6);
    }
  }
  s.v *= Math.exp(-DAMP * dt);
  s.x += s.v * dt;
  s.roundT += dt;
  if (s.x <= -LINE) endRound(s, 0);
  else if (s.x >= LINE) endRound(s, 1);
  else if (s.roundT >= ROUND_TIME) endRound(s, s.x <= 0 ? 0 : 1);
}
