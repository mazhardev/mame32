import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';
import { BODY_R, step } from './physics';
import type { Climber } from './physics';
import { STAGES } from './levels';

export const W = 360;
export const H = 600;
export const LEVEL_COUNT = STAGES.length;

export interface State extends LevelState {
  random: () => number;
  c: Climber;
  reach: number;
  wantX: number;
  wantY: number;
  camY: number;
  best: number;
  falls: number;
  bigFall: number;
  peakThisStage: number;
  stageTime: number;
  flagT: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { reach: 92 };
  if (d === 'hard') return { reach: 74 };
  return { reach: 82 };
}

export const stageOf = (s: State) => STAGES[s.levelIndex];

export function loadLevel(s: State) {
  const st = stageOf(s);
  const y = st.height - 20 - BODY_R;
  s.c = { bx: W / 2, by: y, vx: 0, vy: 0, hx: W / 2, hy: y - 40, dx: 0, dy: -40, gripped: false, onGround: true };
  s.wantX = 0;
  s.wantY = -40;
  s.camY = st.height - H;
  s.peakThisStage = y;
  s.stageTime = 0;
  s.flagT = 0;
  s.banner = st.name;
  s.bannerT = 1.2;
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
    reach: tune(difficulty).reach,
    best: 0,
    falls: 0,
    bigFall: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

/** Runs the climber physics for one frame with the pick aimed at want. */
export function climb(s: State, dt: number) {
  const st = stageOf(s);
  const before = s.c.by;
  for (let k = 0; k < 2; k++) step(s.c, st.rects, s.wantX, s.wantY, s.reach, dt / 2);
  if (s.c.by < s.peakThisStage) s.peakThisStage = s.c.by;
  // A long drop counts as a fall.
  const drop = s.c.by - s.peakThisStage;
  if (drop > 250 && s.c.onGround && before < s.c.by + 1) {
    s.falls++;
    s.bigFall = Math.max(s.bigFall, Math.round(drop));
    s.peakThisStage = s.c.by;
    s.events.push('failure');
  }
}

export function atFlag(s: State) {
  const f = stageOf(s).flag;
  return Math.hypot(s.c.bx - f.x, s.c.by - (f.y - BODY_R)) < 40;
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 300);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  const st = stageOf(s);
  if (s.flagT > 0) {
    s.flagT -= dt;
    if (s.flagT <= 0) {
      s.score += 300 + Math.max(0, Math.round(240 - s.stageTime));
      nextLevel(s, LEVEL_COUNT, loadLevel);
    }
    return;
  }
  s.stageTime += dt;
  const p = input.pointer;
  if (p.active && (p.down || p.pressed)) {
    s.wantX = p.x - s.c.bx;
    s.wantY = p.y + s.camY - s.c.by;
  } else {
    // Keyboard: turn the arm with left and right, stretch it with up and down.
    const ang = Math.atan2(s.wantY, s.wantX);
    let len = Math.hypot(s.wantX, s.wantY);
    const turn = (input.held.has('right') ? 1 : 0) - (input.held.has('left') ? 1 : 0);
    const stretch = (input.held.has('up') ? 1 : 0) - (input.held.has('down') ? 1 : 0);
    if (turn || stretch) {
      const a = ang + turn * 4.5 * dt;
      len = clamp(len + stretch * 260 * dt, 26, s.reach);
      s.wantX = Math.cos(a) * len;
      s.wantY = Math.sin(a) * len;
    }
  }
  climb(s, dt);
  const height = Math.round(st.height - 20 - BODY_R - s.c.by);
  s.best = Math.max(s.best, height);
  // Camera keeps the climber a little below the middle.
  const target = clamp(s.c.by - H * 0.55, -40, st.height - H);
  s.camY += (target - s.camY) * Math.min(1, dt * 6);
  if (atFlag(s)) {
    s.flagT = 1.2;
    burst(s.sparks, st.flag.x, st.flag.y - s.camY - 30, '#facc15', 24, 180, s.random);
    s.events.push('levelComplete');
  }
}
