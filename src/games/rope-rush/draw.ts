import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { H, R, START_X, START_Y, W, WATER, pickHook } from './engine';
import type { State } from './engine';

/** All Rope Rush art is drawn here with plain canvas shapes. */

function hills(ctx: CanvasRenderingContext2D, cam: number, speed: number, base: number, amp: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 8) {
    const wx = x + cam * speed;
    ctx.lineTo(x, base - Math.sin(wx / 90) * amp - Math.sin(wx / 37) * amp * 0.35);
  }
  ctx.lineTo(W, H);
  ctx.fill();
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#fb923c');
  g.addColorStop(0.55, '#fde68a');
  g.addColorStop(1, '#a7f3d0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  circle(ctx, W - 90, 90, 34, 'rgba(255,255,255,0.55)');
  hills(ctx, s.camX, 0.2, 250, 26, '#86efac');
  hills(ctx, s.camX, 0.45, 285, 18, '#4ade80');

  ctx.save();
  ctx.translate(-s.camX, 0);
  // Start ledge.
  if (s.camX < START_X + 80) {
    fillRound(ctx, START_X - 70, START_Y + R, 100, 14, 4, '#92400e');
    ctx.fillStyle = '#78350f';
    ctx.fillRect(START_X - 50, START_Y + R + 14, 10, WATER - START_Y);
  }
  // Hooks, with a faint ring on the one a grab would catch.
  const pick = s.rope < 0 && !s.dead ? pickHook(s) : -1;
  s.hooks.forEach((h, i) => {
    if (h.x < s.camX - 20 || h.x > s.camX + W + 20) return;
    ctx.strokeStyle = 'rgba(120,53,15,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(h.x, 0);
    ctx.lineTo(h.x, h.y - 8);
    ctx.stroke();
    circle(ctx, h.x, h.y, 8, '#475569');
    circle(ctx, h.x, h.y, 4, '#e2e8f0');
    if (i === pick) {
      ctx.strokeStyle = 'rgba(34,197,94,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(h.x, h.y, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
  for (const st of s.stars) {
    if (st.taken) continue;
    text(ctx, '★', st.x, st.y, { size: 18, color: '#facc15', weight: 900 });
  }
  if (s.rope >= 0) {
    const h = s.hooks[s.rope];
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(h.x, h.y);
    ctx.lineTo(s.x, s.y);
    ctx.stroke();
  }
  if (!s.dead) {
    // The swinger: a round explorer with a scarf.
    circle(ctx, s.x, s.y, R, '#0ea5e9');
    circle(ctx, s.x, s.y - 2, R - 3, '#fde68a');
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(s.x - R + 1, s.y + 2, R * 2 - 2, 3);
    const look = s.vx >= 0 ? 2 : -2;
    circle(ctx, s.x - 2 + look, s.y - 3, 1.6, '#0f172a');
    circle(ctx, s.x + 3 + look, s.y - 3, 1.6, '#0f172a');
  }
  drawSparks(ctx, s.sparks);
  ctx.restore();

  // River.
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, WATER, W, H - WATER);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 12; i++) {
    const x = ((i * 53 - s.camX * 1.1 - s.time * 30) % (W + 60) + W + 60) % (W + 60) - 30;
    ctx.fillRect(x, WATER + 6 + (i % 3) * 6, 18, 2);
  }
  if (!s.started) text(ctx, 'Hold to grab the hook', W / 2, 40, { size: 18, color: '#7c2d12', weight: 800 });
}
