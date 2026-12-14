import { drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { SOLID } from '../_shared/platform/tiles';
import { crusherBox, doorSpot, PH, PW } from './game';
import type { State } from './game';
import { BANNER, COLS, PER_WORLD, ROWS, T, VIEW_H, VIEW_W, WORLD_NAMES } from './levels';
import type { DoorSpot } from './levels';

/** All Trap Trek art is drawn here with plain canvas shapes. */

interface Palette {
  skyTop: string;
  skyBottom: string;
  block: string;
  blockEdge: string;
  top: string;
}

const PAL: Palette[] = [
  { skyTop: '#7dd3fc', skyBottom: '#ecfeff', block: '#a16207', blockEdge: '#713f12', top: '#4ade80' },
  { skyTop: '#1e1b4b', skyBottom: '#3730a3', block: '#57534e', blockEdge: '#292524', top: '#a8a29e' },
  { skyTop: '#312e81', skyBottom: '#f0abfc', block: '#64748b', blockEdge: '#334155', top: '#cbd5e1' },
];

export const worldOf = (levelIndex: number) => Math.min(WORLD_NAMES.length - 1, Math.floor(levelIndex / PER_WORLD));

function tile(ctx: CanvasRenderingContext2D, x: number, y: number, pal: Palette, topEdge: boolean) {
  ctx.fillStyle = pal.blockEdge;
  ctx.fillRect(x, y, T, T);
  ctx.fillStyle = pal.block;
  ctx.fillRect(x + 1, y + 1, T - 2, T - 2);
  ctx.fillStyle = pal.blockEdge;
  ctx.fillRect(x + 4, y + 7, 4, 3);
  ctx.fillRect(x + 12, y + 13, 4, 3);
  if (topEdge) {
    ctx.fillStyle = pal.top;
    ctx.fillRect(x, y, T, 5);
  }
}

function spike(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    const bx = x + i * (T / 3);
    ctx.beginPath();
    ctx.moveTo(bx, y + T);
    ctx.lineTo(bx + T / 6, y + T / 3);
    ctx.lineTo(bx + T / 3, y + T);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function door(ctx: CanvasRenderingContext2D, d: DoorSpot) {
  const x = d.c * T;
  const y = (d.r - 1) * T;
  fillRound(ctx, x + 1, y + 2, T - 2, T * 2 - 2, 8, '#7c2d12');
  fillRound(ctx, x + 3, y + 4, T - 6, T * 2 - 6, 6, '#c2410c');
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(x + T - 7, y + T + 4, 2, 0, Math.PI * 2);
  ctx.fill();
}

function hero(ctx: CanvasRenderingContext2D, s: State) {
  const p = s.p;
  const x = p.x;
  const y = p.y;
  fillRound(ctx, x, y + 3, PW, PH - 3, 4, '#2563eb');
  fillRound(ctx, x - 1, y, PW + 2, 7, 3, '#f97316');
  ctx.fillStyle = '#ffffff';
  const ex = s.facing > 0 ? x + 6 : x + 1;
  ctx.fillRect(ex, y + 7, 3, 3);
  ctx.fillRect(ex + 3 * s.facing, y + 7, 3, 3);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(ex + (s.facing > 0 ? 1 : 0), y + 8, 2, 2);
  ctx.fillRect(ex + 3 * s.facing + (s.facing > 0 ? 1 : 0), y + 8, 2, 2);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(x + 1, y + PH - 3, 4, 3);
  ctx.fillRect(x + PW - 5, y + PH - 3, 4, 3);
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const pal = PAL[worldOf(s.levelIndex)];
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, pal.skyTop);
  g.addColorStop(1, pal.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Banner with the level's name and its (not always honest) hint.
  ctx.fillStyle = 'rgba(15,23,42,0.82)';
  ctx.fillRect(0, 0, VIEW_W, BANNER);
  const label = `${worldOf(s.levelIndex) + 1}-${(s.levelIndex % PER_WORLD) + 1}`;
  text(ctx, `${label}  ${s.level.name}`, 8, BANNER / 2, { size: 12, color: '#fde047', align: 'left', weight: 700, baseline: 'middle' });
  text(ctx, s.level.hint, VIEW_W - 8, BANNER / 2, { size: 11, color: '#e2e8f0', align: 'right', baseline: 'middle' });

  ctx.save();
  ctx.translate(0, BANNER);
  const cells = s.grid.cells;
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const k = r * COLS + c;
      const solid = cells[k] === SOLID || s.fakes.has(k);
      if (!solid) continue;
      const above = r > 0 ? cells[k - COLS] === SOLID || s.fakes.has(k - COLS) : true;
      tile(ctx, c * T, r * T, pal, !above);
    }
  for (const k of s.spikes) spike(ctx, (k % COLS) * T, Math.floor(k / COLS) * T);
  for (const t of s.traps) {
    if (t.spec.kind !== 'crusher' || !t.fired || t.landed) continue;
    const b = crusherBox(t);
    for (let y = 0; y < b.h; y += T) for (let x = 0; x < b.w; x += T) tile(ctx, b.x + x, b.y + y, pal, false);
  }
  for (const d of s.debris) tile(ctx, d.x, d.y, pal, true);
  if (s.level.fakeDoor) door(ctx, s.level.fakeDoor);
  door(ctx, doorSpot(s));
  if (s.phase !== 'dead') hero(ctx, s);
  drawSparks(ctx, s.sparks);
  ctx.restore();

  if (s.phase === 'dead' && s.cause) {
    fillRound(ctx, VIEW_W / 2 - 110, VIEW_H / 2 - 22, 220, 44, 10, 'rgba(15,23,42,0.85)');
    text(ctx, s.cause, VIEW_W / 2, VIEW_H / 2, { size: 16, color: '#fda4af', weight: 700, baseline: 'middle' });
  } else if (s.phase === 'clear') {
    fillRound(ctx, VIEW_W / 2 - 80, VIEW_H / 2 - 22, 160, 44, 10, 'rgba(15,23,42,0.85)');
    text(ctx, 'Room cleared!', VIEW_W / 2, VIEW_H / 2, { size: 16, color: '#fde047', weight: 700, baseline: 'middle' });
  }
}
