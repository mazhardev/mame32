import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { BaseState, Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { PUZZLES } from './puzzles';
import type { Obj, Result, Scene } from './puzzles';

/**
 * Brain Twist: twenty trick puzzles. Things on screen can be tapped or
 * dragged, and so can the words of the question. Wrong answers count as
 * mistakes; hints are limited on harder settings.
 */

export const W = 420;
export const H = 600;
export const Q_TOP = 46;
export const Q_SIZE = 20;
export const Q_LINE = 28;
export const LEVEL_COUNT = PUZZLES.length;
export const HINT_BTN = { x: W - 70, y: H - 46, w: 120, h: 40 };

export const LIMITS: Record<DifficultySetting, { mistakes: number; hints: number }> = {
  easy: { mistakes: Infinity, hints: Infinity },
  normal: { mistakes: 15, hints: 5 },
  hard: { mistakes: 6, hints: 2 },
};

export interface State extends BaseState {
  difficulty: DifficultySetting;
  levelIndex: number;
  reached: number;
  scene: Scene;
  /** Word objects of the question (ids "w:word"), laid out on screen. */
  words: Obj[];
  dragId: string | null;
  dragDX: number;
  dragDY: number;
  downX: number;
  downY: number;
  phase: 'play' | 'solved' | 'lost';
  phaseT: number;
  mistakes: number;
  levelMistakes: number;
  hintsLeft: number;
  hintsUsed: number;
  showHint: boolean;
  shakeT: number;
  solved: number;
  firstTry: number;
  won: boolean;
  sparks: Spark[];
}

/** Rough width of a text at a font size (emoji are about square). */
export function textWidth(text: string, size: number): number {
  let w = 0;
  for (const ch of text) w += /[←-⯿\u{1f000}-\u{1faff}]/u.test(ch) ? size * 1.1 : size * 0.58;
  return w;
}

export function bounds(o: Obj) {
  const w = o.w ?? Math.max(o.size, textWidth(o.text, o.size));
  const h = o.h ?? o.size * 1.1;
  return { x: o.x - w / 2, y: o.y - h / 2, w, h };
}

export function layoutWords(q: string, block: boolean): Obj[] {
  if (block) {
    const lines = wrap(q);
    const w = Math.max(...lines.map((l) => textWidth(l, Q_SIZE))) + 30;
    return [{ id: 'question', text: q, x: W / 2, y: Q_TOP + ((lines.length - 1) * Q_LINE) / 2, size: Q_SIZE, w, h: lines.length * Q_LINE + 20, drag: true, box: true, bg: '#fef3c7' }];
  }
  const out: Obj[] = [];
  wrap(q).forEach((line, li) => {
    const parts = line.split(' ');
    const total = textWidth(line, Q_SIZE);
    let x = W / 2 - total / 2;
    for (const p of parts) {
      const w = textWidth(p, Q_SIZE);
      const word = p.toLowerCase().replace(/[^a-z0-9]/g, '');
      out.push({ id: `w:${word}`, text: p, x: x + w / 2, y: Q_TOP + li * Q_LINE, size: Q_SIZE });
      x += w + textWidth(' ', Q_SIZE);
    }
  });
  return out;
}

export function wrap(q: string, max = W - 40): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const word of q.split(' ')) {
    const next = cur ? `${cur} ${word}` : word;
    if (textWidth(next, Q_SIZE) > max && cur) {
      lines.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

export function loadPuzzle(s: State) {
  const p = PUZZLES[s.levelIndex];
  s.scene = { objs: p.objs(), marks: {} };
  s.words = layoutWords(p.q, !!p.dragQuestion);
  s.dragId = null;
  s.phase = 'play';
  s.phaseT = 0;
  s.levelMistakes = 0;
  s.showHint = false;
}

export function create(difficulty: DifficultySetting, _random: () => number, start = 0): State {
  const s = {
    ...baseState(),
    difficulty,
    levelIndex: clamp(start, 0, LEVEL_COUNT - 1),
    reached: Math.max(0, start),
    mistakes: 0,
    hintsLeft: LIMITS[difficulty].hints,
    hintsUsed: 0,
    shakeT: 0,
    solved: 0,
    firstTry: 0,
    won: false,
    sparks: [],
  } as unknown as State;
  loadPuzzle(s);
  return s;
}

/** The top-most thing under a point: puzzle objects first, then words. */
export function hit(s: State, x: number, y: number): Obj | null {
  const all = [...s.words, ...s.scene.objs];
  // The question block is on top of everything when it can be dragged.
  const order = PUZZLES[s.levelIndex].dragQuestion ? [...s.scene.objs, ...s.words] : all;
  for (let i = order.length - 1; i >= 0; i--) {
    const b = bounds(order[i]);
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return order[i];
  }
  return null;
}

function find(s: State, id: string): Obj | undefined {
  return s.scene.objs.find((o) => o.id === id) ?? s.words.find((o) => o.id === id);
}

function apply(s: State, r: Result) {
  if (r === 'win') {
    s.phase = 'solved';
    s.phaseT = 1.3;
    s.solved++;
    if (s.levelMistakes === 0) s.firstTry++;
    s.score += Math.max(20, 100 - s.levelMistakes * 20) + (s.showHint ? 0 : 20);
    s.events.push('success');
    burst(s.sparks, W / 2, H / 2, '#facc15', 30, 220);
  } else if (r === 'wrong') {
    s.mistakes++;
    s.levelMistakes++;
    s.shakeT = 0.4;
    s.events.push('failure');
    if (s.mistakes >= LIMITS[s.difficulty].mistakes) {
      s.phase = 'lost';
      s.phaseT = 1.2;
    }
  }
}

/** Taps an object by id, as the player would. */
export function tap(s: State, id: string) {
  const p = PUZZLES[s.levelIndex];
  s.events.push('click');
  apply(s, p.onTap?.(id, s.scene));
}

/** Drops a dragged object at a spot, as the player would. */
export function dropAt(s: State, id: string, x: number, y: number) {
  const o = find(s, id);
  if (!o) return;
  o.x = clamp(x, 10, W - 10);
  o.y = clamp(y, 10, H - 10);
  apply(s, PUZZLES[s.levelIndex].onDrop?.(id, s.scene));
}

export function takeHint(s: State): boolean {
  if (s.showHint || s.hintsLeft <= 0) return false;
  s.showHint = true;
  s.hintsLeft--;
  s.hintsUsed++;
  s.events.push('blip');
  return true;
}

export function update(s: State, dt: number, input: Input) {
  if (s.over) return;
  updateSparks(s.sparks, dt, 300);
  s.shakeT = Math.max(0, s.shakeT - dt);
  if (s.phase !== 'play') {
    s.phaseT -= dt;
    if (s.phaseT > 0) return;
    if (s.phase === 'lost') {
      s.over = true;
      s.events.push('gameOver');
      return;
    }
    if (s.levelIndex >= LEVEL_COUNT - 1) {
      s.won = true;
      s.over = true;
      s.events.push('levelComplete');
      return;
    }
    s.levelIndex++;
    s.reached = Math.max(s.reached, s.levelIndex);
    loadPuzzle(s);
    return;
  }
  if (input.pressed.has('action2')) takeHint(s);

  const p = input.pointer;
  if (p.pressed) {
    const b = HINT_BTN;
    if (Math.abs(p.x - b.x) < b.w / 2 && Math.abs(p.y - b.y) < b.h / 2) {
      takeHint(s);
      return;
    }
    const o = hit(s, p.x, p.y);
    s.downX = p.x;
    s.downY = p.y;
    s.dragId = o ? o.id : null;
    if (o) {
      s.dragDX = o.x - p.x;
      s.dragDY = o.y - p.y;
    }
  }
  if (s.dragId && p.down) {
    const o = find(s, s.dragId);
    if (o?.drag) {
      o.x = clamp(p.x + s.dragDX, 10, W - 10);
      o.y = clamp(p.y + s.dragDY, 10, H - 10);
    }
  }
  if (s.dragId && p.released) {
    const id = s.dragId;
    s.dragId = null;
    const o = find(s, id);
    const moved = Math.hypot(p.x - s.downX, p.y - s.downY);
    if (o && moved < 10) tap(s, id);
    else if (o?.drag) dropAt(s, id, o.x, o.y);
  }
}
