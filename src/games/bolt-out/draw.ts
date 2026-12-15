import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { BOARD, BOLT_R, BOX_SIZE, COLORS, H, W, boxPos, trayPos } from './engine';
import type { State } from './engine';

function bolt(ctx: CanvasRenderingContext2D, x: number, y: number, color: number) {
  circle(ctx, x, y, BOLT_R, '#1f2937');
  circle(ctx, x, y, BOLT_R - 2, COLORS[color]);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 6);
  ctx.lineTo(x + 6, y + 6);
  ctx.moveTo(x + 6, y - 6);
  ctx.lineTo(x - 6, y + 6);
  ctx.stroke();
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, W, H);
  // Boxes waiting for bolts.
  for (let k = 0; k < s.boxes.length; k++) {
    const p = boxPos(k);
    const box = s.boxes[k];
    fillRound(ctx, p.x, p.y, p.w, p.h, 10, box ? COLORS[box.color] : '#334155');
    if (!box) continue;
    for (let i = 0; i < BOX_SIZE; i++) circle(ctx, p.x + 18 + i * 27, p.y + 38, 9, i < box.filled ? '#1f2937' : 'rgba(255,255,255,0.35)');
  }
  text(ctx, `${s.queue.length} more`, W / 2, 56, { size: 12, color: '#94a3b8', align: 'center' });
  // Spare tray.
  for (let k = 0; k < s.traySize; k++) {
    const p = trayPos(k, s.traySize);
    circle(ctx, p.x, p.y, 15, k >= s.traySize - 1 ? 'rgba(239,68,68,0.25)' : 'rgba(148,163,184,0.25)');
    if (k < s.tray.length) bolt(ctx, p.x, p.y, s.tray[k]);
  }
  text(ctx, 'Spare tray', W / 2, 158, { size: 11, color: '#94a3b8', align: 'center' });
  fillRound(ctx, BOARD.x, BOARD.y, BOARD.w, BOARD.h, 14, '#475569');
  const order = s.planks.map((_p, i) => i).sort((a, b) => s.planks[a].layer - s.planks[b].layer);
  for (const i of order) {
    const p = s.planks[i];
    if (p.gone && p.fall > 0.6) continue;
    ctx.save();
    ctx.globalAlpha = p.gone ? Math.max(0, 1 - p.fall / 0.6) : 0.94;
    const drop = p.gone ? p.fall * p.fall * 900 : 0;
    fillRound(ctx, p.x, p.y + drop, p.w, p.h, 10, p.tint);
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x + 3, p.y + drop + 3, p.w - 6, p.h - 6);
    ctx.restore();
    for (const b of s.bolts) if (b.plank === i && !b.taken) bolt(ctx, b.x, b.y, b.color);
  }
  for (const f of s.flyers) bolt(ctx, f.x + (f.tx - f.x) * f.t, f.y + (f.ty - f.y) * f.t, f.color);
  drawSparks(ctx, s.sparks);
  if (s.banner) {
    fillRound(ctx, W / 2 - 90, H / 2 - 24, 180, 44, 12, 'rgba(15,23,42,0.85)');
    text(ctx, s.banner, W / 2, H / 2 + 6, { size: 20, color: '#fde047', align: 'center', weight: 800 });
  }
}
