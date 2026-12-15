import { circle, drawSparks, fillRound, gradientBg, text } from '../_shared/arcade/draw';
import { BEE_R, DOG_R, H, HIVE_R, LINE_T, W } from './engine';
import type { State } from './engine';
import { GROUND, LEVELS } from './levels';

function dog(ctx: CanvasRenderingContext2D, x: number, y: number, scared: boolean) {
  circle(ctx, x - 13, y - 8, 7, '#92400e');
  circle(ctx, x + 13, y - 8, 7, '#92400e');
  circle(ctx, x, y, DOG_R, '#d6a36b');
  circle(ctx, x, y + 6, 8, '#f3d7b0');
  circle(ctx, x - 6, y - 4, scared ? 3.5 : 2.5, '#1c1917');
  circle(ctx, x + 6, y - 4, scared ? 3.5 : 2.5, '#1c1917');
  circle(ctx, x, y + 3, 3, '#1c1917');
}

function hive(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#78350f';
  ctx.fillRect(x - 2, y - HIVE_R - 14, 4, 14);
  circle(ctx, x, y, HIVE_R, '#f59e0b');
  ctx.fillStyle = '#b45309';
  for (let k = -1; k <= 1; k++) ctx.fillRect(x - HIVE_R + 3, y + k * 8 - 1.5, HIVE_R * 2 - 6, 3);
  circle(ctx, x, y + 10, 4, '#451a03');
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const l = LEVELS[s.levelIndex];
  gradientBg(ctx, W, H, '#bae6fd', '#e0f2fe');
  ctx.fillStyle = '#65a30d';
  ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = '#4d7c0f';
  ctx.fillRect(0, GROUND, W, 5);
  ctx.strokeStyle = '#57534e';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (const w of l.walls) {
    ctx.beginPath();
    ctx.moveTo(w.x1, w.y1);
    ctx.lineTo(w.x2, w.y2);
    ctx.stroke();
  }
  for (const h of l.hives) hive(ctx, h.x, h.y);
  dog(ctx, l.dog.x, l.dog.y, s.phase !== 'draw');
  if (s.line.length > 1) {
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = LINE_T;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(s.line[0].x, s.line[0].y);
    for (let k = 1; k < s.line.length; k++) ctx.lineTo(s.line[k].x, s.line[k].y);
    ctx.stroke();
  } else if (s.line.length === 1) {
    circle(ctx, s.line[0].x, s.line[0].y, LINE_T / 2, '#1e293b');
  }
  for (const b of s.bees) {
    if (b.delay > 0) continue;
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(b.x - 4, b.y - BEE_R - 3, 3, 3);
    ctx.fillRect(b.x + 1, b.y - BEE_R - 3, 3, 3);
    circle(ctx, b.x, b.y, BEE_R, '#facc15');
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(b.x - 1, b.y - BEE_R + 1, 2, BEE_R * 2 - 2);
  }
  drawSparks(ctx, s.sparks);
  // Ink bar.
  const left = Math.max(0, 1 - s.inkUsed / Math.max(1, s.inkMax));
  fillRound(ctx, 20, 14, W - 40, 12, 6, 'rgba(15,23,42,0.18)');
  fillRound(ctx, 20, 14, Math.max(12, (W - 40) * left), 12, 6, left > 0.25 ? '#2563eb' : '#dc2626');
  text(ctx, 'Ink', 24, 40, { size: 12, color: '#1e3a8a', weight: 700, align: 'left' });
  if (s.phase === 'draw' && s.bannerT <= 0) {
    text(ctx, s.line.length ? 'Lift your finger to set the shield' : 'Draw one line to guard the puppy', W / 2, 60, { size: 15, color: '#0f172a', weight: 700 });
  }
  if (s.phase === 'swarm') {
    const t = Math.max(0, Math.ceil(s.survive - s.timer));
    text(ctx, `Hold on ${t}s`, W / 2, 60, { size: 22, color: '#0f172a', weight: 800 });
  }
  if (s.phase === 'done') {
    text(ctx, s.stung ? 'Ouch!' : 'Safe! 🐶', W / 2, 220, { size: 36, color: s.stung ? '#b91c1c' : '#15803d', weight: 800 });
  }
  if (s.bannerT > 0) {
    fillRound(ctx, 40, 240, W - 80, 90, 18, 'rgba(15,23,42,0.82)');
    text(ctx, `Level ${s.levelIndex + 1}`, W / 2, 272, { size: 15, color: '#bae6fd', weight: 700 });
    text(ctx, s.banner, W / 2, 304, { size: 26, color: '#fff', weight: 800 });
  }
}
