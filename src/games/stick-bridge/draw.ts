import { circle, drawSparks, fillRound, gradientBg, text } from '../_shared/arcade/draw';
import { H, HERO_W, PERFECT, TOP, W, stickBase } from './engine';
import type { State } from './engine';

const SKIES: [string, string][] = [
  ['#7dd3fc', '#e0f2fe'],
  ['#fb923c', '#fde68a'],
  ['#6d28d9', '#f0abfc'],
  ['#0f172a', '#334155'],
];

function hills(ctx: CanvasRenderingContext2D, cam: number, k: number, y: number, color: string, amp: number) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 12) {
    const wx = x + cam * k;
    ctx.lineTo(x, y - amp * (0.5 + 0.5 * Math.sin(wx / 70) * Math.cos(wx / 131)));
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
}

/** The hero: an original round orange cat with a striped tail. */
function hero(ctx: CanvasRenderingContext2D, x: number, y: number, walking: boolean, t: number) {
  const bob = walking ? Math.abs(Math.sin(t * 14)) * 2 : 0;
  const by = y - 14 - bob;
  ctx.strokeStyle = '#ea580c';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 8, by + 6);
  ctx.quadraticCurveTo(x - 20, by + 2, x - 16, by - 10);
  ctx.stroke();
  fillRound(ctx, x - HERO_W / 2, by - 8, HERO_W, 20, 9, '#f97316');
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.moveTo(x - 10, by - 4);
  ctx.lineTo(x - 7, by - 15);
  ctx.lineTo(x - 2, by - 6);
  ctx.moveTo(x + 10, by - 4);
  ctx.lineTo(x + 7, by - 15);
  ctx.lineTo(x + 2, by - 6);
  ctx.fill();
  fillRound(ctx, x - 7, by + 2, 14, 8, 4, '#fed7aa');
  circle(ctx, x - 4, by - 1, 2, '#1f2937');
  circle(ctx, x + 5, by - 1, 2, '#1f2937');
  fillRound(ctx, x - 9, by + 11, 6, 4, 2, '#c2410c');
  fillRound(ctx, x + 3, by + 11, 6, 4, 2, '#c2410c');
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const sky = SKIES[Math.floor(s.crossed / 12) % SKIES.length];
  gradientBg(ctx, W, H, sky[0], sky[1]);
  const night = sky === SKIES[3];
  const wrap = (v: number) => ((v % W) + W) % W;
  if (night) for (let i = 0; i < 40; i++) circle(ctx, wrap(i * 83.7 - s.cam * 0.05), (i * 47.3) % (TOP - 120), 1.2, '#e2e8f0');
  else circle(ctx, W - 70, 110, 34, sky === SKIES[0] ? '#fef9c3' : '#fef3c7');
  hills(ctx, s.cam, 0.15, TOP - 70, night ? '#1e293b' : 'rgba(30,64,120,0.25)', 60);
  hills(ctx, s.cam, 0.35, TOP - 20, night ? '#111827' : 'rgba(20,50,90,0.35)', 45);

  ctx.save();
  ctx.translate(-s.cam, 0);
  for (const p of s.pillars) {
    ctx.fillStyle = night ? '#020617' : '#1e1b2e';
    ctx.fillRect(p.x, TOP, p.w, H - TOP);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(p.x + p.w / 2 - PERFECT, TOP, PERFECT * 2, 5);
  }
  // Stick, pivoting at the edge of the hero's pillar.
  if (s.stickLen > 0) {
    const bx = stickBase(s);
    const a = (s.stickAngle * Math.PI) / 180;
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 4;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(bx, TOP);
    ctx.lineTo(bx + Math.sin(a) * s.stickLen, TOP - Math.cos(a) * s.stickLen);
    ctx.stroke();
  }
  hero(ctx, s.heroX, TOP + s.heroY, s.phase === 'walk', s.time);
  drawSparks(ctx, s.sparks);
  ctx.restore();

  text(ctx, String(s.score), W / 2, 70, { size: 46, color: night ? '#f8fafc' : '#0f172a', weight: 800 });
  if (s.phase === 'wait' && s.crossed === 0) {
    text(ctx, 'Hold to grow the stick', W / 2, 140, { size: 16, color: night ? '#e2e8f0' : '#1e293b' });
    text(ctx, 'Let go to drop it across', W / 2, 162, { size: 16, color: night ? '#e2e8f0' : '#1e293b' });
  }
  if (s.bannerT > 0 && s.banner) {
    ctx.globalAlpha = Math.min(1, s.bannerT * 2);
    fillRound(ctx, W / 2 - 92, 104, 184, 34, 10, 'rgba(15,23,42,0.8)');
    text(ctx, s.banner, W / 2, 121, { size: 17, color: '#fde047', weight: 800 });
    ctx.globalAlpha = 1;
  }
}
