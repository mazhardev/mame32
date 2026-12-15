import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { BALL_R, BAR_Y, GOAL_W, GROUND, H, HEAD_R, W, foot, rival } from './engine';
import type { Player, State } from './engine';

function head(ctx: CanvasRenderingContext2D, p: Player) {
  // Shadow, shoe, then the big head.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(p.x, GROUND + 2, 20, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const f = foot(p);
  fillRound(ctx, f.x - 11, f.y - 6, 22, 11, 5, '#1f2937');
  circle(ctx, p.x, p.y, HEAD_R, p.color);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, HEAD_R, 0, Math.PI * 2);
  ctx.stroke();
  // Headband.
  ctx.fillStyle = p.band;
  ctx.fillRect(p.x - HEAD_R + 2, p.y - 13, HEAD_R * 2 - 4, 7);
  // Face looks toward the goal it attacks.
  const ex = p.x + p.dir * 9;
  circle(ctx, ex - 5, p.y + 1, 5, '#fff');
  circle(ctx, ex + 6, p.y + 1, 5, '#fff');
  circle(ctx, ex - 4 + p.dir * 1.5, p.y + 2, 2.4, '#111827');
  circle(ctx, ex + 7 + p.dir * 1.5, p.y + 2, 2.4, '#111827');
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ex + 1, p.y + 10, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

function goal(ctx: CanvasRenderingContext2D, x: number, back: number) {
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x, BAR_Y, GOAL_W, GROUND - BAR_Y);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  for (let y = BAR_Y + 10; y < GROUND; y += 10) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + GOAL_W, y);
    ctx.stroke();
  }
  for (let gx = x + 6; gx < x + GOAL_W; gx += 8) {
    ctx.beginPath();
    ctx.moveTo(gx, BAR_Y);
    ctx.lineTo(gx, GROUND);
    ctx.stroke();
  }
  fillRound(ctx, x, BAR_Y - 4, GOAL_W, 7, 3, '#f8fafc');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(back, BAR_Y, 4, GROUND - BAR_Y);
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, '#38bdf8');
  sky.addColorStop(1, '#bae6fd');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // Stands with a dotted crowd.
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 96, W, 60);
  const dots = ['#f87171', '#facc15', '#4ade80', '#60a5fa', '#f472b6', '#fb923c'];
  for (let i = 0; i < 64; i++) {
    const x = (i * 37) % W;
    const y = 104 + ((i * 13) % 44) + Math.sin(s.time * 6 + i) * (s.bannerT > 0 ? 2 : 0.5);
    circle(ctx, x + 4, y, 4, dots[i % dots.length]);
  }
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(0, 156, W, H - 156);
  for (let x = 0; x < W; x += 60) {
    ctx.fillStyle = x % 120 === 0 ? '#15803d' : '#16a34a';
    ctx.fillRect(x, 156, 60, GROUND - 156);
  }
  ctx.fillStyle = '#a16207';
  ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2, 156);
  ctx.lineTo(W / 2, GROUND);
  ctx.stroke();
  goal(ctx, 0, 0);
  goal(ctx, W - GOAL_W, W - 4);
  head(ctx, s.bot);
  head(ctx, s.me);
  // The ball.
  const b = s.ball;
  circle(ctx, b.x, b.y, BALL_R, '#fff');
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.x / BALL_R);
  circle(ctx, 0, 0, 3.5, '#111827');
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    circle(ctx, Math.cos(a) * 7.5, Math.sin(a) * 7.5, 2, '#111827');
  }
  ctx.restore();
  drawSparks(ctx, s.sparks);
  // Scoreboard.
  fillRound(ctx, W / 2 - 96, 8, 192, 34, 10, 'rgba(15,23,42,0.85)');
  text(ctx, 'You', W / 2 - 74, 25, { size: 12, color: '#fde68a', weight: 800 });
  text(ctx, `${s.goals[0]} : ${s.goals[1]}`, W / 2 - 22, 25, { size: 18, color: '#fff', weight: 900 });
  text(ctx, s.golden ? 'GG' : String(Math.ceil(s.clock)), W / 2 + 22, 25, { size: 14, color: s.clock < 10 ? '#fca5a5' : '#e2e8f0', weight: 800 });
  text(ctx, rival(s).name, W / 2 + 64, 25, { size: 11, color: '#e2e8f0', weight: 800 });
  if (s.bannerT > 0 && s.banner) {
    fillRound(ctx, W / 2 - 150, 56, 300, 46, 14, 'rgba(15,23,42,0.85)');
    text(ctx, s.banner, W / 2, 80, { size: 20, color: '#fff', weight: 900 });
  }
}
