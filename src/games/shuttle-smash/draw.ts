import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { COURT_L, COURT_R, GROUND, H, NET_TOP, NET_X, W, racket, rival } from './engine';
import type { Body, State } from './engine';

function player(ctx: CanvasRenderingContext2D, b: Body) {
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(b.x, GROUND + 3, 14, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs, body, head.
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(b.x - 5, b.y);
  ctx.lineTo(b.x - 3, b.y - 18);
  ctx.moveTo(b.x + 5, b.y);
  ctx.lineTo(b.x + 3, b.y - 18);
  ctx.stroke();
  fillRound(ctx, b.x - 9, b.y - 42, 18, 26, 7, b.color);
  circle(ctx, b.x, b.y - 50, 9, '#fcd9b6');
  circle(ctx, b.x + b.side * 3, b.y - 51, 1.8, '#111827');
  // Racket arm swings forward when hitting.
  const r = racket(b);
  const swing = b.swingT > 0 ? b.side * (b.swingT / 0.2) * 16 : 0;
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(b.x + b.side * 7, b.y - 36);
  ctx.lineTo(r.x - swing, r.y + 12);
  ctx.stroke();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(r.x - swing, r.y, 7, 10, b.side * 0.3, 0, Math.PI * 2);
  ctx.stroke();
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1e3a8a');
  g.addColorStop(1, '#312e81');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Hall lights.
  for (let x = 60; x < W; x += 120) {
    ctx.fillStyle = 'rgba(254,249,195,0.12)';
    ctx.beginPath();
    ctx.moveTo(x - 6, 0);
    ctx.lineTo(x + 6, 0);
    ctx.lineTo(x + 50, GROUND);
    ctx.lineTo(x - 50, GROUND);
    ctx.fill();
    fillRound(ctx, x - 12, 0, 24, 6, 3, '#fef9c3');
  }
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(COURT_L, GROUND, 3, 6);
  ctx.fillRect(COURT_R - 3, GROUND, 3, 6);
  ctx.fillRect(COURT_L, GROUND, COURT_R - COURT_L, 2);
  // Net.
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(NET_X - 2, NET_TOP, 4, GROUND - NET_TOP);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  for (let y = NET_TOP + 6; y < GROUND - 30; y += 6) {
    ctx.beginPath();
    ctx.moveTo(NET_X - 6, y);
    ctx.lineTo(NET_X + 6, y);
    ctx.stroke();
  }
  fillRound(ctx, NET_X - 7, NET_TOP - 3, 14, 5, 2, '#f8fafc');
  player(ctx, s.bot);
  player(ctx, s.me);
  // Shuttle: cork and feather cone, pointing where it flies.
  const c = s.cock;
  const a = Math.atan2(c.vy, c.vx || 0.001);
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.live ? a : Math.PI / 2);
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.lineTo(-11, -6);
  ctx.lineTo(-11, 6);
  ctx.lineTo(0, 2);
  ctx.closePath();
  ctx.fill();
  circle(ctx, 1, 0, 3, '#fbbf24');
  ctx.restore();
  drawSparks(ctx, s.sparks);
  fillRound(ctx, W / 2 - 90, 10, 180, 30, 10, 'rgba(15,23,42,0.85)');
  text(ctx, 'You', W / 2 - 66, 25, { size: 12, color: '#7dd3fc', weight: 800 });
  text(ctx, `${s.points[0]} : ${s.points[1]}`, W / 2 - 4, 25, { size: 17, color: '#fff', weight: 900 });
  text(ctx, rival(s).name, W / 2 + 56, 25, { size: 11, color: '#e2e8f0', weight: 800 });
  text(ctx, `to ${s.toWin}`, W / 2, 50, { size: 10, color: '#c7d2fe' });
  if (!c.live && s.server === 0 && s.bannerT <= 0) text(ctx, 'Press hit to serve', s.me.x + 50, s.me.y - 100, { size: 12, color: '#fef9c3', weight: 800 });
  if (s.bannerT > 0 && s.banner) {
    fillRound(ctx, W / 2 - 150, 80, 300, 46, 14, 'rgba(15,23,42,0.85)');
    text(ctx, s.banner, W / 2, 104, { size: 20, color: '#fff', weight: 900 });
  }
}
