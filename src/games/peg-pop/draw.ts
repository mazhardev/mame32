import { circle, drawSparks, fillRound, gradientBg, text } from '../_shared/arcade/draw';
import { BALL_R, BUCKET_Y, H, LX, LY, PEG_R, W, aimPath, bucketWidth, multiplier, orangeLeft } from './engine';
import type { PegKind, State } from './engine';

const COLORS: Record<PegKind, [string, string]> = {
  blue: ['#3b82f6', '#bfdbfe'],
  orange: ['#f97316', '#fed7aa'],
  green: ['#22c55e', '#bbf7d0'],
  purple: ['#a855f7', '#e9d5ff'],
};

const BACKDROPS: [string, string][] = [
  ['#0f172a', '#1e3a5f'],
  ['#1e1b4b', '#3b0764'],
  ['#052e16', '#134e4a'],
  ['#431407', '#1c1917'],
];

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const [top, bottom] = BACKDROPS[s.level % BACKDROPS.length];
  gradientBg(ctx, W, H, top, bottom);
  // Soft glow rings behind the field.
  ctx.globalAlpha = 0.08;
  circle(ctx, W / 2, 330, 220, '#ffffff');
  circle(ctx, W / 2, 330, 140, '#ffffff');
  ctx.globalAlpha = 1;

  // Aim guide.
  if (s.phase === 'aim' && !s.over) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (const [x, y] of aimPath(s)) {
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (const p of s.pegs) {
    const [base, light] = COLORS[p.kind];
    if (p.gone) {
      if (p.pop > 0) {
        ctx.globalAlpha = p.pop / 0.35;
        circle(ctx, p.x, p.y, PEG_R * (1 + (0.35 - p.pop) * 2.5), light);
        ctx.globalAlpha = 1;
      }
      continue;
    }
    if (p.lit) {
      ctx.globalAlpha = 0.35;
      circle(ctx, p.x, p.y, PEG_R + 5, light);
      ctx.globalAlpha = 1;
    }
    circle(ctx, p.x, p.y, PEG_R, p.lit ? light : base);
    circle(ctx, p.x - 3, p.y - 3, 3, p.lit ? '#ffffff' : light);
  }

  // Bucket.
  const bw = bucketWidth(s);
  fillRound(ctx, s.bucketX - bw / 2, BUCKET_Y, bw, 18, 6, '#facc15');
  fillRound(ctx, s.bucketX - bw / 2 + 4, BUCKET_Y + 4, bw - 8, 6, 3, '#a16207');

  // Cannon.
  ctx.save();
  ctx.translate(LX, LY);
  ctx.rotate(s.angle);
  fillRound(ctx, 0, -8, 30, 16, 6, '#cbd5e1');
  fillRound(ctx, 22, -9, 10, 18, 4, '#94a3b8');
  ctx.restore();
  circle(ctx, LX, LY, 18, '#e2e8f0');
  circle(ctx, LX, LY, 11, '#64748b');
  if (s.phase === 'aim') circle(ctx, LX, LY, BALL_R, '#f8fafc');

  if (s.ball) {
    circle(ctx, s.ball.x, s.ball.y, BALL_R, '#f8fafc');
    circle(ctx, s.ball.x - 2, s.ball.y - 2, 2.5, '#ffffff');
  }
  drawSparks(ctx, s.sparks);

  // Balls left, down the left edge.
  for (let i = 0; i < Math.min(s.balls, 14); i++) circle(ctx, 14, 92 + i * 16, 5, '#e2e8f0');
  const m = multiplier(s.orangeHit, s.orangeTotal);
  text(ctx, `×${m}`, W - 28, LY, { size: 20, color: m > 1 ? '#fde047' : 'rgba(255,255,255,0.5)' });
  text(ctx, `${orangeLeft(s)} orange`, W - 44, LY + 24, { size: 11, color: '#fdba74' });
  text(ctx, `Level ${s.level + 1}`, 44, LY, { size: 13, color: 'rgba(255,255,255,0.7)' });

  if (s.bannerT > 0 && s.banner) {
    ctx.globalAlpha = Math.min(1, s.bannerT * 2);
    text(ctx, s.banner, W / 2, 112, { size: 24, color: '#fde047' });
    ctx.globalAlpha = 1;
  }
}
