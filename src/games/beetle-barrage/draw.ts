import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { CELL, COLS, H, ROWS, W, ZONE, segmentXY } from './engine';
import type { State } from './engine';

const CAPS = ['#ef4444', '#f97316', '#eab308', '#ec4899'];

export function render(ctx: CanvasRenderingContext2D, s: State) {
  ctx.fillStyle = '#052e16';
  ctx.fillRect(0, 0, W, H);
  // Grass texture and the player's patch.
  ctx.fillStyle = 'rgba(134,239,172,0.05)';
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if ((r * 7 + c * 3) % 5 === 0) ctx.fillRect(c * CELL + 6, r * CELL + 8, 2, 5);
  ctx.fillStyle = 'rgba(253,224,71,0.06)';
  ctx.fillRect(0, ZONE * CELL, W, H - ZONE * CELL);

  const cap = CAPS[s.wave % CAPS.length];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const hp = s.mush[r * COLS + c];
      if (!hp) continue;
      const x = c * CELL + CELL / 2;
      const y = r * CELL + CELL / 2;
      const k = hp / 3;
      fillRound(ctx, x - 3, y, 6, 7 * k + 1, 2, '#fef3c7');
      ctx.fillStyle = cap;
      ctx.beginPath();
      ctx.arc(x, y + 1, 8 * (0.5 + k * 0.5), Math.PI, 0);
      ctx.fill();
      circle(ctx, x - 3, y - 2, 1.5, '#fff7ed');
    }

  // Beetle chain.
  for (let i = s.segments.length - 1; i >= 0; i--) {
    const g = s.segments[i];
    const p = segmentXY(s, g);
    const legs = Math.sin(s.time * 20 + i) * 2;
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x - 7, p.y - 3 + legs);
    ctx.lineTo(p.x + 7, p.y + 3 - legs);
    ctx.moveTo(p.x - 7, p.y + 3 - legs);
    ctx.lineTo(p.x + 7, p.y - 3 + legs);
    ctx.stroke();
    circle(ctx, p.x, p.y, 7.5, g.head ? '#a3e635' : '#4ade80');
    circle(ctx, p.x - 2, p.y - 2, 2.5, 'rgba(255,255,255,0.45)');
    if (g.head) {
      circle(ctx, p.x + g.dir * 3, p.y - 2, 2, '#052e16');
      circle(ctx, p.x + g.dir * 3, p.y + 2, 2, '#052e16');
    }
  }

  if (s.spider) {
    const sp = s.spider;
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = -1; k <= 1; k += 2) {
      for (let j = 0; j < 3; j++) {
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(sp.x + k * 12, sp.y - 6 + j * 6 + Math.sin(s.time * 15 + j) * 2);
      }
    }
    ctx.stroke();
    circle(ctx, sp.x, sp.y, 7, '#a21caf');
    circle(ctx, sp.x - 2, sp.y - 2, 1.5, '#fde047');
    circle(ctx, sp.x + 2, sp.y - 2, 1.5, '#fde047');
  }
  if (s.flea) {
    circle(ctx, s.flea.x, s.flea.y, 6, '#fb923c');
    circle(ctx, s.flea.x, s.flea.y - 6, 3, '#fdba74');
  }

  if (s.bullet) fillRound(ctx, s.bullet.x - 1.5, s.bullet.y - 7, 3, 9, 1.5, '#fde047');

  if (s.dead <= 0) {
    // The shooter: a little garden gnome cannon.
    fillRound(ctx, s.px - 7, s.py - 4, 14, 10, 4, '#38bdf8');
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(s.px, s.py - 14);
    ctx.lineTo(s.px - 6, s.py - 3);
    ctx.lineTo(s.px + 6, s.py - 3);
    ctx.fill();
    circle(ctx, s.px, s.py + 1, 2.5, '#fcd9b6');
  }
  drawSparks(ctx, s.sparks);
  for (let i = 0; i < s.lives - 1 && i < 6; i++) text(ctx, '▲', 12 + i * 14, H - 8, { size: 10, color: '#38bdf8' });
  if (s.bannerT > 0 && s.banner) {
    ctx.globalAlpha = Math.min(1, s.bannerT * 2);
    text(ctx, s.banner, W / 2, H / 2, { size: 22, color: '#fde047' });
    ctx.globalAlpha = 1;
  }
}
