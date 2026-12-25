import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { BALL_R, CELL, COLS, H, ROWS, TARGET, W, building, filledPercent, halfCells } from './engine';
import type { State } from './engine';

const SOLID = ['#334155', '#3f3f46', '#1e3a8a', '#14532d', '#581c87'];

export function render(ctx: CanvasRenderingContext2D, s: State) {
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(0, 0, W, H);
  // Faint grid on the open field.
  ctx.fillStyle = 'rgba(14,116,144,0.08)';
  for (let x = 0; x < COLS; x++) ctx.fillRect(x * CELL, 0, 1, H);
  for (let y = 0; y < ROWS; y++) ctx.fillRect(0, y * CELL, W, 1);
  // Captured area.
  ctx.fillStyle = SOLID[s.level % SOLID.length];
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) if (s.cells[y * COLS + x]) ctx.fillRect(x * CELL, y * CELL, CELL, CELL);

  for (const h of s.halves) {
    if (h.done || h.dead) continue;
    ctx.fillStyle = h.dx + h.dy < 0 ? '#ef4444' : '#2563eb';
    for (const [x, y] of halfCells(h)) ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
  }

  for (const b of s.balls) {
    circle(ctx, b.x, b.y, BALL_R, '#f43f5e');
    circle(ctx, b.x - 1.5, b.y - 1.5, 1.5, '#ffe4e6');
  }
  drawSparks(ctx, s.sparks);

  // Build cursor: a two-headed arrow showing the wall direction.
  if (!building(s) && s.between <= 0 && !s.autoPlay) {
    const cx = s.cursorX * CELL + CELL / 2;
    const cy = s.cursorY * CELL + CELL / 2;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (s.vertical) {
      ctx.moveTo(cx, cy - 12);
      ctx.lineTo(cx, cy + 12);
      ctx.moveTo(cx - 4, cy - 8);
      ctx.lineTo(cx, cy - 12);
      ctx.lineTo(cx + 4, cy - 8);
      ctx.moveTo(cx - 4, cy + 8);
      ctx.lineTo(cx, cy + 12);
      ctx.lineTo(cx + 4, cy + 8);
    } else {
      ctx.moveTo(cx - 12, cy);
      ctx.lineTo(cx + 12, cy);
      ctx.moveTo(cx - 8, cy - 4);
      ctx.lineTo(cx - 12, cy);
      ctx.lineTo(cx - 8, cy + 4);
      ctx.moveTo(cx + 8, cy - 4);
      ctx.lineTo(cx + 12, cy);
      ctx.lineTo(cx + 8, cy + 4);
    }
    ctx.stroke();
  }

  // Progress bar to the 75% target.
  const p = filledPercent(s);
  fillRound(ctx, 8, H - 14, W - 16, 8, 4, 'rgba(15,23,42,0.25)');
  fillRound(ctx, 8, H - 14, Math.max(8, (W - 16) * Math.min(1, p / TARGET)), 8, 4, p >= TARGET ? '#22c55e' : '#0ea5e9');
  if (s.bannerT > 0 && s.banner) {
    fillRound(ctx, W / 2 - 150, H / 2 - 26, 300, 52, 12, 'rgba(15,23,42,0.85)');
    text(ctx, s.banner, W / 2, H / 2, { size: 17, color: '#fde047' });
  }
}
