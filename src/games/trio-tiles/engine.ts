import type { DifficultySetting } from '@/types';
import { createRng } from '@/utils/random';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';

export const W = 360;
export const H = 600;
export const TW = 46;
export const TH = 52;
export const BOARD_X = 18;
export const BOARD_Y = 70;
export const TRAY_Y = 520;
export const LEVEL_COUNT = 15;
export const ICONS = ['🍎', '🥕', '🍇', '🌽', '🍋', '🍄', '🥥', '🍒', '🥦', '🍑', '🌶️', '🍐', '🫐', '🥝'];

export interface Tile {
  /** Grid position in half tiles. */
  gx: number;
  gy: number;
  layer: number;
  icon: number;
  taken: boolean;
}

export interface Flyer {
  x: number;
  y: number;
  tx: number;
  ty: number;
  t: number;
  icon: number;
}

export interface State extends LevelState {
  random: () => number;
  traySize: number;
  tiles: Tile[];
  tray: number[];
  flyers: Flyer[];
  sparks: Spark[];
  trios: number;
  moves: number;
  undoLeft: number;
  lastTaken: number;
  trayPeak: number;
  perfect: number;
  banner: string;
  bannerT: number;
}

export const traySizeFor = (d: DifficultySetting) => (d === 'easy' ? 8 : d === 'hard' ? 6 : 7);
export const tileRect = (t: Tile) => ({ x: BOARD_X + (t.gx * TW) / 2, y: BOARD_Y + (t.gy * TH) / 2 - t.layer * 4, w: TW, h: TH });

const overlaps = (a: Tile, b: Tile) => Math.abs(a.gx - b.gx) < 2 && Math.abs(a.gy - b.gy) < 2;

/** A tile is free when no tile on a higher layer lies over it. */
export function free(tiles: Tile[], i: number): boolean {
  const t = tiles[i];
  if (t.taken) return false;
  return !tiles.some((o) => !o.taken && o.layer > t.layer && overlaps(o, t));
}

export function buildLevel(index: number, variant: number): Tile[] {
  const random = createRng(`trio-tiles-${index}-${variant}`).next;
  const layers = Math.min(2 + Math.floor(index / 3), 6);
  const nIcons = Math.min(5 + index, ICONS.length);
  const spots: { gx: number; gy: number; layer: number }[] = [];
  for (let layer = 0; layer < layers; layer++) {
    const odd = layer % 2;
    const cols = 7 - odd;
    const rows = 8 - odd;
    const keep = 0.75 - layer * 0.08;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (random() > keep) continue;
        spots.push({ gx: c * 2 + odd, gy: r * 2 + odd, layer });
      }
    }
  }
  const target = Math.min(spots.length, 30 + index * 6);
  for (let k = spots.length - 1; k > 0; k--) {
    const j = Math.floor(random() * (k + 1));
    [spots[k], spots[j]] = [spots[j], spots[k]];
  }
  const chosen = spots.slice(0, Math.floor(target / 3) * 3);
  const icons: number[] = [];
  for (let k = 0; k < chosen.length / 3; k++) {
    const icon = k < nIcons ? k : Math.floor(random() * nIcons);
    icons.push(icon, icon, icon);
  }
  for (let k = icons.length - 1; k > 0; k--) {
    const j = Math.floor(random() * (k + 1));
    [icons[k], icons[j]] = [icons[j], icons[k]];
  }
  return chosen.map((p, k) => ({ ...p, icon: icons[k], taken: false })).sort((a, b) => a.layer - b.layer);
}

/** The tile a careful player picks next, or -1. */
export function bestMove(tiles: Tile[], tray: number[], traySize: number): number {
  let best = -1;
  let bestScore = -Infinity;
  const count = new Map<number, number>();
  for (const icon of tray) count.set(icon, (count.get(icon) ?? 0) + 1);
  const freeIcons = new Map<number, number>();
  tiles.forEach((t, i) => free(tiles, i) && freeIcons.set(t.icon, (freeIcons.get(t.icon) ?? 0) + 1));
  for (let i = 0; i < tiles.length; i++) {
    if (!free(tiles, i)) continue;
    const t = tiles[i];
    const have = count.get(t.icon) ?? 0;
    const room = traySize - tray.length;
    let score: number;
    if (have === 2) score = 1000;
    else if (have === 1) {
      if (room < 2 && (freeIcons.get(t.icon) ?? 0) < 2) continue;
      score = 300 + (freeIcons.get(t.icon) ?? 0) * 40;
    } else {
      if (room < 3 && (freeIcons.get(t.icon) ?? 0) < 3) continue;
      score = (freeIcons.get(t.icon) ?? 0) * 60;
    }
    // Uncovering tiles below is worth something.
    score += tiles.filter((o) => !o.taken && o.layer < t.layer && overlaps(o, t)).length * 8 + t.layer;
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return best;
}

function place(tray: number[], icon: number): boolean {
  const at = tray.lastIndexOf(icon);
  if (at >= 0) tray.splice(at + 1, 0, icon);
  else tray.push(icon);
  if (tray.filter((x) => x === icon).length >= 3) {
    for (let k = 0; k < 3; k++) tray.splice(tray.indexOf(icon), 1);
    return true;
  }
  return false;
}

export function solves(tiles0: Tile[], traySize: number): boolean {
  const tiles = tiles0.map((t) => ({ ...t }));
  const tray: number[] = [];
  for (let step = 0; step < 500; step++) {
    if (tiles.every((t) => t.taken)) return tray.length === 0;
    const i = bestMove(tiles, tray, traySize);
    if (i < 0) return false;
    tiles[i].taken = true;
    place(tray, tiles[i].icon);
    if (tray.length >= traySize) return false;
  }
  return false;
}

const cache = new Map<string, Tile[]>();
export function level(index: number, traySize: number): Tile[] {
  const key = `${index}-${traySize}`;
  if (!cache.has(key)) {
    let found = buildLevel(index, 0);
    for (let v = 0; v < 200; v++) {
      const l = buildLevel(index, v);
      if (solves(l, traySize)) {
        found = l;
        break;
      }
    }
    cache.set(key, found);
  }
  return cache.get(key)!;
}

export const slotPos = (k: number, size: number) => ({ x: W / 2 - (size * 44) / 2 + k * 44 + 22, y: TRAY_Y + 30 });

export function loadLevel(s: State) {
  s.tiles = level(s.levelIndex, s.traySize).map((t) => ({ ...t }));
  s.tray = [];
  s.flyers = [];
  s.trayPeak = 0;
  s.undoLeft = 1;
  s.lastTaken = -1;
  s.banner = `Level ${s.levelIndex + 1}`;
  s.bannerT = 0.8;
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
    traySize: traySizeFor(difficulty),
    sparks: [],
    trios: 0,
    moves: 0,
    perfect: 0,
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

/** Moves a free tile into the tray. */
export function take(s: State, i: number): boolean {
  if (s.over || s.bannerT > 0 || !free(s.tiles, i)) return false;
  const t = s.tiles[i];
  t.taken = true;
  s.moves++;
  const r = tileRect(t);
  const before = s.tray.length;
  const matched = place(s.tray, t.icon);
  const slot = slotPos(Math.min(before, s.traySize - 1), s.traySize);
  s.flyers.push({ x: r.x + TW / 2, y: r.y + TH / 2, tx: slot.x, ty: slot.y, t: 0, icon: t.icon });
  s.lastTaken = matched ? -1 : i;
  if (matched) {
    s.trios++;
    s.score += 30;
    s.events.push('success');
    burst(s.sparks, slot.x, slot.y, '#fde047', 12, 120, s.random);
  } else {
    s.events.push('pop');
    s.trayPeak = Math.max(s.trayPeak, s.tray.length);
    if (s.tray.length >= s.traySize) {
      loseRun(s, 'The tray is full');
      return true;
    }
  }
  if (s.tiles.every((x) => x.taken)) {
    s.score += 100 + (s.traySize - s.trayPeak) * 15 + s.undoLeft * 25;
    if (s.undoLeft > 0) s.perfect++;
    nextLevel(s, LEVEL_COUNT, loadLevel);
  }
  return true;
}

/** Puts the last tile back on the board, once per level. */
export function undo(s: State): boolean {
  if (s.over || s.undoLeft <= 0 || s.lastTaken < 0) return false;
  const t = s.tiles[s.lastTaken];
  const at = s.tray.lastIndexOf(t.icon);
  if (at < 0) return false;
  s.tray.splice(at, 1);
  t.taken = false;
  s.undoLeft--;
  s.lastTaken = -1;
  s.events.push('whoosh');
  return true;
}

export const UNDO_BTN = { x: W - 92, y: 14, w: 78, h: 36 };

export function tileAt(s: State, x: number, y: number): number {
  for (let i = s.tiles.length - 1; i >= 0; i--) {
    const t = s.tiles[i];
    if (t.taken) continue;
    const r = tileRect(t);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 200);
  for (const f of s.flyers) f.t = Math.min(1, f.t + dt * 5);
  s.flyers = s.flyers.filter((f) => f.t < 1);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  if (input.pressed.has('action2') && !undo(s)) s.events.push('blip');
  const p = input.pointer;
  if (p.pressed) {
    if (p.x >= UNDO_BTN.x && p.x <= UNDO_BTN.x + UNDO_BTN.w && p.y >= UNDO_BTN.y && p.y <= UNDO_BTN.y + UNDO_BTN.h) {
      if (!undo(s)) s.events.push('blip');
      return;
    }
    const i = tileAt(s, p.x, p.y);
    if (i >= 0 && !take(s, i)) s.events.push('blip');
  }
}
