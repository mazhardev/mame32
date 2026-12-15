import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { LEFT, RIGHT, SECTION, pusherX, sweeperEnds } from './course';
import { FIELD, H, QUALIFY, R, W, place, player } from './engine';
import type { Racer, State } from './engine';

function racer(ctx: CanvasRenderingContext2D, rc: Racer, y: number, me: boolean) {
  if (rc.fallT > 0) return;
  const squash = Math.sin(rc.wob) * 0.12;
  const w = R * 2 * (1 + squash);
  const h = R * 2 * (1 - squash);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(rc.x, y + R, R, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  fillRound(ctx, rc.x - w / 2, y - h / 2, w, h, 7, rc.color);
  fillRound(ctx, rc.x - w / 2 + 3, y - h / 2 + 2, w - 6, 5, 3, 'rgba(255,255,255,0.35)');
  const look = rc.stun > 0 ? 0 : -1.5;
  circle(ctx, rc.x - 4, y - 1, 3.4, '#fff');
  circle(ctx, rc.x + 4, y - 1, 3.4, '#fff');
  if (rc.stun > 0) {
    text(ctx, '×', rc.x - 4, y - 1, { size: 8, color: '#111827', weight: 900 });
    text(ctx, '×', rc.x + 4, y - 1, { size: 8, color: '#111827', weight: 900 });
  } else {
    circle(ctx, rc.x - 4, y - 1 + look, 1.6, '#111827');
    circle(ctx, rc.x + 4, y - 1 + look, 1.6, '#111827');
  }
  if (me) {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(rc.x - 6, y - R - 14);
    ctx.lineTo(rc.x + 6, y - R - 14);
    ctx.lineTo(rc.x, y - R - 6);
    ctx.closePath();
    ctx.fill();
  }
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const cam = s.camY;
  const c = s.course;
  ctx.fillStyle = '#7dd3fc';
  ctx.fillRect(0, 0, W, H);
  // Track with soft stripes.
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(LEFT, 0, RIGHT - LEFT, H);
  for (let y = Math.floor((cam - 40) / 80) * 80; y < cam + H; y += 80) {
    ctx.fillStyle = Math.round(y / 80) % 2 === 0 ? '#fcd34d' : '#fde68a';
    ctx.fillRect(LEFT, y - cam, RIGHT - LEFT, 40);
  }
  fillRound(ctx, LEFT - 10, -10, 10, H + 20, 4, '#f472b6');
  fillRound(ctx, RIGHT, -10, 10, H + 20, 4, '#f472b6');
  const vis = (y: number, pad = 60) => y > cam - pad && y < cam + H + pad;
  for (const cp of c.checkpoints) {
    if (!vis(cp)) continue;
    ctx.fillStyle = 'rgba(34,197,94,0.35)';
    ctx.fillRect(LEFT, cp - cam - 3, RIGHT - LEFT, 6);
  }
  if (vis(c.finishY, 80)) {
    for (let k = 0; k < 16; k++) {
      for (let j = 0; j < 2; j++) {
        ctx.fillStyle = (k + j) % 2 === 0 ? '#111827' : '#ffffff';
        ctx.fillRect(LEFT + k * 20, c.finishY - cam - 20 + j * 10, 20, 10);
      }
    }
    text(ctx, 'FINISH', W / 2, c.finishY - cam - 34, { size: 18, color: '#be185d', weight: 900 });
  }
  for (const h of c.holes) {
    if (!vis(h.y, 120)) continue;
    fillRound(ctx, h.x, h.y - cam, h.w, h.h, 8, '#1e3a8a');
    fillRound(ctx, h.x + 4, h.y - cam + 4, h.w - 8, h.h - 8, 6, '#0b1d4d');
  }
  for (const w of c.walls) if (vis(w.y)) fillRound(ctx, w.x, w.y - cam, w.w, w.h, 6, '#7c3aed');
  for (const b of c.bumpers) {
    if (!vis(b.y)) continue;
    circle(ctx, b.x, b.y - cam, b.r + 3, '#be185d');
    circle(ctx, b.x, b.y - cam, b.r, '#f9a8d4');
  }
  for (const p of c.pushers) {
    if (!vis(p.y)) continue;
    const x = pusherX(p, s.t);
    fillRound(ctx, x - p.w / 2, p.y - cam - p.h / 2, p.w, p.h, 6, '#ea580c');
    fillRound(ctx, x - p.w / 2 + 4, p.y - cam - p.h / 2 + 3, p.w - 8, 5, 3, 'rgba(255,255,255,0.35)');
  }
  for (const sw of c.sweepers) {
    if (!vis(sw.cy, SECTION / 2)) continue;
    const e = sweeperEnds(sw, s.t);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(e.x1, e.y1 - cam);
    ctx.lineTo(e.x2, e.y2 - cam);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.moveTo(e.x1, e.y1 - cam);
    ctx.lineTo(e.x2, e.y2 - cam);
    ctx.stroke();
    ctx.setLineDash([]);
    circle(ctx, sw.cx, sw.cy - cam, 9, '#7f1d1d');
  }
  const me = player(s);
  for (const rc of [...s.racers].sort((a, b) => a.y - b.y)) if (vis(rc.y)) racer(ctx, rc, rc.y - cam, rc === me);
  drawSparks(ctx, s.sparks);
  // Header.
  fillRound(ctx, 8, 8, W - 16, 34, 10, 'rgba(15,23,42,0.75)');
  const pos = place(s);
  const slots = QUALIFY[s.levelIndex];
  text(ctx, `Place ${pos}/${FIELD}`, 18, 25, { size: 15, color: pos <= slots ? '#86efac' : '#fca5a5', weight: 800, align: 'left' });
  text(ctx, `Top ${slots} go through`, W / 2 + 20, 25, { size: 13, color: '#e2e8f0', weight: 700 });
  text(ctx, `${s.finished} in`, W - 18, 25, { size: 13, color: '#fde68a', weight: 700, align: 'right' });
  if (me.dashCd > 0) fillRound(ctx, 8, 46, (W - 16) * (1 - me.dashCd / 2.4), 4, 2, '#38bdf8');
  if (me.fallT > 0) text(ctx, 'Back to the checkpoint…', W / 2, H / 2, { size: 18, color: '#1e3a8a', weight: 800 });
  if (s.countdown > 0 && s.bannerT <= 0) {
    circle(ctx, W / 2, H / 2 - 40, 44, 'rgba(15,23,42,0.8)');
    text(ctx, String(Math.ceil(s.countdown)), W / 2, H / 2 - 40, { size: 44, color: '#fff', weight: 900 });
  }
  if (s.outcomeT > 0) {
    fillRound(ctx, 40, 240, W - 80, 76, 16, s.qualified ? 'rgba(21,128,61,0.92)' : 'rgba(127,29,29,0.92)');
    text(ctx, s.qualified ? (me.place === 1 ? 'You won the round!' : `Through in place ${me.place}`) : 'Not through', W / 2, 278, { size: 21, color: '#fff', weight: 800 });
  }
  if (s.bannerT > 0) {
    fillRound(ctx, 24, 250, W - 48, 64, 16, 'rgba(15,23,42,0.9)');
    text(ctx, s.banner, W / 2, 282, { size: 17, color: '#fff', weight: 800 });
  }
}
