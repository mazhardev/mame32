import { circle, drawSparks, fillRound, gradientBg, text } from '../_shared/arcade/draw';
import { H, SKIER_Y, W, angle } from './engine';
import type { State, Thing } from './engine';

function tree(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#7c4a21';
  ctx.fillRect(x - 2, y + 4, 4, 7);
  ctx.fillStyle = '#166534';
  for (let k = 0; k < 3; k++) {
    const w = 14 - k * 3;
    const top = y - 16 + k * 7;
    ctx.beginPath();
    ctx.moveTo(x, top - 6);
    ctx.lineTo(x - w, top + 10);
    ctx.lineTo(x + w, top + 10);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath();
  ctx.moveTo(x, y - 22);
  ctx.lineTo(x - 4, y - 15);
  ctx.lineTo(x + 4, y - 15);
  ctx.fill();
}

function thing(ctx: CanvasRenderingContext2D, o: Thing, t: number) {
  const { x, y } = o;
  switch (o.kind) {
    case 'tree':
      tree(ctx, x, y);
      break;
    case 'rock':
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.ellipse(x, y, 11, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      circle(ctx, x - 3, y - 3, 3, '#94a3b8');
      break;
    case 'stump':
      fillRound(ctx, x - 7, y - 5, 14, 10, 3, '#92400e');
      ctx.fillStyle = '#d6a76a';
      ctx.beginPath();
      ctx.ellipse(x, y - 5, 7, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'mogul':
      ctx.fillStyle = 'rgba(148,163,184,0.45)';
      ctx.beginPath();
      ctx.ellipse(x + 2, y + 3, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(x, y, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'ramp':
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(x - 15, y + 6);
      ctx.lineTo(x + 15, y + 6);
      ctx.lineTo(x + 10, y - 8);
      ctx.lineTo(x - 10, y - 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#b45309';
      ctx.fillRect(x - 10, y - 8, 20, 3);
      break;
    case 'flag':
      ctx.fillStyle = '#334155';
      ctx.fillRect(x - 1, y - 18, 2, 22);
      ctx.fillStyle = o.used ? '#94a3b8' : o.left ? '#ef4444' : '#2563eb';
      ctx.beginPath();
      ctx.moveTo(x, y - 18);
      ctx.lineTo(x + (o.left ? 11 : -11), y - 13);
      ctx.lineTo(x, y - 8);
      ctx.fill();
      break;
    case 'cocoa':
      fillRound(ctx, x - 7, y - 6, 12, 13, 3, '#b91c1c');
      ctx.strokeStyle = '#b91c1c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + 6, y, 4, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.globalAlpha = 0.6 + Math.sin(t * 5) * 0.3;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 4, y - 13, 2, 5);
      ctx.fillRect(x + 1, y - 15, 2, 5);
      ctx.globalAlpha = 1;
      break;
  }
}

/** The skier: an original little figure in a red jacket; skis show the heading. */
function skier(ctx: CanvasRenderingContext2D, s: State) {
  const a = angle(s);
  const lift = s.air > 0 ? Math.sin((1 - s.air / 1.1) * Math.PI) * 18 : s.hop > 0 ? Math.sin((1 - s.hop / 0.45) * Math.PI) * 8 : 0;
  const x = s.x;
  const y = SKIER_Y - lift;
  if (lift > 0) {
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(s.x, SKIER_Y + 6, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (s.down > 0) {
    // Tumbled over in the snow.
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(1.2);
    fillRound(ctx, -10, -4, 20, 8, 4, '#dc2626');
    ctx.restore();
    circle(ctx, x + 8, y + 4, 5, '#fcd9b6');
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 8);
    ctx.lineTo(x + 4, y - 10);
    ctx.stroke();
    return;
  }
  ctx.save();
  ctx.translate(x, y + 6);
  ctx.rotate(-a);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-5, -9, 2, 20);
  ctx.fillRect(3, -9, 2, 20);
  ctx.restore();
  fillRound(ctx, x - 6, y - 10, 12, 13, 4, '#dc2626');
  circle(ctx, x, y - 14, 5, '#fcd9b6');
  fillRound(ctx, x - 5, y - 20, 10, 5, 2, '#2563eb');
}

function beast(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const wobble = Math.sin(t * 10) * 3;
  circle(ctx, x, y, 22, '#f8fafc');
  circle(ctx, x - 16, y - 14 + wobble, 8, '#f8fafc');
  circle(ctx, x + 16, y - 14 - wobble, 8, '#f8fafc');
  circle(ctx, x - 7, y - 6, 3.5, '#1d4ed8');
  circle(ctx, x + 7, y - 6, 3.5, '#1d4ed8');
  fillRound(ctx, x - 8, y + 4, 16, 6, 3, '#be123c');
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  gradientBg(ctx, W, H, '#f8fafc', '#e2e8f0');
  // Ski tracks.
  ctx.strokeStyle = 'rgba(148,163,184,0.6)';
  ctx.lineWidth = 1.5;
  for (const off of [-3, 3]) {
    ctx.beginPath();
    s.trail.forEach((p, i) => (i ? ctx.lineTo(p.x + off, p.y) : ctx.moveTo(p.x + off, p.y)));
    ctx.stroke();
  }
  const sorted = [...s.things].sort((a, b) => a.y - b.y);
  for (const o of sorted) if (o.y < SKIER_Y) thing(ctx, o, s.time);
  skier(ctx, s);
  for (const o of sorted) if (o.y >= SKIER_Y) thing(ctx, o, s.time);
  drawSparks(ctx, s.sparks);

  if (s.beastAwake) {
    const by = SKIER_Y - s.beast;
    if (by > -30) beast(ctx, s.x + Math.sin(s.time * 2) * 30, by, s.time);
    else {
      fillRound(ctx, W / 2 - 70, 8, 140, 24, 12, 'rgba(190,18,60,0.85)');
      text(ctx, `Snow beast ${Math.round(s.beast / 8)} m behind`, W / 2, 20, { size: 11, color: '#fff' });
    }
  }
  for (let i = 0; i < 3; i++) text(ctx, i < s.hearts ? '♥' : '♡', 18 + i * 18, H - 18, { size: 18, color: '#e11d48' });
  if (s.bannerT > 0 && s.banner) {
    ctx.globalAlpha = Math.min(1, s.bannerT * 2);
    text(ctx, s.banner, W / 2, SKIER_Y + 60, { size: 18, color: '#0f172a' });
    ctx.globalAlpha = 1;
  }
}
