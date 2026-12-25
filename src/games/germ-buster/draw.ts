import { circle, drawSparks, fillRound, gradientBg, roundRect, text } from '../_shared/arcade/draw';
import { BX, BY, CELL, COLS, H, ROWS, W, germCount, halves } from './engine';
import type { Cell, State } from './engine';

const BODY = ['#ef4444', '#eab308', '#3b82f6'];
const LIGHT = ['#fecaca', '#fef08a', '#bfdbfe'];

function germ(ctx: CanvasRenderingContext2D, x: number, y: number, color: number, t: number) {
  const wob = Math.sin(t * 4 + x * 0.3 + y * 0.2) * 1.2;
  ctx.fillStyle = BODY[color];
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    const r = (k % 2 ? 7 : 9) + (k % 2 ? 0 : wob);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  circle(ctx, x - 3, y - 1, 2.6, '#ffffff');
  circle(ctx, x + 3, y - 1, 2.6, '#ffffff');
  circle(ctx, x - 3, y - 1, 1.2, '#111827');
  circle(ctx, x + 3, y - 1, 1.2, '#111827');
  fillRound(ctx, x - 3, y + 3, 6, 2, 1, '#111827');
}

/** One capsule half, rounded on the side away from its partner. */
function half(ctx: CanvasRenderingContext2D, px: number, py: number, color: number, link: number) {
  const x = px + 2;
  const y = py + 2;
  const w = CELL - 4;
  const r = 9;
  ctx.fillStyle = BODY[color];
  if (link < 0) {
    circle(ctx, px + CELL / 2, py + CELL / 2, CELL / 2 - 2, BODY[color]);
  } else {
    roundRect(ctx, x, y, w, w, r);
    ctx.fill();
    // Square off the joining side.
    if (link === 0) ctx.fillRect(x, y, w, w / 2);
    if (link === 2) ctx.fillRect(x, y + w / 2, w, w / 2);
    if (link === 1) ctx.fillRect(x + w / 2, y, w / 2, w);
    if (link === 3) ctx.fillRect(x, y, w / 2, w);
  }
  circle(ctx, px + CELL / 2 - 3, py + CELL / 2 - 3, 2.5, LIGHT[color]);
}

function cell(ctx: CanvasRenderingContext2D, c: Cell, x: number, y: number, t: number) {
  const px = BX + x * CELL;
  const py = BY + y * CELL;
  if (c.clearing) {
    ctx.globalAlpha = Math.max(0, c.clearing / 0.25);
    circle(ctx, px + CELL / 2, py + CELL / 2, CELL / 2, '#ffffff');
    ctx.globalAlpha = 1;
    return;
  }
  if (c.kind === 'germ') germ(ctx, px + CELL / 2, py + CELL / 2, c.color, t);
  else half(ctx, px, py, c.color, c.link);
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  gradientBg(ctx, W, H, '#1e1b4b', '#312e81');
  // The bottle.
  fillRound(ctx, BX - 6, BY - 6, COLS * CELL + 12, ROWS * CELL + 12, 14, '#c7d2fe');
  fillRound(ctx, BX - 2, BY - 2, COLS * CELL + 4, ROWS * CELL + 4, 10, '#0f172a');
  fillRound(ctx, BX + COLS * CELL * 0.3, BY - 20, COLS * CELL * 0.4, 16, 5, '#c7d2fe');
  ctx.fillStyle = 'rgba(148,163,184,0.06)';
  for (let x = 0; x < COLS; x += 2) ctx.fillRect(BX + x * CELL, BY, CELL, ROWS * CELL);

  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const c = s.grid[y * COLS + x];
      if (c) cell(ctx, c, x, y, s.time);
    }
  if (s.cap) {
    const hs = halves(s.cap);
    hs.forEach(([x, y], i) => {
      if (y < 0) return;
      const link = i === 0 ? s.cap!.rot : (s.cap!.rot + 2) % 4;
      half(ctx, BX + x * CELL, BY + y * CELL, s.cap!.colors[i], link);
    });
  }
  drawSparks(ctx, s.sparks);

  // Side panel.
  const sx = BX + COLS * CELL + 22;
  text(ctx, 'NEXT', sx + 44, BY + 6, { size: 12, color: '#c7d2fe' });
  fillRound(ctx, sx + 10, BY + 18, 68, 34, 10, 'rgba(15,23,42,0.6)');
  half(ctx, sx + 22, BY + 24, s.next[0], 1);
  half(ctx, sx + 22 + CELL, BY + 24, s.next[1], 3);
  text(ctx, 'LEVEL', sx + 44, BY + 84, { size: 12, color: '#c7d2fe' });
  text(ctx, String(s.level + 1), sx + 44, BY + 106, { size: 24, color: '#ffffff' });
  text(ctx, 'GERMS', sx + 44, BY + 144, { size: 12, color: '#c7d2fe' });
  text(ctx, String(germCount(s)), sx + 44, BY + 166, { size: 24, color: '#fca5a5' });
  for (let c = 0; c < 3; c++) germ(ctx, sx + 20 + c * 24, BY + 214, c, s.time + c);

  if (s.bannerT > 0 && s.banner) {
    ctx.globalAlpha = Math.min(1, s.bannerT * 2);
    fillRound(ctx, BX, BY + ROWS * CELL * 0.4, COLS * CELL, 40, 10, 'rgba(15,23,42,0.85)');
    text(ctx, s.banner, BX + (COLS * CELL) / 2, BY + ROWS * CELL * 0.4 + 20, { size: 14, color: '#fde047' });
    ctx.globalAlpha = 1;
  }
}
