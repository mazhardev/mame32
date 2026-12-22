import type { DifficultySetting } from '@/types';
import { baseState } from '../_shared/arcade/kit';
import type { BaseState, Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';

export const W = 360;
export const H = 600;
/** Top of every pillar. */
export const TOP = 420;
/** Where the hero's pillar edge sits on screen after the camera scrolls. */
export const ANCHOR = 96;
export const HERO_W = 22;
/** Half width of the bullseye in the middle of each pillar. */
export const PERFECT = 5;
const WALK_SPEED = 230;
const TURN_TIME = 0.3;

export interface Pillar {
  x: number;
  w: number;
}

export type Phase = 'wait' | 'grow' | 'turn' | 'walk' | 'scroll' | 'fall';

export interface State extends BaseState {
  difficulty: DifficultySetting;
  random: () => number;
  pillars: Pillar[];
  /** Index of the pillar the hero stands on. */
  at: number;
  phase: Phase;
  heroX: number;
  heroY: number;
  heroVy: number;
  /** Where the walk stops, and whether it ends on the next pillar. */
  walkTo: number;
  safe: boolean;
  stickLen: number;
  /** 0 = standing up, 90 = flat across the gap, 180 = fallen down. */
  stickAngle: number;
  cam: number;
  camTo: number;
  crossed: number;
  streak: number;
  bestStreak: number;
  perfects: number;
  banner: string;
  bannerT: number;
  sparks: Spark[];
  /** Test and demo helper: hold the stick to the right length by itself. */
  autoPlay?: boolean;
  /** Autopilot error in pixels (tests use it to check misses). */
  autoError?: number;
}

const GROW = { easy: 250, normal: 310, hard: 380 } as const;
const WIDTH = { easy: [52, 104], normal: [36, 86], hard: [24, 66] } as const;

export const growSpeed = (s: Pick<State, 'difficulty' | 'crossed'>) => GROW[s.difficulty] + Math.min(120, s.crossed * 3);

/** A new pillar after `prev`, always fully on screen once the camera has scrolled. */
export function nextPillar(prev: Pillar, crossed: number, d: DifficultySetting, random: () => number): Pillar {
  const [lo, hi] = WIDTH[d];
  const shrink = Math.min(0.45, crossed * 0.012);
  const w = Math.round(lo + (hi - lo) * (1 - shrink) * random());
  const minGap = 34;
  const maxGap = W - 12 - ANCHOR - w;
  const gap = Math.round(minGap + (maxGap - minGap) * (0.25 + 0.75 * random()));
  return { x: prev.x + prev.w + gap, w };
}

export function create(difficulty: DifficultySetting, random: () => number): State {
  const first = { x: ANCHOR - 80, w: 80 };
  const s: State = {
    ...baseState(),
    difficulty,
    random,
    pillars: [first],
    at: 0,
    phase: 'wait',
    heroX: first.x + first.w - HERO_W / 2 - 3,
    heroY: 0,
    heroVy: 0,
    walkTo: 0,
    safe: false,
    stickLen: 0,
    stickAngle: 0,
    cam: 0,
    camTo: 0,
    crossed: 0,
    streak: 0,
    bestStreak: 0,
    perfects: 0,
    banner: '',
    bannerT: 0,
    sparks: [],
  };
  s.pillars.push(nextPillar(first, 0, difficulty, random));
  return s;
}

export const stickBase = (s: State) => s.pillars[s.at].x + s.pillars[s.at].w;

/** Where the stick tip lands and what it hits once it lies flat. */
export function landing(s: State): { tip: number; hit: boolean; perfect: boolean } {
  const next = s.pillars[s.at + 1];
  const tip = stickBase(s) + s.stickLen;
  const hit = tip >= next.x && tip <= next.x + next.w;
  const perfect = hit && Math.abs(tip - (next.x + next.w / 2)) <= PERFECT;
  return { tip, hit, perfect };
}

/** Lays the stick down and decides where the hero walks. */
export function drop(s: State) {
  s.phase = 'turn';
  s.events.push('click');
}

function settle(s: State) {
  const { tip, hit, perfect } = landing(s);
  const next = s.pillars[s.at + 1];
  s.safe = hit;
  s.walkTo = hit ? next.x + next.w - HERO_W / 2 - 3 : tip + HERO_W / 2;
  s.phase = 'walk';
  if (!hit) return;
  s.crossed++;
  s.score++;
  if (perfect) {
    s.streak = Math.min(s.streak + 1, 9);
    s.bestStreak = Math.max(s.bestStreak, s.streak);
    s.perfects++;
    s.score += s.streak;
    s.banner = s.streak > 1 ? `Perfect ×${s.streak}! +${s.streak + 1}` : 'Perfect! +2';
    s.bannerT = 1;
    s.events.push('success');
    burst(s.sparks, next.x + next.w / 2, TOP, '#fde047', 14, 150, s.random);
  } else {
    s.streak = 0;
    s.events.push('coin');
  }
}

/** The length the autopilot aims for: the bullseye, give or take its error. */
export function autoTarget(s: State): number {
  const next = s.pillars[s.at + 1];
  return next.x + next.w / 2 - stickBase(s) + (s.autoError ?? 0);
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 260);
  if (s.bannerT > 0) s.bannerT -= dt;
  const holding = input.held.has('action') || input.pointer.down;
  switch (s.phase) {
    case 'wait': {
      const start = s.autoPlay || input.pressed.has('action') || input.pointer.pressed;
      if (start) {
        s.phase = 'grow';
        s.stickLen = 0;
        s.events.push('blip');
      }
      break;
    }
    case 'grow': {
      const keep = s.autoPlay ? s.stickLen < autoTarget(s) : holding;
      if (!keep) {
        drop(s);
        break;
      }
      s.stickLen = Math.min(H, s.stickLen + growSpeed(s) * dt);
      if (s.autoPlay) s.stickLen = Math.min(s.stickLen, Math.max(0, autoTarget(s)));
      break;
    }
    case 'turn':
      s.stickAngle = Math.min(90, s.stickAngle + (90 * dt) / TURN_TIME);
      if (s.stickAngle >= 90) settle(s);
      break;
    case 'walk':
      s.heroX = Math.min(s.walkTo, s.heroX + WALK_SPEED * dt);
      if (s.heroX >= s.walkTo) {
        if (s.safe) {
          s.at++;
          s.pillars.push(nextPillar(s.pillars[s.pillars.length - 1], s.crossed, s.difficulty, s.random));
          if (s.pillars.length > 6) {
            s.pillars.shift();
            s.at--;
          }
          s.camTo = stickBase(s) - ANCHOR;
          s.phase = 'scroll';
        } else {
          s.phase = 'fall';
          s.events.push('whoosh');
        }
      }
      break;
    case 'scroll':
      s.cam = Math.min(s.camTo, s.cam + Math.max(260, (s.camTo - s.cam) * 6) * dt);
      if (s.cam >= s.camTo) {
        s.stickLen = 0;
        s.stickAngle = 0;
        s.phase = 'wait';
      }
      break;
    case 'fall':
      s.stickAngle = Math.min(180, s.stickAngle + 300 * dt);
      s.heroVy += 1400 * dt;
      s.heroY += s.heroVy * dt;
      if (s.heroY > H - TOP + 60 && !s.over) {
        s.over = true;
        s.events.push('gameOver');
      }
      break;
  }
}
