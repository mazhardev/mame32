import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { H, LINE, ONE_BTN, TWO_BTN, W, rival } from './engine';
import type { State } from './engine';

const GROUND = 200;
const ROPE_Y = 168;

function puller(ctx: CanvasRenderingContext2D, x: number, dir: -1 | 1, lean: number, color: string) {
  // dir -1 faces right (blue pulls left), +1 faces left.
  const tilt = (0.35 + lean * 0.25) * -dir;
  ctx.save();
  ctx.translate(x, GROUND);
  ctx.rotate(tilt);
  fillRound(ctx, -9, -44, 18, 34, 8, color);
  circle(ctx, 0, -54, 10, '#f1c27d');
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(-7, -12, 5, 12);
  ctx.fillRect(2, -12, 5, 12);
  ctx.restore();
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#7dd3fc');
  sky.addColorStop(1, '#e0f2fe');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  if (s.mode === 'pick') {
    ctx.fillStyle = '#65a30d';
    ctx.fillRect(0, 250, W, 50);
    text(ctx, 'Rope Tug', W / 2, 50, { size: 30, color: '#0f172a', weight: 900 });
    text(ctx, 'Tap fast, and tap on HEAVE for a big pull', W / 2, 82, { size: 13, color: '#334155' });
    fillRound(ctx, ONE_BTN.x, ONE_BTN.y, ONE_BTN.w, ONE_BTN.h, 16, '#2563eb');
    text(ctx, '1  vs Computer', W / 2, ONE_BTN.y + ONE_BTN.h / 2, { size: 19, color: '#fff', weight: 900 });
    fillRound(ctx, TWO_BTN.x, TWO_BTN.y, TWO_BTN.w, TWO_BTN.h, 16, '#dc2626');
    text(ctx, '2  Two players', W / 2, TWO_BTN.y + TWO_BTN.h / 2, { size: 19, color: '#fff', weight: 900 });
    text(ctx, 'Blue: A or left side  ·  Red: L or right side', W / 2, 270, { size: 12, color: '#fff', weight: 700 });
    return;
  }
  ctx.fillStyle = '#65a30d';
  ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = '#4d7c0f';
  for (let x = 0; x < W; x += 18) ctx.fillRect(x, GROUND, 2, 6);
  // Mud in the middle and the two winning lines.
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.ellipse(W / 2, GROUND + 14, 46, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(W / 2 - LINE - 2, GROUND - 6, 4, 60);
  ctx.fillRect(W / 2 + LINE - 2, GROUND - 6, 4, 60);
  const fx = W / 2 + s.x;
  const duo = s.mode === 'duo';
  const redColor = duo ? '#dc2626' : rival(s).color;
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(20, ROPE_Y + 8);
  ctx.quadraticCurveTo(W / 2 + s.x, ROPE_Y + 4, W - 20, ROPE_Y + 8);
  ctx.stroke();
  for (let k = 0; k < 3; k++) {
    puller(ctx, fx - 70 - k * 36, -1, s.blue.lean, '#2563eb');
    puller(ctx, fx + 70 + k * 36, 1, s.red.lean, redColor);
  }
  // The flag in the middle of the rope.
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(fx - 2, ROPE_Y - 2, 4, 34);
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.moveTo(fx, ROPE_Y + 30);
  ctx.lineTo(fx + 14, ROPE_Y + 38);
  ctx.lineTo(fx, ROPE_Y + 44);
  ctx.fill();
  drawSparks(ctx, s.sparks);
  fillRound(ctx, 8, 8, W - 16, 34, 10, 'rgba(15,23,42,0.75)');
  if (duo) {
    text(ctx, `Blue ${s.tally[0]}  ·  Red ${s.tally[1]}   (rounds ${s.rounds[0]}-${s.rounds[1]})`, W / 2, 25, { size: 14, color: '#fff', weight: 800 });
  } else {
    text(ctx, `Rounds ${s.rounds[0]}-${s.rounds[1]}  vs  ${rival(s).name}`, 20, 25, { size: 13, color: '#fff', weight: 800, align: 'left' });
    text(ctx, '❤️'.repeat(Math.max(0, s.hearts)), W - 18, 25, { size: 11, align: 'right' });
  }
  // Round clock bar.
  fillRound(ctx, W / 2 - 80, 48, 160, 6, 3, 'rgba(15,23,42,0.25)');
  fillRound(ctx, W / 2 - 80, 48, 160 * Math.max(0, 1 - s.roundT / 25), 6, 3, '#0f172a');
  if (s.cueOpen > 0) {
    fillRound(ctx, W / 2 - 90, 66, 180, 44, 14, '#facc15');
    text(ctx, 'HEAVE!', W / 2, 88, { size: 26, color: '#7c2d12', weight: 900 });
  } else if (s.pauseT > 0 && s.bannerT <= 0) {
    text(ctx, 'Get ready…', W / 2, 88, { size: 18, color: '#0f172a', weight: 800 });
  }
  if (duo) {
    text(ctx, 'Blue taps left', 70, H - 20, { size: 12, color: '#fff', weight: 800 });
    text(ctx, 'Red taps right', W - 70, H - 20, { size: 12, color: '#fff', weight: 800 });
  } else if (s.bannerT <= 0) {
    text(ctx, 'Tap fast! Pull the flag past your white line', W / 2, H - 20, { size: 12, color: '#fff', weight: 800 });
  }
  if (s.bannerT > 0 && s.banner) {
    fillRound(ctx, 40, 66, W - 80, 44, 14, 'rgba(15,23,42,0.9)');
    text(ctx, s.banner, W / 2, 88, { size: s.banner.length > 32 ? 14 : 18, color: '#fff', weight: 900 });
  }
}
