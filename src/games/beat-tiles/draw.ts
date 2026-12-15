import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { SONGS } from './songs';
import { BASE, H, LANES, LANE_COLORS, LANE_W, W, tileBottom, tileTop } from './engine';
import type { State } from './engine';

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1e1b4b');
  g.addColorStop(1, '#0f0a1f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let l = 0; l < LANES; l++) {
    const fl = s.flash.find((f) => f.lane === l);
    if (fl) {
      ctx.fillStyle = fl.bad ? `rgba(239,68,68,${fl.t})` : `rgba(255,255,255,${fl.t * 0.4})`;
      ctx.fillRect(l * LANE_W, 0, LANE_W, H);
    }
    ctx.fillStyle = LANE_COLORS[l];
    ctx.globalAlpha = 0.12;
    ctx.fillRect(l * LANE_W + LANE_W / 2 - 1, 0, 2, H);
    ctx.globalAlpha = 1;
  }
  // Hit line.
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, BASE - 18, W, 36);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillRect(0, BASE - 1, W, 2);
  for (const t of s.tiles) {
    const bottom = tileBottom(s, t);
    const top = tileTop(s, t);
    if (bottom < -10 || top > H + 10) continue;
    const x = t.lane * LANE_W + 6;
    const w = LANE_W - 12;
    const col = LANE_COLORS[t.lane];
    if (t.hit) {
      if (t.glow > 0) {
        ctx.globalAlpha = t.glow / 0.35;
        fillRound(ctx, x - 4, top - 4, w + 8, bottom - top + 8, 14, col);
        ctx.globalAlpha = 1;
      }
      continue;
    }
    fillRound(ctx, x, top, w, bottom - top, 12, t.missed ? '#7f1d1d' : col);
    fillRound(ctx, x + 5, top + 5, w - 10, Math.min(16, bottom - top - 10), 8, 'rgba(255,255,255,0.35)');
    circle(ctx, x + w / 2, bottom - 18, 6, 'rgba(15,10,31,0.45)');
  }
  drawSparks(ctx, s.sparks);
  // Header.
  const song = SONGS[s.levelIndex];
  const total = s.tiles.length;
  const done = s.tiles.filter((t) => t.hit || t.missed).length;
  fillRound(ctx, 8, 8, W - 16, 40, 12, 'rgba(15,10,31,0.75)');
  text(ctx, `♪ ${song.title}`, 18, 22, { size: 14, color: '#e0e7ff', weight: 800, align: 'left' });
  text(ctx, `${'♥'.repeat(Math.max(0, s.lives))}${'♡'.repeat(Math.max(0, s.livesMax - s.lives))}`, W - 18, 22, { size: 14, color: '#f472b6', weight: 800, align: 'right' });
  fillRound(ctx, 18, 36, W - 36, 5, 3, 'rgba(255,255,255,0.15)');
  fillRound(ctx, 18, 36, Math.max(5, ((W - 36) * done) / Math.max(1, total)), 5, 3, '#a78bfa');
  if (s.combo >= 5) text(ctx, `${s.combo} combo`, W / 2, BASE + 52, { size: 20, color: '#facc15', weight: 900 });
  if (s.bannerT > 0) {
    fillRound(ctx, 40, 230, W - 80, 90, 18, 'rgba(15,10,31,0.92)');
    text(ctx, song.title, W / 2, 262, { size: 24, color: '#fff', weight: 900 });
    text(ctx, `${Math.round(song.bpm)} bpm · tap the tiles as they reach the line`, W / 2, 296, { size: 12, color: '#c4b5fd' });
  }
  if (s.endT > 0) {
    fillRound(ctx, 50, 250, W - 100, 64, 16, 'rgba(21,128,61,0.92)');
    text(ctx, s.slips === 0 ? 'Flawless!' : 'Song done!', W / 2, 282, { size: 24, color: '#fff', weight: 900 });
  }
}
