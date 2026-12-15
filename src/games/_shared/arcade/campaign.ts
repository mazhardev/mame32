import { reportProgress } from '@/achievements/AchievementService';
import type { DifficultySetting } from '@/types';
import type { HudItem } from '@/components/game/GameHud';
import type { Action, ArcadeSpec, BaseState, Input, TouchLayout } from './kit';
import { emptyInput } from './kit';

/** State every level-by-level arcade game shares. */
export interface LevelState extends BaseState {
  difficulty: DifficultySetting;
  levelIndex: number;
  /** Furthest level reached this run (for CampaignGame). */
  reached: number;
  cleared: number;
  won: boolean;
  cause: string;
}

export interface CampaignOptions<S extends LevelState> {
  id: string;
  width: number;
  height: number;
  levels: number;
  /** What one level is called: Level, Room, Stage… */
  unit: string;
  create: (difficulty: DifficultySetting, random: () => number, start: number) => S;
  update: (s: S, dt: number, input: Input, random: () => number) => void;
  render: (ctx: CanvasRenderingContext2D, s: S) => void;
  /** HUD items shown after the level counter. */
  hud?: (s: S) => HudItem[];
  winTitle: string;
  winMessage?: string;
  details?: (s: S) => { label: string; value: string }[];
  /** Achievement progress by key; the game id is added in front. */
  progress?: (s: S) => Record<string, number>;
  touch?: TouchLayout;
  keys?: Record<string, Action>;
  customKeys?: string[];
  startHint: string;
}

/** Builds the spec for CampaignGame, plus its start points and label. */
export function campaign<S extends LevelState>(o: CampaignOptions<S>) {
  const makeSpec = (start: () => number): ArcadeSpec<S> => ({
    width: o.width,
    height: o.height,
    create: (difficulty, random) => o.create(difficulty, random, start()),
    update: o.update,
    render: o.render,
    hud: (s) => [{ label: o.unit, value: `${s.levelIndex + 1}/${o.levels}` }, ...(o.hud ? o.hud(s) : [])],
    result: (s) => ({
      won: s.won,
      lost: !s.won,
      score: Math.floor(s.score),
      title: s.won ? o.winTitle : s.cause || 'Game over',
      message: s.won ? (o.winMessage ?? `You cleared all ${o.levels} ${o.unit.toLowerCase()}s.`) : `You reached ${o.unit.toLowerCase()} ${s.levelIndex + 1}.`,
      details: [{ label: `${o.unit}s cleared`, value: String(s.cleared) }, ...(o.details ? o.details(s) : [])],
    }),
    onEnd: (s) => {
      if (s.cleared > 0) void reportProgress(`${o.id}.first`, 1);
      if (s.won) void reportProgress(`${o.id}.all`, 1);
      if (s.won && s.difficulty === 'hard') void reportProgress(`${o.id}.hard`, 1);
      const extra = o.progress ? o.progress(s) : {};
      for (const [key, value] of Object.entries(extra)) if (value > 0) void reportProgress(`${o.id}.${key}`, value);
    },
    touch: o.touch ?? { pad: 'none', buttons: [] },
    keys: o.keys,
    customKeys: o.customKeys,
    pointerStarts: true,
    startHint: o.startHint,
  });
  const third = Math.max(1, Math.floor(o.levels / 3));
  const starts = [0, third, third * 2].map((index) => ({ index, label: `${o.unit} ${index + 1}` }));
  const describe = (reached: number) => `${o.unit} ${reached + 1} reached`;
  return { makeSpec, starts, describe };
}

/** Moves a level game on after a cleared level; ends the run after the last. */
export function nextLevel<S extends LevelState>(s: S, levels: number, load: (s: S) => void) {
  s.cleared++;
  s.events.push('levelComplete');
  if (s.levelIndex >= levels - 1) {
    s.won = true;
    s.over = true;
    s.events.push('success');
    return;
  }
  s.levelIndex++;
  s.reached = Math.max(s.reached, s.levelIndex);
  load(s);
}

/** Ends a run as lost with a reason. */
export function loseRun(s: LevelState, cause: string) {
  if (s.over) return;
  s.over = true;
  s.cause = cause;
  s.events.push('gameOver');
}

/** Test helper: an input with a tap at a point. */
export function tapAt(x: number, y: number): Input {
  const input = emptyInput();
  input.pointer = { x, y, down: true, pressed: true, released: false, active: true };
  return input;
}

/** Test helper: run fixed steps with an input chosen each step. */
export function runSteps<S extends BaseState>(
  update: (s: S, dt: number, input: Input, random: () => number) => void,
  s: S,
  seconds: number,
  input: (s: S) => Input = () => emptyInput(),
  random: () => number = Math.random,
  dt = 1 / 30,
) {
  for (let t = 0; t < seconds && !s.over; t += dt) {
    s.time += dt;
    update(s, dt, input(s), random);
    s.events.length = 0;
  }
}
