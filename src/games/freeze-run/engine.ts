import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';

export const W = 360;
export const H = 600;
export const LEVEL_COUNT = 10;
export const RUN = 95;
export const TIPTOE = 22;
/** Faster than this while the owl looks and you are seen. */
export const SEEN = 26;
export const START_Y = 540;
export const FINISH_Y = 150;
const GRACE = 0.12;

export type OwlPhase = 'away' | 'warn' | 'look' | 'peek';

export interface Mouse {
  lane: number;
  progress: number;
  v: number;
  caught: boolean;
  done: boolean;
  nerve: number;
  color: string;
}

export interface State extends LevelState {
  random: () => number;
  autoPlay: boolean;
  dist: number;
  progress: number;
  v: number;
  owl: OwlPhase;
  owlT: number;
  lookT: number;
  timeLeft: number;
  hearts: number;
  mice: Mouse[];
  caughtT: number;
  winT: number;
  closeCalls: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { warn: 0.7, hearts: 3, peek: 0, pace: 0.33 };
  if (d === 'hard') return { warn: 0.36, hearts: 1, peek: 0.35, pace: 0.42 };
  return { warn: 0.5, hearts: 2, peek: 0.15, pace: 0.38 };
}

export function distFor(index: number) {
  return 500 + index * 110;
}

function setOwl(s: State, phase: OwlPhase) {
  s.owl = phase;
  const lv = s.levelIndex;
  if (phase === 'away') s.owlT = Math.max(0.9, 1.4 + s.random() * 2 - lv * 0.06);
  else if (phase === 'warn') s.owlT = tune(s.difficulty).warn;
  else if (phase === 'peek') s.owlT = 0.5;
  else s.owlT = 1 + s.random() * (1 + lv * 0.08);
  if (phase === 'look') {
    s.lookT = 0;
    s.events.push('blip');
  }
}

export function loadLevel(s: State) {
  s.dist = distFor(s.levelIndex);
  s.progress = 0;
  s.v = 0;
  setOwl(s, 'away');
  s.owlT += 0.6;
  s.timeLeft = Math.round(s.dist / (RUN * tune(s.difficulty).pace));
  s.caughtT = 0;
  s.winT = 0;
  const colors = ['#a8a29e', '#d6d3d1', '#78716c', '#e7e5e4'];
  s.mice = [0, 1, 3, 4].map((lane, k) => ({ lane, progress: 0, v: 0, caught: false, done: false, nerve: 0.1 + s.random() * 0.5 + (s.difficulty === 'hard' ? 0 : 0.1), color: colors[k] }));
  s.banner = `Field ${s.levelIndex + 1}`;
  s.bannerT = 0.9;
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
    closeCalls: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

export function looking(s: State) {
  return s.owl === 'look';
}

/** Screen y for a progress value. */
export function yFor(s: State, progress: number) {
  return START_Y - (progress / s.dist) * (START_Y - FINISH_Y);
}

/** What the autopilot holds: run while the owl looks away, freeze at the first sign of a turn. */
export function autopilot(s: State) {
  return s.owl === 'away' && s.caughtT <= 0;
}

function caught(s: State, why: string) {
  s.hearts--;
  s.caughtT = 1.2;
  s.events.push('failure');
  burst(s.sparks, 180, yFor(s, s.progress), '#f87171', 16, 140, s.random);
  s.banner = why;
  if (s.hearts <= 0) loseRun(s, why === 'Out of time' ? 'The night ran out' : 'The owl spotted you');
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 100);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  if (s.winT > 0) {
    s.winT -= dt;
    if (s.winT <= 0) {
      s.score += 100 + Math.round(s.timeLeft) * 5;
      nextLevel(s, LEVEL_COUNT, loadLevel);
    }
    return;
  }
  if (s.caughtT > 0) {
    s.caughtT -= dt;
    if (s.caughtT <= 0) loadLevel(s);
    return;
  }
  // The owl.
  s.owlT -= dt;
  if (s.owlT <= 0) {
    const peek = tune(s.difficulty).peek;
    if (s.owl === 'away') setOwl(s, s.random() < peek ? 'peek' : 'warn');
    else if (s.owl === 'peek') setOwl(s, 'away');
    else if (s.owl === 'warn') setOwl(s, 'look');
    else setOwl(s, 'away');
  }
  if (s.owl === 'look') s.lookT += dt;
  // You.
  const run = s.autoPlay ? autopilot(s) : input.held.has('up') || input.held.has('action') || input.pointer.down;
  const tip = !s.autoPlay && !run && input.held.has('action2');
  const want = run ? RUN : tip ? TIPTOE : 0;
  if (s.v < want) s.v = Math.min(want, s.v + 600 * dt);
  else s.v = Math.max(want, s.v - 480 * dt);
  s.progress += s.v * dt;
  if (s.owl === 'look' && s.lookT > GRACE && s.v > SEEN) {
    caught(s, 'Spotted!');
    return;
  }
  // The other mice: some brave, some careless.
  for (const m of s.mice) {
    if (m.caught || m.done) continue;
    const go = s.owl === 'away' || (s.owl === 'warn' && s.owlT > tune(s.difficulty).warn * (1 - m.nerve));
    m.v = go ? Math.min(RUN * 0.9, m.v + 500 * dt) : Math.max(0, m.v - 400 * dt);
    m.progress += m.v * dt;
    if (s.owl === 'look' && s.lookT > GRACE && m.v > SEEN) {
      m.caught = true;
      burst(s.sparks, 60 + m.lane * 60, yFor(s, m.progress), '#d6d3d1', 8, 100, s.random);
    }
    if (m.progress >= s.dist) m.done = true;
  }
  s.timeLeft -= dt;
  if (s.progress >= s.dist) {
    s.progress = s.dist;
    s.winT = 1.1;
    s.events.push('success');
    burst(s.sparks, 180, FINISH_Y, '#facc15', 22, 160, s.random);
    if (s.mice.filter((m) => m.caught).length >= 2) s.closeCalls++;
    return;
  }
  if (s.timeLeft <= 0) caught(s, 'Out of time');
}
