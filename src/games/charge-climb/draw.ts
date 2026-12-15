import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { H, MAX_CHARGE, PS, THEMES, W } from './engine';
import type { State } from './engine';

const WALLS = ['#365314', '#7f1d1d', '#a16207', '#0e7490', '#7c2d12', '#1e40af'];
const LEDGE = ['#84cc16', '#f87171', '#fcd34d', '#a5f3fc', '#fb923c', '#e0e7ff'];

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const t = s.tower;
  const theme = s.levelIndex % THEMES.length;
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0f172a');
  bg.addColorStop(1, WALLS[theme]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // Bricks in the back wall.
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let y = -(s.camY % 40); y < H; y += 40) {
    for (let x = ((Math.floor((s.camY + y) / 40) % 2) * 30) - 30; x < W; x += 60) ctx.fillRect(x + 2, y + 2, 56, 36);
  }
  ctx.save();
  ctx.translate(0, -s.camY);
  for (const p of t.plats) {
    if (p.y > s.camY + H || p.y + p.h < s.camY) continue;
    fillRound(ctx, p.x, p.y, p.w, p.h, 4, p === t.goal ? '#eab308' : '#334155');
    ctx.fillStyle = p === t.goal ? '#fde047' : LEDGE[theme];
    ctx.fillRect(p.x + 2, p.y, p.w - 4, 3);
  }
  // Crown on the goal.
  text(ctx, '👑', t.goal.x + t.goal.w / 2, t.goal.y - 22, { size: 26, color: '#000' });
  // The jelly cube.
  const p = s.p;
  const squeeze = s.charging ? (s.charge / MAX_CHARGE) * 0.35 : s.squash * 0.25;
  const w = PS * (1 + squeeze);
  const h = PS * (1 - squeeze);
  fillRound(ctx, p.x + PS / 2 - w / 2, p.y + PS - h, w, h, 6, '#22d3ee');
  circle(ctx, p.x + PS / 2 - 4 + s.dir * 2, p.y + PS - h + 6, 2, '#0f172a');
  circle(ctx, p.x + PS / 2 + 4 + s.dir * 2, p.y + PS - h + 6, 2, '#0f172a');
  ctx.restore();
  drawSparks(ctx, s.sparks);
  // Charge meter.
  if (s.charging) {
    const k = s.charge / MAX_CHARGE;
    fillRound(ctx, 20, H - 30, W - 40, 12, 6, 'rgba(255,255,255,0.15)');
    fillRound(ctx, 20, H - 30, Math.max(12, (W - 40) * k), 12, 6, k > 0.85 ? '#f43f5e' : '#22d3ee');
    text(ctx, s.dir < 0 ? '◀' : s.dir > 0 ? '▶' : '▲', W / 2, H - 46, { size: 18, color: '#fff', weight: 800 });
  }
  const screen = Math.min(t.screens, Math.floor((t.height - (p.y + PS)) / H) + 1);
  text(ctx, `${THEMES[theme]} · floor ${screen}/${t.screens}`, 12, 20, { size: 13, color: '#e2e8f0', weight: 700, align: 'left' });
  text(ctx, `Jumps ${s.jumps}`, W - 12, 20, { size: 13, color: '#94a3b8', weight: 700, align: 'right' });
  if (s.topT > 0) text(ctx, 'Crown reached!', W / 2, 200, { size: 30, color: '#fde047', weight: 800 });
  if (s.bannerT > 0) {
    fillRound(ctx, 40, 230, W - 80, 90, 18, 'rgba(15,23,42,0.9)');
    text(ctx, `Tower ${s.levelIndex + 1}`, W / 2, 262, { size: 14, color: '#a5f3fc', weight: 700 });
    text(ctx, s.banner, W / 2, 294, { size: 26, color: '#fff', weight: 800 });
  }
}
