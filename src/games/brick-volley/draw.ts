import { circle, drawSparks, fillRound, gradientBg, text } from '../_shared/arcade/draw';
import { BALL_R, CELL, FLOOR, H, ROWS, TOP, W, aimPreview, brickRect, ringCenter, volleySpeed } from './engine';
import type { State } from './engine';

/** Brick colour by strength relative to the current turn: cool blues to hot pinks. */
function brickColor(hp: number, turn: number): string {
  const f = Math.min(1, hp / Math.max(1, turn * 1.5));
  const hue = 200 - f * 190;
  return `hsl(${hue}, 80%, ${58 - f * 6}%)`;
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  gradientBg(ctx, W, H, '#111827', '#1f2937');
  // Faint grid and the danger row.
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < 7; c++) if ((r + c) % 2 === 0) ctx.fillRect(c * CELL, TOP + r * CELL, CELL, CELL);
  ctx.fillStyle = 'rgba(239,68,68,0.12)';
  ctx.fillRect(0, TOP + (ROWS - 1) * CELL, W, CELL);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, TOP - 2, W, 2);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(0, FLOOR, W, 2);

  for (const b of s.bricks) {
    const r = brickRect(b);
    fillRound(ctx, r.x, r.y, r.w, r.h, 7, b.flash > 0 ? '#ffffff' : brickColor(b.hp, s.turn));
    text(ctx, String(b.hp), r.x + r.w / 2, r.y + r.h / 2 + 1, { size: b.hp >= 100 ? 15 : 18, color: '#0f172a', weight: 800 });
  }
  for (const ring of s.rings) {
    const c = ringCenter(ring);
    const pulse = 1 + Math.sin(s.time * 6 + ring.col) * 0.08;
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 12 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    circle(ctx, c.x, c.y, 5, '#4ade80');
  }

  if (s.phase === 'aim' && !s.over) {
    const [a, b] = aimPreview(s);
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.5;
    circle(ctx, b[0], b[1], BALL_R, '#ffffff');
    ctx.globalAlpha = 1;
  }

  for (const b of s.balls) if (!b.done) circle(ctx, b.x, b.y, BALL_R, '#f8fafc');
  drawSparks(ctx, s.sparks);

  // Launcher.
  const lx = s.phase === 'aim' ? s.launchX : (s.nextX ?? s.launchX);
  circle(ctx, lx, FLOOR - BALL_R, BALL_R + 1, '#f8fafc');
  const waiting = s.phase === 'aim' ? s.ballCount : s.toFire;
  text(ctx, `×${waiting}`, Math.min(W - 24, Math.max(24, lx)), FLOOR + 20, { size: 14, color: '#e2e8f0' });
  if (s.phase !== 'aim' && volleySpeed(s.volleyTime) > 1) text(ctx, `▶▶ ×${volleySpeed(s.volleyTime)}`, W - 36, FLOOR + 38, { size: 11, color: '#94a3b8' });
  text(ctx, `Level ${s.turn}`, W / 2, TOP / 2, { size: 16, color: '#e2e8f0' });
  if (s.bannerT > 0 && s.banner) {
    ctx.globalAlpha = Math.min(1, s.bannerT * 2);
    text(ctx, s.banner, W / 2, H / 2, { size: 26, color: '#fde047' });
    ctx.globalAlpha = 1;
  }
}
