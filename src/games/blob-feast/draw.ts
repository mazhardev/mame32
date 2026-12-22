import { circle, fillRound, text } from '../_shared/arcade/draw';
import { H, THORN_R, W, WORLD, centre, leaderboard, radius, viewScale } from './engine';
import type { State } from './engine';

function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function thorn(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#16a34a';
  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let k = 0; k <= 36; k++) {
    const a = (k / 36) * Math.PI * 2;
    const r = k % 2 ? THORN_R : THORN_R * 1.18;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const k = viewScale(s);
  const me = centre(s, 0);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(k, k);
  ctx.translate(-me.x, -me.y);
  // Grid, clipped to what is on screen.
  const x0 = me.x - W / 2 / k;
  const y0 = me.y - H / 2 / k;
  const x1 = me.x + W / 2 / k;
  const y1 = me.y + H / 2 / k;
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1 / k;
  ctx.beginPath();
  for (let x = Math.max(0, Math.floor(x0 / 50) * 50); x <= Math.min(WORLD, x1); x += 50) {
    ctx.moveTo(x, Math.max(0, y0));
    ctx.lineTo(x, Math.min(WORLD, y1));
  }
  for (let y = Math.max(0, Math.floor(y0 / 50) * 50); y <= Math.min(WORLD, y1); y += 50) {
    ctx.moveTo(Math.max(0, x0), y);
    ctx.lineTo(Math.min(WORLD, x1), y);
  }
  ctx.stroke();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4 / k;
  ctx.strokeRect(0, 0, WORLD, WORLD);
  const visible = (x: number, y: number, r: number) => x + r > x0 && x - r < x1 && y + r > y0 && y - r < y1;
  for (const p of s.pellets) {
    if (!visible(p.x, p.y, 6)) continue;
    circle(ctx, p.x, p.y, p.mass > 1 ? 6 : 4, `hsl(${p.hue},80%,60%)`);
  }
  const cells = [...s.cells].sort((a, b) => a.mass - b.mass);
  for (const c of cells) {
    const r = radius(c.mass);
    if (!visible(c.x, c.y, r)) continue;
    const o = s.owners[c.owner];
    circle(ctx, c.x, c.y, r, shade(o.color, 0.78));
    circle(ctx, c.x, c.y, r - Math.max(2, r * 0.08), o.color);
    if (r > 16) {
      const size = Math.max(10, Math.min(30, r * 0.4));
      text(ctx, o.name, c.x, c.y - size * 0.15, { size, color: '#fff', weight: 800 });
      if (r > 30) text(ctx, String(Math.floor(c.mass)), c.x, c.y + size * 0.85, { size: size * 0.6, color: 'rgba(255,255,255,0.85)', weight: 700 });
    }
  }
  for (const t of s.thorns) if (visible(t.x, t.y, THORN_R * 1.2)) thorn(ctx, t.x, t.y);
  ctx.restore();

  // Leaderboard.
  const board = leaderboard(s).slice(0, 5);
  fillRound(ctx, W - 132, 8, 124, 26 + board.length * 18, 10, 'rgba(15,23,42,0.72)');
  text(ctx, 'Leaders', W - 70, 21, { size: 12, color: '#fde047', weight: 800 });
  board.forEach((e, i) => {
    const o = s.owners[e.owner];
    text(ctx, `${i + 1}. ${o.name}`, W - 124, 40 + i * 18, { size: 12, color: e.owner === 0 ? '#7dd3fc' : '#f1f5f9', align: 'left', weight: e.owner === 0 ? 800 : 600 });
    text(ctx, String(Math.floor(e.mass)), W - 14, 40 + i * 18, { size: 11, color: '#cbd5e1', align: 'right', weight: 600 });
  });
  // Mini map.
  const mm = 70;
  fillRound(ctx, 8, H - mm - 8, mm, mm, 8, 'rgba(15,23,42,0.55)');
  circle(ctx, 8 + (me.x / WORLD) * mm, H - mm - 8 + (me.y / WORLD) * mm, 3, '#7dd3fc');
  const left = Math.max(0, Math.ceil(s.duration - s.time));
  text(ctx, `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, 44, 20, { size: 18, color: '#0f172a', weight: 800 });
}
