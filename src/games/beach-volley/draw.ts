import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { BALL_R, BODY_R, BODY_Y, GROUND, H, NET_TOP, NET_X, W, rival } from './engine';
import type { Player, State } from './engine';

function person(ctx: CanvasRenderingContext2D, p: Player) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(p.x, GROUND + 3, 18, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(p.x - 7, p.y);
  ctx.lineTo(p.x - 5, p.y - 20);
  ctx.moveTo(p.x + 7, p.y);
  ctx.lineTo(p.x + 5, p.y - 20);
  ctx.stroke();
  // Round torso: this is what bumps the ball.
  circle(ctx, p.x, p.y - BODY_Y, BODY_R, p.color);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.arc(p.x - 6, p.y - BODY_Y - 6, 8, 0, Math.PI * 2);
  ctx.fill();
  // Arms up for a spike.
  ctx.strokeStyle = '#c2763a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  const up = p.spikeT > 0 || p.y < GROUND - 20;
  ctx.moveTo(p.x - BODY_R + 4, p.y - BODY_Y);
  ctx.lineTo(p.x - BODY_R - 4, p.y - BODY_Y + (up ? -26 : 14));
  ctx.moveTo(p.x + BODY_R - 4, p.y - BODY_Y);
  ctx.lineTo(p.x + BODY_R + 4, p.y - BODY_Y + (up ? -26 : 14));
  ctx.stroke();
  circle(ctx, p.x, p.y - BODY_Y - BODY_R - 9, 10, '#d9a066');
  fillRound(ctx, p.x - 11, p.y - BODY_Y - BODY_R - 20, 22, 7, 3, p.cap);
  fillRound(ctx, p.x + p.side * 4, p.y - BODY_Y - BODY_R - 16, 12, 4, 2, p.cap);
  circle(ctx, p.x + p.side * 4, p.y - BODY_Y - BODY_R - 9, 1.8, '#111827');
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const sky = ctx.createLinearGradient(0, 0, 0, 150);
  sky.addColorStop(0, '#38bdf8');
  sky.addColorStop(1, '#e0f2fe');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  circle(ctx, 410, 44, 22, '#fde047');
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 150, W, 40);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let x = (s.time * 20) % 40; x < W; x += 40) ctx.fillRect(x, 160 + (x % 3) * 8, 18, 2);
  const sand = ctx.createLinearGradient(0, 190, 0, H);
  sand.addColorStop(0, '#fde68a');
  sand.addColorStop(1, '#f59e0b');
  ctx.fillStyle = sand;
  ctx.fillRect(0, 190, W, H - 190);
  // Net with posts.
  ctx.fillStyle = '#78350f';
  ctx.fillRect(NET_X - 3, NET_TOP - 6, 6, GROUND - NET_TOP + 6);
  ctx.strokeStyle = 'rgba(15,23,42,0.45)';
  ctx.lineWidth = 1;
  for (let y = NET_TOP; y < NET_TOP + 40; y += 6) {
    ctx.beginPath();
    ctx.moveTo(NET_X - 8, y);
    ctx.lineTo(NET_X + 8, y);
    ctx.stroke();
  }
  fillRound(ctx, NET_X - 10, NET_TOP - 4, 20, 5, 2, '#f8fafc');
  person(ctx, s.bot);
  person(ctx, s.me);
  // Ball with coloured panels.
  const b = s.ball;
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath();
  ctx.ellipse(b.x, GROUND + 2, BALL_R, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.x / BALL_R);
  const cols = ['#f8fafc', '#ef4444', '#f8fafc', '#2563eb', '#f8fafc', '#facc15'];
  cols.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, BALL_R, (i / 6) * Math.PI * 2, ((i + 1) / 6) * Math.PI * 2);
    ctx.closePath();
    ctx.fill();
  });
  ctx.restore();
  drawSparks(ctx, s.sparks);
  fillRound(ctx, W / 2 - 96, 8, 192, 30, 10, 'rgba(12,74,110,0.85)');
  text(ctx, 'You', W / 2 - 72, 23, { size: 12, color: '#bae6fd', weight: 800 });
  text(ctx, `${s.points[0]} : ${s.points[1]}`, W / 2 - 8, 23, { size: 17, color: '#fff', weight: 900 });
  text(ctx, rival(s).name, W / 2 + 56, 23, { size: 11, color: '#e0f2fe', weight: 800 });
  if (s.touchSide === 0 && s.touches > 0) text(ctx, `Touches ${s.touches}/3`, 60, 60, { size: 12, color: '#0c4a6e', weight: 800 });
  if (s.bannerT > 0 && s.banner) {
    fillRound(ctx, W / 2 - 150, 70, 300, 46, 14, 'rgba(12,74,110,0.88)');
    text(ctx, s.banner, W / 2, 94, { size: 20, color: '#fff', weight: 900 });
  }
}
