import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { FINISH_Y, H, START_Y, W, tune, yFor } from './engine';
import type { State } from './engine';

function mouse(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, moving: boolean, t: number, me: boolean) {
  const hop = moving ? Math.abs(Math.sin(t * 18)) * 3 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + 9, 10, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f9a8d4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + 8 - hop);
  ctx.quadraticCurveTo(x + 10, y + 18, x + 4, y + 24);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y - hop, 9, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, x - 7, y - 9 - hop, 4.5, color);
  circle(ctx, x + 7, y - 9 - hop, 4.5, color);
  circle(ctx, x - 7, y - 9 - hop, 2.4, '#f9a8d4');
  circle(ctx, x + 7, y - 9 - hop, 2.4, '#f9a8d4');
  if (me) fillRound(ctx, x - 8, y - 1 - hop, 16, 4, 2, '#facc15');
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const look = s.owl === 'look';
  // Night garden.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0f172a');
  g.addColorStop(1, '#14532d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  circle(ctx, 300, 50, 22, '#fef9c3');
  circle(ctx, 291, 45, 20, '#0f172a');
  for (let k = 0; k < 18; k++) circle(ctx, (k * 73) % W, 20 + ((k * 37) % 70), 1.2, '#e2e8f0');
  // Rows of the garden.
  for (let k = 0; k < 5; k++) {
    fillRound(ctx, 30 + k * 60 - 22, FINISH_Y - 10, 44, START_Y - FINISH_Y + 40, 18, k % 2 === 0 ? 'rgba(22,101,52,0.6)' : 'rgba(21,128,61,0.5)');
  }
  // Watch beam.
  if (look) {
    ctx.fillStyle = 'rgba(253,224,71,0.18)';
    ctx.beginPath();
    ctx.moveTo(180, 96);
    ctx.lineTo(10, H);
    ctx.lineTo(W - 10, H);
    ctx.closePath();
    ctx.fill();
  }
  // Finish line and cheese.
  ctx.strokeStyle = '#fde68a';
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(10, FINISH_Y);
  ctx.lineTo(W - 10, FINISH_Y);
  ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, '🧀', 330, FINISH_Y - 18, { size: 24 });
  text(ctx, '🧀', 30, FINISH_Y - 18, { size: 24 });
  // Branch and owl.
  fillRound(ctx, 70, 108, 220, 12, 6, '#78350f');
  const turning = s.owl === 'warn' || s.owl === 'peek';
  circle(ctx, 180, 82, 30, '#92400e');
  if (look) {
    circle(ctx, 168, 78, 11, '#fef08a');
    circle(ctx, 192, 78, 11, '#fef08a');
    circle(ctx, 168, 78, 5, '#111827');
    circle(ctx, 192, 78, 5, '#111827');
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(176, 88);
    ctx.lineTo(184, 88);
    ctx.lineTo(180, 96);
    ctx.closePath();
    ctx.fill();
  } else if (turning) {
    circle(ctx, 196, 78, 9, '#fde68a');
    circle(ctx, 198, 78, 4, '#111827');
    text(ctx, '!', 228, 56, { size: 26, color: '#fbbf24', weight: 900 });
  } else {
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.arc(180 + k * 9, 92, 6, Math.PI, 0);
      ctx.stroke();
    }
    text(ctx, 'z', 216, 56, { size: 14, color: '#cbd5e1', weight: 700 });
  }
  circle(ctx, 160, 56, 8, '#92400e');
  circle(ctx, 200, 56, 8, '#92400e');
  // Mice.
  for (const m of s.mice) {
    if (m.caught) {
      text(ctx, '💤', 30 + m.lane * 60 + 0, yFor(s, m.progress), { size: 16 });
      continue;
    }
    mouse(ctx, 30 + m.lane * 60, yFor(s, Math.min(m.progress, s.dist)), m.color, m.v > 5, s.time, false);
  }
  mouse(ctx, 150, yFor(s, s.progress), '#e5e7eb', s.v > 5, s.time, true);
  drawSparks(ctx, s.sparks);
  // Header.
  fillRound(ctx, 8, 8, 150, 30, 10, 'rgba(15,23,42,0.7)');
  text(ctx, `${'❤️'.repeat(Math.max(0, s.hearts))}`, 18, 23, { size: 14, align: 'left' });
  const t = Math.max(0, Math.ceil(s.timeLeft));
  text(ctx, `⏱ ${t}s`, 146, 23, { size: 14, color: t < 8 ? '#fca5a5' : '#e2e8f0', weight: 800, align: 'right' });
  const pct = Math.round((s.progress / s.dist) * 100);
  fillRound(ctx, W - 22, 150, 10, START_Y - FINISH_Y, 5, 'rgba(15,23,42,0.6)');
  fillRound(ctx, W - 22, START_Y - (START_Y - FINISH_Y) * (pct / 100), 10, (START_Y - FINISH_Y) * (pct / 100), 5, '#facc15');
  const status = look ? 'Freeze!' : s.owl === 'away' ? 'Run!' : s.owl === 'peek' ? 'Careful…' : 'Turning!';
  fillRound(ctx, 100, 560, 160, 32, 12, look ? '#b91c1c' : s.owl === 'away' ? '#15803d' : '#b45309');
  text(ctx, status, 180, 576, { size: 17, color: '#fff', weight: 900 });
  if (tune(s.difficulty).warn >= 0.7 && s.levelIndex === 0 && s.progress < 30) text(ctx, 'Hold to run, let go to freeze', 180, 520, { size: 13, color: '#d1fae5' });
  if (s.caughtT > 0 || s.bannerT > 0 || s.winT > 0) {
    const msg = s.winT > 0 ? 'Cheese!' : s.banner;
    fillRound(ctx, 50, 260, W - 100, 64, 16, s.caughtT > 0 ? 'rgba(127,29,29,0.92)' : 'rgba(15,23,42,0.9)');
    text(ctx, msg, W / 2, 292, { size: 24, color: '#fff', weight: 900 });
  }
}
