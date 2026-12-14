import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { CROWD_Y, H, LEVEL_COUNT, TRACK, TRACK_X, W, crowdRadius, opLabel, sawX, screenY } from './engine';
import type { Gate, Op, State } from './engine';

/** All Crowd Surge art is drawn here with plain canvas shapes. */

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** Draws a packed blob of little runners. */
function crowd(ctx: CanvasRenderingContext2D, cx: number, cy: number, n: number, color: string, head: string, t: number) {
  const shown = Math.min(160, Math.max(0, Math.round(n)));
  const r = crowdRadius(n);
  for (let i = 0; i < shown; i++) {
    const d = r * Math.sqrt((i + 0.5) / Math.max(1, shown));
    const a = i * GOLDEN;
    const bob = Math.sin(t * 14 + i) * 1.2;
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d * 0.8 + bob;
    circle(ctx, x, y, 4.2, color);
    circle(ctx, x, y - 3, 2.4, head);
  }
}

const goodOp = (op: Op) => op === '+' || op === 'x';

function gate(ctx: CanvasRenderingContext2D, g: Gate, y: number) {
  const half = TRACK / 2;
  ([g.left, g.right] as const).forEach((o, side) => {
    const x = TRACK_X + side * half;
    const good = goodOp(o[0]);
    ctx.globalAlpha = g.used && g.picked !== side ? 0.25 : 0.8;
    fillRound(ctx, x + 6, y - 22, half - 12, 44, 8, good ? '#2563eb' : '#dc2626');
    ctx.globalAlpha = 1;
    text(ctx, opLabel(o), x + half / 2, y, { size: 22, color: '#ffffff', weight: 900 });
  });
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  ctx.fillStyle = '#86efac';
  ctx.fillRect(0, 0, W, H);
  // Track with moving stripes.
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(TRACK_X, 0, TRACK, H);
  ctx.fillStyle = '#cbd5e1';
  for (let y = (s.dist % 60) - 60; y < H; y += 60) ctx.fillRect(TRACK_X, y, TRACK, 4);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(TRACK_X - 6, 0, 6, H);
  ctx.fillRect(TRACK_X + TRACK, 0, 6, H);

  // The fort at the end.
  const fy = screenY(s, s.level.fortZ);
  if (fy > -120) {
    fillRound(ctx, TRACK_X, fy - 110, TRACK, 90, 6, '#78716c');
    for (let i = 0; i < 6; i++) ctx.fillRect(TRACK_X + i * 54, fy - 128, 30, 20);
    ctx.fillStyle = '#78716c';
    fillRound(ctx, W / 2 - 34, fy - 70, 68, 50, 30, '#44403c');
    text(ctx, `🛡 ${Math.ceil(s.fortLeft)}`, W / 2, fy - 88, { size: 22, color: '#fef3c7', weight: 900 });
  }

  for (const t of s.level.things) {
    const y = screenY(s, t.z);
    if (y < -60 || y > H + 60) continue;
    if (t.kind === 'gate') gate(ctx, t, y);
    else if (t.kind === 'rival' && t.count > 0) {
      crowd(ctx, W / 2, y - 30, t.count, '#ef4444', '#fecaca', s.time);
      text(ctx, String(Math.ceil(t.count)), W / 2, y - 30 - crowdRadius(t.count) - 14, { size: 18, color: '#7f1d1d', weight: 900 });
    } else if (t.kind === 'saw') {
      const x = TRACK_X + sawX(s, t);
      ctx.fillStyle = '#475569';
      ctx.fillRect(TRACK_X, y - 2, TRACK, 4);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(s.time * 10);
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      const teeth = 12;
      for (let i = 0; i < teeth * 2; i++) {
        const rr = i % 2 ? t.w / 2 : t.w / 2 - 7;
        const a = (i / (teeth * 2)) * Math.PI * 2;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.5);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      circle(ctx, x, y, 5, '#1e293b');
    }
  }

  crowd(ctx, TRACK_X + s.x, CROWD_Y, s.count, '#2563eb', '#bfdbfe', s.time);
  fillRound(ctx, TRACK_X + s.x - 26, CROWD_Y + crowdRadius(s.count) + 6, 52, 24, 12, '#1e3a8a');
  text(ctx, String(Math.max(0, Math.round(s.count))), TRACK_X + s.x, CROWD_Y + crowdRadius(s.count) + 18, { size: 15, color: '#ffffff', weight: 900 });

  for (const f of s.floats) {
    ctx.globalAlpha = Math.min(1, f.t * 2);
    text(ctx, f.text, f.x, f.y, { size: 22, color: f.good ? '#1d4ed8' : '#b91c1c', weight: 900 });
    ctx.globalAlpha = 1;
  }
  drawSparks(ctx, s.sparks);

  // Progress bar to the fort.
  const prog = Math.min(1, s.dist / s.level.fortZ);
  fillRound(ctx, 20, 14, W - 40, 10, 5, 'rgba(15,23,42,0.25)');
  fillRound(ctx, 20, 14, (W - 40) * prog, 10, 5, '#2563eb');
  text(ctx, `Level ${s.levelIndex + 1}/${LEVEL_COUNT}`, W / 2, 38, { size: 13, color: '#14532d', weight: 800 });

  if (s.phase === 'clear' || s.phase === 'lost') {
    const msg = s.phase === 'clear' ? 'Fort taken!' : s.cause;
    fillRound(ctx, W / 2 - 130, H / 2 - 30, 260, 60, 14, 'rgba(15,23,42,0.88)');
    text(ctx, msg, W / 2, H / 2, { size: 20, color: s.phase === 'clear' ? '#fde047' : '#fda4af', weight: 900 });
  }
}
