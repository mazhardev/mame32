import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { H, ONE_BTN, R, RING, TWO_BTN, W, rival, ringR } from './engine';
import type { State, Wrestler } from './engine';

function body(ctx: CanvasRenderingContext2D, w: Wrestler, label: string) {
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(w.x + 3, w.y + 5, R, R * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  // Facing arrow: this is where a shove goes.
  ctx.save();
  ctx.translate(w.x, w.y);
  ctx.rotate(w.a);
  ctx.fillStyle = w.cool > 0 ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.moveTo(R + 18, 0);
  ctx.lineTo(R + 4, -8);
  ctx.lineTo(R + 4, 8);
  ctx.closePath();
  ctx.fill();
  // Arms out front.
  circle(ctx, R * 0.7, -R * 0.62, 8, w.color);
  circle(ctx, R * 0.7, R * 0.62, 8, w.color);
  circle(ctx, 0, 0, R, w.color);
  ctx.strokeStyle = w.belt;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, R - 6, 0, Math.PI * 2);
  ctx.stroke();
  // Head with a top knot.
  circle(ctx, 4, 0, 10, '#f1c27d');
  circle(ctx, -2, 0, 5, '#1c1917');
  ctx.restore();
  text(ctx, label, w.x, w.y - R - 10, { size: 10, color: '#fff', weight: 800 });
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#9a3412';
  for (let y = 0; y < H; y += 24) ctx.fillRect(0, y, W, 2);
  if (s.mode === 'pick') {
    text(ctx, 'Sumo Shove', W / 2, 120, { size: 30, color: '#fef3c7', weight: 900 });
    text(ctx, 'One button: shove where you face', W / 2, 156, { size: 14, color: '#fed7aa' });
    fillRound(ctx, ONE_BTN.x, ONE_BTN.y, ONE_BTN.w, ONE_BTN.h, 18, '#2563eb');
    text(ctx, '1  vs Computer', W / 2, ONE_BTN.y + ONE_BTN.h / 2, { size: 20, color: '#fff', weight: 900 });
    fillRound(ctx, TWO_BTN.x, TWO_BTN.y, TWO_BTN.w, TWO_BTN.h, 18, '#dc2626');
    text(ctx, '2  Two players', W / 2, TWO_BTN.y + TWO_BTN.h / 2, { size: 20, color: '#fff', weight: 900 });
    text(ctx, 'Blue: A key or left side', W / 2, 410, { size: 13, color: '#fde68a' });
    text(ctx, 'Red: L key or right side', W / 2, 432, { size: 13, color: '#fde68a' });
    return;
  }
  // The ring: clay with a straw edge that pulls in late in a round.
  circle(ctx, RING.x, RING.y, RING.r + 22, '#d6a35c');
  circle(ctx, RING.x, RING.y, RING.r + 6, '#e9c58b');
  const r = ringR(s);
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(RING.x, RING.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(RING.x - 30, RING.y - 30);
  ctx.lineTo(RING.x + 30, RING.y - 30);
  ctx.moveTo(RING.x - 30, RING.y + 30);
  ctx.lineTo(RING.x + 30, RING.y + 30);
  ctx.stroke();
  const duo = s.mode === 'duo';
  body(ctx, s.p2, duo ? 'RED' : rival(s).name);
  body(ctx, s.p1, duo ? 'BLUE' : 'YOU');
  drawSparks(ctx, s.sparks);
  fillRound(ctx, 8, 8, W - 16, 40, 12, 'rgba(67,20,7,0.85)');
  if (duo) {
    text(ctx, `Blue ${s.tally[0]}  ·  Red ${s.tally[1]}`, W / 2, 28, { size: 16, color: '#fff', weight: 900 });
  } else {
    text(ctx, `Rounds ${s.rounds[0]}-${s.rounds[1]}`, 22, 28, { size: 15, color: '#fff', weight: 800, align: 'left' });
    text(ctx, '❤️'.repeat(Math.max(0, s.hearts)), W - 20, 28, { size: 12, align: 'right' });
  }
  if (duo) {
    fillRound(ctx, 12, H - 74, W / 2 - 18, 60, 16, 'rgba(37,99,235,0.35)');
    fillRound(ctx, W / 2 + 6, H - 74, W / 2 - 18, 60, 16, 'rgba(220,38,38,0.35)');
    text(ctx, 'Blue: tap here', W / 4, H - 44, { size: 13, color: '#fff', weight: 800 });
    text(ctx, 'Red: tap here', (W * 3) / 4, H - 44, { size: 13, color: '#fff', weight: 800 });
  } else if (s.bannerT <= 0) {
    text(ctx, 'Tap when the arrow points at your rival', W / 2, H - 40, { size: 13, color: '#fde68a', weight: 700 });
  }
  if (s.bannerT > 0 && s.banner) {
    fillRound(ctx, 24, 70, W - 48, 50, 16, 'rgba(67,20,7,0.92)');
    text(ctx, s.banner, W / 2, 95, { size: s.banner.length > 26 ? 14 : 19, color: '#fff', weight: 900 });
  }
}
