import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { BOMB_R, H, SCALE, W, destroyed } from './engine';
import type { Piece, State } from './engine';

const FILL: Record<Piece['mat'], string> = {
  glass: 'rgba(186,230,253,0.75)',
  wood: '#b45309',
  stone: '#64748b',
  crate: '#dc2626',
};
const EDGE: Record<Piece['mat'], string> = {
  glass: '#e0f2fe',
  wood: '#78350f',
  stone: '#334155',
  crate: '#7f1d1d',
};

function piece(ctx: CanvasRenderingContext2D, p: Piece) {
  if (p.broken || p.gone) return;
  const pos = p.body.getPosition();
  const x = pos.x * SCALE;
  const y = H - pos.y * SCALE;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-p.body.getAngle());
  const w = p.hw * SCALE * 2;
  const h = p.hh * SCALE * 2;
  fillRound(ctx, -w / 2, -h / 2, w, h, 2, EDGE[p.mat]);
  fillRound(ctx, -w / 2 + 1.5, -h / 2 + 1.5, w - 3, h - 3, 2, FILL[p.mat]);
  if (p.mat === 'crate') text(ctx, '💥', 0, 4, { size: 11, align: 'center' });
  ctx.restore();
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0c4a6e');
  g.addColorStop(1, '#38bdf8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#365314';
  ctx.fillRect(0, H - 4, W, 4);
  for (const p of s.pieces) piece(ctx, p);
  for (const m of s.meteors) {
    if (!m.body.isActive()) continue;
    const pos = m.body.getPosition();
    const x = pos.x * SCALE;
    const y = H - pos.y * SCALE;
    if (Number.isFinite(x) && Number.isFinite(y)) {
      circle(ctx, x, y - 10, 10, 'rgba(251,146,60,0.45)');
      circle(ctx, x, y, 15, '#57534e');
      circle(ctx, x - 4, y - 4, 4, '#78716c');
    }
  }
  for (const b of s.blasts) {
    const k = b.t / 0.4;
    circle(ctx, b.x * SCALE, H - b.y * SCALE, b.r * SCALE * (1.1 - k * 0.5), `rgba(251,146,60,${(0.55 * k).toFixed(3)})`);
  }
  drawSparks(ctx, s.sparks);

  // Aim marker: a ring for a bomb, a drop line for a meteor.
  if (s.phase === 'play') {
    const { x, y } = s.cursor;
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (s.tool === 'bomb') ctx.arc(x, Math.min(y, H - 6), BOMB_R * SCALE, 0, Math.PI * 2);
    else {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    ctx.stroke();
    text(ctx, s.tool === 'bomb' ? '💣' : '☄️', x, y + 6, { size: 18, align: 'center' });
  }

  const pct = Math.round(destroyed(s) * 100);
  const goal = Math.round(s.cfg.target * 100);
  fillRound(ctx, 8, 8, 150, 14, 7, 'rgba(15,23,42,0.55)');
  fillRound(ctx, 8, 8, 1.5 * Math.min(100, pct), 14, 7, pct >= goal ? '#22c55e' : '#f97316');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(8 + 1.5 * goal, 6, 2, 18);
  text(ctx, `${pct}% / ${goal}%`, 166, 20, { size: 12, color: '#f8fafc', weight: 700 });
  const tools = `💣 ${s.bombs}   ☄️ ${s.meteorsLeft}`;
  fillRound(ctx, W - 118, 6, 110, 22, 11, 'rgba(15,23,42,0.55)');
  text(ctx, tools, W - 63, 22, { size: 13, color: '#f8fafc', align: 'center', weight: 700 });
  if (s.banner) {
    fillRound(ctx, W / 2 - 130, H / 2 - 34, 260, 48, 12, 'rgba(15,23,42,0.8)');
    text(ctx, s.banner, W / 2, H / 2 - 4, { size: 20, color: '#fde047', align: 'center', weight: 800 });
  }
}
