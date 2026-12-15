import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { BALL_R, GOAL_BOT, GOAL_DEPTH, GOAL_TOP, H, PAD, W, rival } from './engine';
import type { Car, State } from './engine';

function drawCar(ctx: CanvasRenderingContext2D, c: Car) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.a);
  if (c.boosting) {
    ctx.fillStyle = 'rgba(251,191,36,0.85)';
    ctx.beginPath();
    ctx.moveTo(-15, -5);
    ctx.lineTo(-27 - Math.random() * 6, 0);
    ctx.lineTo(-15, 5);
    ctx.fill();
  }
  ctx.fillStyle = '#111827';
  for (const [wx, wy] of [[-9, -10], [7, -10], [-9, 7], [7, 7]]) ctx.fillRect(wx, wy, 7, 3);
  fillRound(ctx, -15, -9, 30, 18, 6, c.color);
  fillRound(ctx, -3, -7, 10, 14, 3, 'rgba(15,23,42,0.75)');
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(13, -7, 2, 3);
  ctx.fillRect(13, 4, 2, 3);
  ctx.restore();
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, W, H);
  // Striped turf.
  for (let x = PAD; x < W - PAD; x += 40) {
    ctx.fillStyle = Math.floor(x / 40) % 2 ? '#22a052' : '#1f9149';
    ctx.fillRect(x, PAD, Math.min(40, W - PAD - x), H - PAD * 2);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(PAD, PAD, W - PAD * 2, H - PAD * 2);
  ctx.beginPath();
  ctx.moveTo(W / 2, PAD);
  ctx.lineTo(W / 2, H - PAD);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 40, 0, Math.PI * 2);
  ctx.stroke();
  // Goals.
  for (const [x, color] of [[PAD - GOAL_DEPTH, '#fde68a'], [W - PAD, '#fecaca']] as const) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.5;
    ctx.fillRect(x, GOAL_TOP, GOAL_DEPTH, GOAL_BOT - GOAL_TOP);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x, GOAL_TOP - 3, GOAL_DEPTH, 3);
    ctx.fillRect(x, GOAL_BOT, GOAL_DEPTH, 3);
  }
  // Boost pads.
  for (const p of s.pads) {
    circle(ctx, p.x, p.y, 9, p.t > 0 ? 'rgba(148,163,184,0.5)' : '#facc15');
    if (p.t <= 0) text(ctx, '⚡', p.x, p.y + 1, { size: 11 });
  }
  // Ball.
  const b = s.ball;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(b.x + 3, b.y + 4, BALL_R, BALL_R * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, b.x, b.y, BALL_R, '#f8fafc');
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate((b.x + b.y) / BALL_R);
  ctx.fillStyle = '#ec4899';
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const r = k % 2 ? 4 : 9;
    const a = (k / 10) * Math.PI * 2;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.fill();
  ctx.restore();
  drawCar(ctx, s.bot);
  drawCar(ctx, s.me);
  // Boost meter for you.
  fillRound(ctx, 22, H - 13, 80, 8, 4, 'rgba(15,23,42,0.6)');
  fillRound(ctx, 22, H - 13, Math.max(4, 0.8 * s.me.boost), 8, 4, '#facc15');
  drawSparks(ctx, s.sparks);
  fillRound(ctx, W / 2 - 96, 22, 192, 32, 10, 'rgba(15,23,42,0.8)');
  text(ctx, 'You', W / 2 - 74, 38, { size: 12, color: '#5eead4', weight: 800 });
  text(ctx, `${s.goals[0]} : ${s.goals[1]}`, W / 2 - 22, 38, { size: 18, color: '#fff', weight: 900 });
  text(ctx, s.golden ? 'GG' : String(Math.ceil(s.clock)), W / 2 + 22, 38, { size: 14, color: s.clock < 10 ? '#fca5a5' : '#e2e8f0', weight: 800 });
  text(ctx, rival(s).name, W / 2 + 64, 38, { size: 11, color: '#e2e8f0', weight: 800 });
  if (s.bannerT > 0 && s.banner) {
    fillRound(ctx, W / 2 - 150, 120, 300, 46, 14, 'rgba(15,23,42,0.85)');
    text(ctx, s.banner, W / 2, 144, { size: 20, color: '#fff', weight: 900 });
  }
}
