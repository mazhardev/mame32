import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { H, HOOK_R, KINDS, SHOP_BTNS, W, capacity, lineLength, maxDepth, quota, screenY, spot, upgradeCost } from './engine';
import type { Fish, State, UpgradeKey } from './engine';

const LABELS: Record<UpgradeKey, [string, string]> = {
  line: ['Longer line', '🧵'],
  hook: ['Bigger hook', '🪝'],
  guard: ['Bump guard', '🛡️'],
};

function fishShape(ctx: CanvasRenderingContext2D, f: Fish, x: number, y: number) {
  const k = KINDS[f.kind];
  const dir = f.vx >= 0 ? 1 : -1;
  ctx.fillStyle = k.color;
  ctx.beginPath();
  ctx.ellipse(x, y, f.r * 1.3, f.r * 0.75, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - dir * f.r * 1.1, y);
  ctx.lineTo(x - dir * f.r * 1.9, y - f.r * 0.7);
  ctx.lineTo(x - dir * f.r * 1.9, y + f.r * 0.7);
  ctx.closePath();
  ctx.fill();
  circle(ctx, x + dir * f.r * 0.7, y - f.r * 0.15, 2.5, '#0f172a');
  if (f.kind >= 4) circle(ctx, x + dir * f.r * 1.4, y - f.r * 0.9, 3, '#fef08a');
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  // Water darkens with depth.
  const top = screenY(s, 0);
  const deep = Math.min(1, s.cam / 1600);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, `rgb(${Math.round(56 - deep * 50)},${Math.round(160 - deep * 130)},${Math.round(220 - deep * 150)})`);
  g.addColorStop(1, `rgb(${Math.round(20 - deep * 16)},${Math.round(80 - deep * 70)},${Math.round(150 - deep * 110)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  if (top > 0) {
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(0, 0, W, top);
    // The little boat.
    fillRound(ctx, W / 2 - 50, top - 22, 100, 22, 10, '#92400e');
    circle(ctx, W / 2 - 14, top - 34, 10, '#f1c27d');
    fillRound(ctx, W / 2 - 22, top - 26, 16, 6, 3, '#2563eb');
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(0, top, W, 3);
  }
  // The sea floor or the end of the line.
  const floorY = screenY(s, spot(s).depth);
  if (floorY < H) {
    ctx.fillStyle = '#78716c';
    ctx.fillRect(0, floorY + 20, W, H);
  }
  const limitY = screenY(s, maxDepth(s));
  if (limitY < H && limitY > 0 && s.phase !== 'shop') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(0, limitY);
    ctx.lineTo(W, limitY);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const f of s.fish) {
    if (f.caught) continue;
    const y = screenY(s, f.d);
    if (y < -30 || y > H + 30) continue;
    fishShape(ctx, f, f.x, y);
  }
  if (s.phase !== 'shop') {
    const hy = screenY(s, s.hd);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(W / 2 + 30, Math.max(0, top - 40));
    ctx.lineTo(s.hx, hy);
    ctx.stroke();
    s.hooked.forEach((f, k) => fishShape(ctx, { ...f, vx: k % 2 ? 1 : -1 }, s.hx + (k % 2 ? 10 : -10), hy + 14 + k * 9));
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.hx, hy, HOOK_R, 0, Math.PI);
    ctx.stroke();
    if (s.guards > 0) {
      ctx.strokeStyle = 'rgba(250,204,21,0.7)';
      ctx.beginPath();
      ctx.arc(s.hx, hy, HOOK_R + 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  drawSparks(ctx, s.sparks);
  fillRound(ctx, 8, 8, W - 16, 52, 12, 'rgba(15,23,42,0.72)');
  text(ctx, spot(s).name, 18, 24, { size: 13, color: '#fff', weight: 800, align: 'left' });
  text(ctx, `Catch ${s.haul}/${quota(s)}  ·  Casts ${s.casts}`, 18, 44, { size: 12, color: '#bae6fd', weight: 700, align: 'left' });
  text(ctx, `🪙 ${s.coins}`, W - 18, 24, { size: 13, color: '#fde68a', weight: 800, align: 'right' });
  text(ctx, '❤️'.repeat(Math.max(0, s.hearts)), W - 18, 44, { size: 10, align: 'right' });
  if (s.phase === 'down' || s.phase === 'up') {
    text(ctx, `${Math.round(s.hd / 10)} m`, W - 18, 76, { size: 12, color: '#fff', weight: 800, align: 'right' });
    text(ctx, `🐟 ${s.hooked.length}/${capacity(s)}`, 18, 76, { size: 12, color: '#fff', weight: 800, align: 'left' });
  }
  if (s.phase === 'shop') {
    fillRound(ctx, 12, 230, W - 24, 270, 18, 'rgba(15,23,42,0.85)');
    text(ctx, `Line ${Math.round(lineLength(s) / 10)} m · Hook ${capacity(s)} fish · Guards ${1 + s.up.guard}`, W / 2, 256, { size: 12, color: '#e0f2fe', weight: 700 });
    text(ctx, `Water here is ${Math.round(spot(s).depth / 10)} m deep`, W / 2, 278, { size: 11, color: '#94a3b8' });
    SHOP_BTNS.forEach((b, i) => {
      if (b.key === 'cast') {
        fillRound(ctx, b.x, b.y, b.w, b.h, 16, s.casts > 0 ? '#16a34a' : '#475569');
        text(ctx, 'Cast! (Space)', b.x + b.w / 2, b.y + b.h / 2, { size: 20, color: '#fff', weight: 900 });
        return;
      }
      const cost = upgradeCost(s, b.key);
      const can = s.coins >= cost;
      fillRound(ctx, b.x, b.y, b.w, b.h, 14, can ? '#1d4ed8' : '#334155');
      const [name, icon] = LABELS[b.key];
      text(ctx, icon, b.x + b.w / 2, b.y + 22, { size: 20 });
      text(ctx, `${i + 1}. ${name}`, b.x + b.w / 2, b.y + 50, { size: 11, color: '#fff', weight: 800 });
      text(ctx, `🪙 ${cost}`, b.x + b.w / 2, b.y + 72, { size: 12, color: can ? '#fde68a' : '#94a3b8', weight: 800 });
    });
  }
  if (s.bannerT > 0 && s.banner) {
    fillRound(ctx, 20, 120, W - 40, 46, 14, 'rgba(15,23,42,0.92)');
    text(ctx, s.banner, W / 2, 143, { size: s.banner.length > 30 ? 13 : 16, color: '#fff', weight: 900 });
  }
}
