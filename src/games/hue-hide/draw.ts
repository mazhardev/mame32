import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { COLS, FOV, H, HIDER_R, PALETTE, PLAIN, ROWS, SEEKER_R, T, W, WALL, tileAt } from './engine';
import type { Hider, Seeker, State } from './engine';

const SOFT = ['#fca5a5', '#fde68a', '#86efac', '#93c5fd'];

function torch(ctx: CanvasRenderingContext2D, s: State, k: Seeker) {
  const rays = 22;
  ctx.beginPath();
  ctx.moveTo(k.x, k.y);
  for (let i = 0; i <= rays; i++) {
    const a = k.dir - FOV + (2 * FOV * i) / rays;
    let d = SEEKER_R;
    while (d < s.cfg.range && tileAt(s.tiles, k.x + Math.cos(a) * d, k.y + Math.sin(a) * d) !== WALL) d += 6;
    ctx.lineTo(k.x + Math.cos(a) * d, k.y + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fillStyle = k.chasing ? 'rgba(248,113,113,0.28)' : 'rgba(254,249,195,0.3)';
  ctx.fill();
}

function blob(ctx: CanvasRenderingContext2D, h: Hider, time: number) {
  if (h.caught) {
    circle(ctx, h.x, h.y, HIDER_R * 0.8, 'rgba(15,23,42,0.35)');
    text(ctx, '✖', h.x, h.y + 4, { size: 12, color: '#f8fafc', align: 'center' });
    return;
  }
  const wob = h.moving ? Math.sin(time * 18) * 1.2 : 0;
  circle(ctx, h.x, h.y, HIDER_R + wob, h.color === PLAIN ? '#f8fafc' : PALETTE[h.color]);
  circle(ctx, h.x - 3, h.y - 2, 1.8, '#111827');
  circle(ctx, h.x + 3, h.y - 2, 1.8, '#111827');
  if (h.sus > 0.08) {
    text(ctx, h.sus > 0.6 ? '!' : '?', h.x, h.y - HIDER_R - 6, {
      size: 14,
      color: h.sus > 0.6 ? '#ef4444' : '#facc15',
      align: 'center',
      weight: 900,
    });
  }
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, W, H);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const v = s.tiles[r][c];
      if (v === WALL) {
        fillRound(ctx, c * T + 1, r * T + 1, T - 2, T - 2, 5, '#334155');
        continue;
      }
      ctx.fillStyle = PALETTE[v];
      ctx.fillRect(c * T, r * T, T, T);
      ctx.fillStyle = SOFT[v];
      ctx.fillRect(c * T + 3, r * T + 3, T - 6, 2);
    }
  }
  if (s.repaint) {
    const blink = Math.sin(s.repaint.t * 14) > 0;
    for (const [c, r] of s.repaint.cells) {
      ctx.fillStyle = blink ? PALETTE[s.repaint.color] : 'rgba(255,255,255,0.35)';
      ctx.fillRect(c * T + 6, r * T + 6, T - 12, T - 12);
    }
  }
  for (const k of s.seekers) torch(ctx, s, k);
  for (const b of s.bots) blob(ctx, b, s.time);
  blob(ctx, s.player, s.time);
  // A small marker so you can find yourself.
  if (!s.player.caught) text(ctx, '▼', s.player.x, s.player.y - HIDER_R - (s.player.sus > 0.08 ? 20 : 6), { size: 10, color: '#f8fafc', align: 'center' });
  for (const k of s.seekers) {
    circle(ctx, k.x, k.y, SEEKER_R, '#4c1d95');
    circle(ctx, k.x + Math.cos(k.dir) * 5, k.y + Math.sin(k.dir) * 5, 4, '#fef9c3');
  }
  drawSparks(ctx, s.sparks);
  fillRound(ctx, W / 2 - 34, 4, 68, 20, 10, 'rgba(15,23,42,0.7)');
  text(ctx, `${Math.max(0, Math.ceil(s.clock))}s`, W / 2, 19, { size: 14, color: '#f8fafc', align: 'center', weight: 800 });
  if (s.banner) {
    fillRound(ctx, W / 2 - 150, H / 2 - 30, 300, 48, 12, 'rgba(15,23,42,0.85)');
    text(ctx, s.banner, W / 2, H / 2, { size: 20, color: '#fde047', align: 'center', weight: 800 });
  }
}
