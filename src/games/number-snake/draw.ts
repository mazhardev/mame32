import { circle, drawSparks, fillRound, gradientBg, text } from '../_shared/arcade/draw';
import { BLOCK, H, HEAD_R, HEAD_Y, LANE, W, blockX, bodyPoints } from './engine';
import type { State } from './engine';

/** Block colour from how dangerous its number is for the snake right now. */
function blockColor(value: number, length: number): string {
  if (value < length * 0.5) return '#4ade80';
  if (value < length) return '#facc15';
  if (value < length * 2) return '#fb923c';
  return '#f43f5e';
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  gradientBg(ctx, W, H, '#0b1020', '#1b2440');
  // Lane stripes scroll with the road.
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  const off = s.distance % 80;
  for (let lane = 1; lane < 5; lane++) for (let y = -80 + off; y < H; y += 80) ctx.fillRect(lane * LANE - 1, y, 2, 40);

  for (const f of s.fences) fillRound(ctx, f.x - 3, f.y, 6, f.len, 3, '#e2e8f0');

  for (const b of s.blocks) {
    const x = blockX(b);
    fillRound(ctx, x, b.y, BLOCK, BLOCK, 10, blockColor(b.value, Math.max(1, s.length)));
    fillRound(ctx, x + 4, b.y + 4, BLOCK - 8, 10, 5, 'rgba(255,255,255,0.25)');
    text(ctx, String(b.value), x + BLOCK / 2, b.y + BLOCK / 2 + 2, { size: b.value >= 100 ? 20 : 24, color: '#0f172a', weight: 800 });
  }

  for (const p of s.pickups) {
    circle(ctx, p.x, p.y, 10, '#fde047');
    circle(ctx, p.x - 3, p.y - 3, 3, '#fffbeb');
    text(ctx, String(p.value), p.x, p.y - 20, { size: 14, color: '#fde047' });
  }

  const body = bodyPoints(s);
  for (let i = body.length - 1; i >= 0; i--) {
    const pt = body[i];
    const r = i === 0 ? HEAD_R : HEAD_R - 2;
    circle(ctx, pt.x, pt.y, r, i === 0 ? '#38bdf8' : i % 2 ? '#0ea5e9' : '#7dd3fc');
  }
  // Eyes on the head.
  circle(ctx, s.headX - 4, HEAD_Y - 4, 2.5, '#0f172a');
  circle(ctx, s.headX + 4, HEAD_Y - 4, 2.5, '#0f172a');
  text(ctx, String(s.length), s.headX, HEAD_Y - HEAD_R - 14, { size: 18, color: '#ffffff' });
  drawSparks(ctx, s.sparks);
}
