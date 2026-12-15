import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { CAR_R, H, PAD, RAM_COOL, W, arena, me } from './engine';
import type { Car, State } from './engine';

function drawCar(ctx: CanvasRenderingContext2D, c: Car, mine: boolean) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.a);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(-CAR_R + 2, -CAR_R * 0.7 + 3, CAR_R * 2, CAR_R * 1.4);
  const body = !c.alive ? '#44403c' : c.flash > 0 ? '#fff' : c.color;
  fillRound(ctx, -CAR_R, -CAR_R * 0.7, CAR_R * 2, CAR_R * 1.4, 5, body);
  // Front bumper is the armoured end.
  ctx.fillStyle = c.alive ? '#cbd5e1' : '#57534e';
  ctx.fillRect(CAR_R - 4, -CAR_R * 0.7, 4, CAR_R * 1.4);
  fillRound(ctx, -2, -CAR_R * 0.5, 9, CAR_R, 3, c.alive ? 'rgba(15,23,42,0.6)' : '#292524');
  ctx.fillStyle = '#111827';
  ctx.fillRect(-CAR_R + 2, -CAR_R * 0.7 - 3, 7, 3);
  ctx.fillRect(-CAR_R + 2, CAR_R * 0.7, 7, 3);
  ctx.fillRect(CAR_R - 10, -CAR_R * 0.7 - 3, 7, 3);
  ctx.fillRect(CAR_R - 10, CAR_R * 0.7, 7, 3);
  ctx.restore();
  if (!c.alive) {
    circle(ctx, c.x - 3, c.y - 10, 6, 'rgba(120,113,108,0.5)');
    circle(ctx, c.x + 4, c.y - 18, 8, 'rgba(120,113,108,0.35)');
    return;
  }
  if (c.hp < c.maxHp * 0.35) circle(ctx, c.x - 6, c.y - 12, 5, 'rgba(100,100,100,0.5)');
  // Health bar above each car.
  fillRound(ctx, c.x - 15, c.y - 26, 30, 4, 2, 'rgba(0,0,0,0.4)');
  fillRound(ctx, c.x - 15, c.y - 26, 30 * Math.max(0, c.hp / c.maxHp), 4, 2, mine ? '#2dd4bf' : '#f87171');
  if (mine) text(ctx, 'YOU', c.x, c.y + 24, { size: 9, color: '#fff', weight: 900 });
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(0, 0, W, H);
  fillRound(ctx, PAD - 6, PAD - 6, W - (PAD - 6) * 2, H - (PAD - 6) * 2, 14, '#facc15');
  ctx.fillStyle = '#a8a29e';
  ctx.fillRect(PAD, PAD, W - PAD * 2, H - PAD * 2);
  ctx.fillStyle = '#9ca3af';
  for (let k = 0; k < 40; k++) {
    const x = PAD + ((k * 97) % (W - PAD * 2));
    const y = PAD + ((k * 53) % (H - PAD * 2));
    ctx.fillRect(x, y, 3, 3);
  }
  for (const p of arena(s).pillars) {
    circle(ctx, p.x, p.y, p.r, '#292524');
    circle(ctx, p.x, p.y, p.r - 6, '#57534e');
    circle(ctx, p.x, p.y, p.r - 12, '#292524');
  }
  if (s.wrench) {
    circle(ctx, s.wrench.x, s.wrench.y, 11, '#22c55e');
    text(ctx, '🔧', s.wrench.x, s.wrench.y + 1, { size: 13 });
  }
  s.cars.forEach((c, i) => {
    if (!c.alive) drawCar(ctx, c, i === 0);
  });
  s.cars.forEach((c, i) => {
    if (c.alive) drawCar(ctx, c, i === 0);
  });
  drawSparks(ctx, s.sparks);
  const left = s.cars.slice(1).filter((c) => c.alive).length;
  fillRound(ctx, 8, 4, W - 16, 22, 8, 'rgba(0,0,0,0.6)');
  text(ctx, `${arena(s).name} · ${left} left`, 16, 15, { size: 11, color: '#fff', weight: 800, align: 'left' });
  text(ctx, `⏱ ${Math.max(0, Math.ceil(s.clock))}`, W / 2, 15, { size: 11, color: '#fde68a', weight: 800 });
  text(ctx, '❤️'.repeat(Math.max(0, s.hearts)), W - 16, 15, { size: 9, align: 'right' });
  const m = me(s);
  const ready = m.ramT <= 0;
  fillRound(ctx, W - 92, H - 26, 80, 18, 8, ready ? '#f97316' : 'rgba(0,0,0,0.5)');
  text(ctx, ready ? 'RAM ready' : `RAM ${Math.round((1 - m.ramT / RAM_COOL) * 100)}%`, W - 52, H - 17, { size: 10, color: '#fff', weight: 800 });
  if (s.startT > 0 && s.bannerT <= 0) {
    text(ctx, s.startT > 0.4 ? 'Ready…' : 'Go!', W / 2, H / 2, { size: 32, color: '#fff', weight: 900 });
  }
  if (s.bannerT > 0 && s.banner) {
    fillRound(ctx, 40, H / 2 - 24, W - 80, 48, 14, 'rgba(0,0,0,0.85)');
    text(ctx, s.banner, W / 2, H / 2, { size: s.banner.length > 36 ? 13 : 17, color: '#fff', weight: 900 });
  }
}
