import type { DifficultySetting } from '@/types';
import type { NoteName } from '@/services/audio';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';
import { SONGS } from './songs';

export const W = 360;
export const H = 600;
export const LEVEL_COUNT = SONGS.length;
export const LANES = 4;
export const LANE_W = W / LANES;
export const BEAT_H = 118;
/** Where a tile's bottom sits on its beat; the bright line. */
export const BASE = H - 130;
export const LEAD_IN = 3;
export const KEYS = ['d', 'f', 'j', 'k'];
export const LANE_COLORS = ['#22d3ee', '#a78bfa', '#f472b6', '#facc15'];

export interface Tile {
  lane: number;
  beat: number;
  len: number;
  note: number;
  hit: boolean;
  missed: boolean;
  glow: number;
}

export interface State extends LevelState {
  random: () => number;
  tiles: Tile[];
  pos: number;
  speed: number;
  lives: number;
  livesMax: number;
  combo: number;
  bestCombo: number;
  perfects: number;
  flash: { lane: number; t: number; bad: boolean }[];
  seen: number[];
  endT: number;
  slips: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { lives: 5, tempo: 0.85 };
  if (d === 'hard') return { lives: 2, tempo: 1.12 };
  return { lives: 3, tempo: 1 };
}

export function buildTiles(index: number): Tile[] {
  const tiles: Tile[] = [];
  let beat = 0;
  let lane = 1;
  let prev = -1;
  for (const n of SONGS[index].notes) {
    const [note, len] = Array.isArray(n) ? n : [n, 1];
    if (prev >= 0) lane = (lane + (note > prev ? 1 : note < prev ? 3 : 2)) % LANES;
    tiles.push({ lane, beat, len, note, hit: false, missed: false, glow: 0 });
    beat += len;
    prev = note;
  }
  return tiles;
}

export function loadLevel(s: State) {
  s.tiles = buildTiles(s.levelIndex);
  s.pos = -LEAD_IN;
  s.speed = (SONGS[s.levelIndex].bpm / 60) * tune(s.difficulty).tempo;
  s.combo = 0;
  s.flash = [];
  s.endT = 0;
  s.slips = 0;
  s.banner = SONGS[s.levelIndex].title;
  s.bannerT = 1.1;
}

export function create(difficulty: DifficultySetting, random: () => number, start = 0): State {
  const lives = tune(difficulty).lives;
  const s = {
    ...baseState(),
    difficulty,
    random,
    levelIndex: clamp(start, 0, LEVEL_COUNT - 1),
    reached: Math.max(0, start),
    cleared: 0,
    won: false,
    cause: '',
    lives,
    livesMax: lives,
    bestCombo: 0,
    perfects: 0,
    seen: [],
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

/** Screen y of a tile's bottom edge. */
export function tileBottom(s: State, t: Tile) {
  return BASE - (t.beat - s.pos) * BEAT_H;
}

export function tileTop(s: State, t: Tile) {
  return tileBottom(s, t) - t.len * BEAT_H + 6;
}

function lose(s: State, lane: number) {
  s.lives--;
  s.combo = 0;
  s.slips++;
  s.flash.push({ lane, t: 0.35, bad: true });
  s.events.push('failure');
  if (s.lives <= 0) loseRun(s, 'The song fell apart');
}

/** A tap at a point: hits the lowest waiting tile under it, or counts as a wrong tap. */
export function tapAt(s: State, x: number, y: number) {
  if (s.over || s.bannerT > 0 || s.endT > 0) return;
  const lane = clamp(Math.floor(x / LANE_W), 0, LANES - 1);
  tapLane(s, lane, y);
}

export function tapLane(s: State, lane: number, y?: number) {
  const open = s.tiles.filter((t) => !t.hit && !t.missed && t.lane === lane && tileBottom(s, t) > -20);
  // A key press takes the lowest tile in its lane; a tap must land on (or just around) the tile.
  const pick = open
    .filter((t) => y === undefined || (y >= tileTop(s, t) - 24 && y <= tileBottom(s, t) + 24))
    .sort((a, b) => tileBottom(s, b) - tileBottom(s, a))[0];
  // Only the next few tiles can be played, so mashing far ahead does not work.
  if (!pick || tileBottom(s, pick) < BASE - BEAT_H * 3.2) {
    lose(s, lane);
    return;
  }
  pick.hit = true;
  pick.glow = 0.35;
  s.combo++;
  s.bestCombo = Math.max(s.bestCombo, s.combo);
  const perfect = Math.abs(tileBottom(s, pick) - BASE) < 36;
  if (perfect) s.perfects++;
  s.score += (10 + (perfect ? 5 : 0)) * (1 + Math.floor(s.combo / 10));
  s.events.push(`note${clamp(pick.note, 0, 13)}` as NoteName);
  s.flash.push({ lane, t: 0.2, bad: false });
  burst(s.sparks, lane * LANE_W + LANE_W / 2, clamp(tileBottom(s, pick), 40, H - 20), LANE_COLORS[lane], perfect ? 12 : 6, 140, s.random);
}

/** The autopilot taps each tile as its bottom reaches the line. */
export function autopilot(s: State) {
  for (const t of s.tiles) if (!t.hit && !t.missed && tileBottom(s, t) >= BASE - 6) tapLane(s, t.lane);
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 160);
  for (const f of s.flash) f.t -= dt;
  s.flash = s.flash.filter((f) => f.t > 0);
  for (const t of s.tiles) t.glow = Math.max(0, t.glow - dt);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  if (s.endT > 0) {
    s.endT -= dt;
    if (s.endT <= 0) {
      if (s.slips === 0) s.score += 200;
      nextLevel(s, LEVEL_COUNT, loadLevel);
    }
    return;
  }
  // Taps: new fingers, the mouse, or the lane keys.
  const ids = input.touches.map((t) => t.id);
  for (const t of input.touches) if (!s.seen.includes(t.id)) tapAt(s, t.x, t.y);
  s.seen = ids;
  if (!input.touches.length && input.pointer.pressed) tapAt(s, input.pointer.x, input.pointer.y);
  KEYS.forEach((k, lane) => {
    if (input.keys.has(k)) tapLane(s, lane);
  });
  if (input.pressed.has('left')) tapLane(s, 0);
  if (input.pressed.has('down')) tapLane(s, 1);
  if (input.pressed.has('up')) tapLane(s, 2);
  if (input.pressed.has('right')) tapLane(s, 3);
  if (s.over) return;
  s.pos += s.speed * dt;
  for (const t of s.tiles) {
    if (!t.hit && !t.missed && tileBottom(s, t) > H + 4) {
      t.missed = true;
      lose(s, t.lane);
      if (s.over) return;
    }
  }
  const last = s.tiles[s.tiles.length - 1];
  if (s.tiles.every((t) => t.hit || t.missed) && tileTop(s, last) > BASE - 40) {
    s.endT = 1;
    s.events.push('success');
  }
}
