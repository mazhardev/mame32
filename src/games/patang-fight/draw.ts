import { drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { ANCHOR, BAR, H, SKY_BOT, W, tune } from './engine';
import type { Kite, State } from './engine';

function drawKite(ctx: CanvasRenderingContext2D, k: Kite, t: number) {
  ctx.save();
  ctx.translate(k.x, k.y);
  ctx.rotate(Math.sin(t * 3 + k.anchor.x) * 0.12 + (k.cut ? k.fall * 2 : 0));
  ctx.fillStyle = k.color;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(15, 0);
  ctx.lineTo(0, 20);
  ctx.lineTo(-15, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(15, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(0, 20);
  ctx.moveTo(-15, 0);
  ctx.quadraticCurveTo(0, -8, 15, 0);
  ctx.stroke();
  // A small paper tail.
  ctx.fillStyle = k.color;
  ctx.beginPath();
  ctx.moveTo(0, 20);
  ctx.lineTo(-5, 29);
  ctx.lineTo(5, 29);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function string(ctx: CanvasRenderingContext2D, k: Kite, color: string, width: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(k.anchor.x, k.anchor.y);
  const mx = (k.anchor.x + k.x) / 2;
  const my = (k.anchor.y + k.y) / 2 + 16;
  ctx.quadraticCurveTo(mx, my, k.x, k.y + 4);
  ctx.stroke();
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#7dd3fc');
  sky.addColorStop(0.6, '#fde68a');
  sky.addColorStop(1, '#fdba74');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // Rooftops.
  const roofs = [[0, 420, 60], [50, 470, 70], [110, 520, 60], [160, 500, 80], [230, 455, 60], [280, 490, 80], [330, 410, 40]];
  roofs.forEach(([x, y, w], i) => {
    ctx.fillStyle = i % 2 ? '#b45309' : '#92400e';
    ctx.fillRect(x, y, w, H - y);
    ctx.fillStyle = 'rgba(254,243,199,0.7)';
    for (let wy = y + 16; wy < H - 10; wy += 26) for (let wx = x + 8; wx < x + w - 10; wx += 18) ctx.fillRect(wx, wy, 8, 10);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x, y - 6, w, 6);
  });
  for (const k of s.rivals) string(ctx, k, 'rgba(30,41,59,0.75)', 1.2);
  string(ctx, s.me, s.pecha ? '#dc2626' : '#14532d', 1.6);
  for (const f of s.falling) drawKite(ctx, f, s.time);
  for (const k of s.rivals) drawKite(ctx, k, s.time);
  drawKite(ctx, s.me, s.time);
  // You on your roof with the reel.
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(ANCHOR.x, ANCHOR.y - 14, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(ANCHOR.x - 5, ANCHOR.y - 8, 10, 18);
  drawSparks(ctx, s.sparks);
  fillRound(ctx, 8, 8, W - 16, 36, 12, 'rgba(120,53,15,0.85)');
  text(ctx, `Cut ${s.cuts}/${s.toCut}`, 22, 26, { size: 15, color: '#fff', weight: 800, align: 'left' });
  text(ctx, '🪁'.repeat(Math.max(0, s.hearts)), W - 20, 26, { size: 13, align: 'right' });
  const p = s.pecha;
  if (p) {
    fillRound(ctx, 20, BAR.y - 70, W - 40, 128, 16, 'rgba(15,23,42,0.85)');
    text(ctx, 'Pecha! Tap in the green to saw', W / 2, BAR.y - 52, { size: 14, color: '#fff', weight: 800 });
    fillRound(ctx, BAR.x, BAR.y - 34, BAR.w, 10, 5, '#334155');
    fillRound(ctx, BAR.x, BAR.y - 34, Math.max(6, BAR.w * Math.min(1, p.mine)), 10, 5, '#22c55e');
    fillRound(ctx, BAR.x, BAR.y + 34, BAR.w, 10, 5, '#334155');
    fillRound(ctx, BAR.x, BAR.y + 34, Math.max(6, BAR.w * Math.min(1, p.theirs)), 10, 5, p.rival.color);
    fillRound(ctx, BAR.x, BAR.y, BAR.w, BAR.h, 8, p.flash > 0 ? '#7f1d1d' : '#475569');
    const half = tune(s.difficulty).zone / 2 - s.levelIndex * 0.006;
    fillRound(ctx, BAR.x + BAR.w * (0.5 - half), BAR.y, BAR.w * half * 2, BAR.h, 6, '#16a34a');
    fillRound(ctx, BAR.x + BAR.w * (0.5 - half / 3), BAR.y, BAR.w * (half / 1.5), BAR.h, 6, '#4ade80');
    fillRound(ctx, BAR.x + BAR.w * p.marker - 3, BAR.y - 5, 6, BAR.h + 10, 3, '#fff');
    text(ctx, 'You', BAR.x - 2, BAR.y - 41, { size: 10, color: '#bbf7d0', weight: 800, align: 'left' });
    text(ctx, 'Rival', BAR.x - 2, BAR.y + 54, { size: 10, color: '#fecaca', weight: 800, align: 'left' });
  } else if (s.bannerT <= 0) {
    fillRound(ctx, 30, SKY_BOT + 70, W - 60, 34, 12, 'rgba(15,23,42,0.6)');
    text(ctx, 'Fly so your string crosses a rival string', W / 2, SKY_BOT + 87, { size: 12, color: '#fff', weight: 700 });
  }
  if (s.bannerT > 0 && s.banner) {
    fillRound(ctx, 40, 230, W - 80, 60, 16, 'rgba(120,53,15,0.92)');
    text(ctx, s.banner, W / 2, 260, { size: 22, color: '#fff', weight: 900 });
  }
}
