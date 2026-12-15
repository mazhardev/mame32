import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { BONUS_Y, COURT, H, MID, R, W, tune } from './engine';
import type { State } from './engine';

function person(ctx: CanvasRenderingContext2D, x: number, y: number, shirt: string, ring?: string) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x + 2, y + 4, R, R * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  if (ring) {
    ctx.strokeStyle = ring;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, R + 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  circle(ctx, x, y, R, shirt);
  circle(ctx, x, y - 2, 6.5, '#92400e');
  circle(ctx, x, y - 4, 4.5, '#1c1917');
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  ctx.fillStyle = '#365314';
  ctx.fillRect(0, 0, W, H);
  fillRound(ctx, COURT.x, COURT.y, COURT.w, COURT.h, 6, '#c2803d');
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 2;
  ctx.strokeRect(COURT.x + 2, COURT.y + 2, COURT.w - 4, COURT.h - 4);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(COURT.x, MID);
  ctx.lineTo(COURT.x + COURT.w, MID);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(COURT.x, BONUS_Y);
  ctx.lineTo(COURT.x + COURT.w, BONUS_Y);
  ctx.moveTo(COURT.x, MID - 60);
  ctx.lineTo(COURT.x + COURT.w, MID - 60);
  ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, 'bonus line', COURT.x + COURT.w - 8, BONUS_Y - 8, { size: 10, color: 'rgba(255,255,255,0.8)', align: 'right' });
  for (const d of s.defenders) {
    if (d.out) continue;
    person(ctx, d.x, d.y, d.lungeT > 0 ? '#b91c1c' : '#dc2626', d.touched ? '#facc15' : undefined);
  }
  person(ctx, s.x, s.y, s.dashT > 0 ? '#38bdf8' : '#2563eb', s.dashT > 0 ? '#e0f2fe' : undefined);
  // Benched defenders who are out.
  s.defenders.forEach((d, i) => {
    if (d.out) circle(ctx, COURT.x + 14 + i * 22, COURT.y - 14, 8, 'rgba(220,38,38,0.45)');
  });
  drawSparks(ctx, s.sparks);
  fillRound(ctx, 8, 8, W - 16, 36, 12, 'rgba(54,83,20,0.9)');
  text(ctx, `${s.points}/${s.target} pts`, 22, 26, { size: 15, color: '#fff', weight: 800, align: 'left' });
  text(ctx, `Raids ${s.raidsLeft}`, W / 2, 26, { size: 14, color: '#fef3c7', weight: 800 });
  text(ctx, '❤️'.repeat(Math.max(0, s.hearts)), W - 20, 26, { size: 12, align: 'right' });
  // Breath bar while raiding.
  if (s.crossed) {
    const full = tune(s.difficulty).breath;
    fillRound(ctx, COURT.x, H - 22, COURT.w, 12, 6, 'rgba(0,0,0,0.35)');
    fillRound(ctx, COURT.x, H - 22, Math.max(6, (COURT.w * Math.max(0, s.breath)) / full), 12, 6, s.breath < 3 ? '#f87171' : '#a3e635');
    text(ctx, 'kabaddi kabaddi…', W / 2, H - 30, { size: 11, color: '#ecfccb', weight: 700 });
    const touched = s.defenders.filter((d) => d.touched && !d.out).length;
    if (touched > 0) text(ctx, `+${touched} if you get back`, s.x, s.y + 26, { size: 11, color: '#fef08a', weight: 800 });
  } else if (s.bannerT <= 0) {
    text(ctx, 'Cross the line, touch defenders, get back!', W / 2, H - 18, { size: 12, color: '#ecfccb', weight: 700 });
  }
  if (s.bannerT > 0 && s.banner) {
    fillRound(ctx, 30, 260, W - 60, 56, 16, 'rgba(54,83,20,0.94)');
    text(ctx, s.banner, W / 2, 288, { size: s.banner.length > 24 ? 15 : 20, color: '#fff', weight: 900 });
  }
}
