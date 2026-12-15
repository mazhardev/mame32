import { drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { BLOCK, CELL, COLORS, COLS, DANGER_ROW, H, ROWS, SHADES, TOP, W } from './engine';
import type { Piece, State } from './engine';

function drawPiece(ctx: CanvasRenderingContext2D, p: Piece, ox: number, oy: number, size: number) {
  const b = BLOCK * size;
  for (const [bx, by] of p.shape) {
    fillRound(ctx, ox + bx * b, oy + by * b, b - 1, b - 1, 3, COLORS[p.color]);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(ox + bx * b + 3, oy + by * b + 3, b - 8, 3);
  }
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, TOP, W, ROWS * CELL);
  // Danger line.
  ctx.fillStyle = 'rgba(239,68,68,0.35)';
  ctx.fillRect(0, TOP + DANGER_ROW * CELL, W, 2);
  // Sand, one colour at a time, with a darker speckle for texture.
  for (let k = 0; k < COLORS.length; k++) {
    ctx.fillStyle = COLORS[k];
    for (let i = 0; i < s.grid.length; i++) {
      if (s.grid[i] !== k + 1) continue;
      const c = i % COLS;
      ctx.fillRect(c * CELL, TOP + ((i - c) / COLS) * CELL, CELL, CELL);
    }
    ctx.fillStyle = SHADES[k];
    for (let i = 0; i < s.grid.length; i += 3) {
      if (s.grid[i] !== k + 1 || (i * 7) % 5 !== 0) continue;
      const c = i % COLS;
      ctx.fillRect(c * CELL + 2, TOP + ((i - c) / COLS) * CELL + 2, 3, 3);
    }
  }
  if (s.flash) {
    ctx.fillStyle = Math.floor(s.flash.t * 20) % 2 ? '#ffffff' : '#fef9c3';
    for (const i of s.flash.cells) {
      const c = i % COLS;
      ctx.fillRect(c * CELL, TOP + ((i - c) / COLS) * CELL, CELL, CELL);
    }
  }
  if (!s.over && !s.bannerT) {
    // Ghost where it will land.
    drawPiece(ctx, s.piece, s.piece.x * CELL, TOP + Math.floor(s.piece.y) * CELL, CELL);
  }
  // Top bar: progress and next piece.
  text(ctx, `Lines ${s.lines}/${s.goal}`, 12, 28, { size: 16, color: '#f8fafc', weight: 800 });
  text(ctx, `${s.colors} colours`, 12, 50, { size: 12, color: '#94a3b8' });
  text(ctx, 'Next', W - 96, 20, { size: 11, color: '#94a3b8' });
  drawPiece(ctx, s.next, W - 96, 26, 3);
  if (s.swapped) text(ctx, 'swapped', W - 160, 50, { size: 11, color: '#64748b' });
  drawSparks(ctx, s.sparks);
  if (s.banner) {
    fillRound(ctx, W / 2 - 100, H / 2 - 26, 200, 48, 12, 'rgba(15,23,42,0.9)');
    text(ctx, s.banner, W / 2, H / 2 + 6, { size: 22, color: '#fde047', align: 'center', weight: 800 });
  }
}
