import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { BUS_Y, CELL, COLORS, COLS, GRID_X, GRID_Y, H, SEATS, W, benchPos, canLeave, cellPos, seatPos } from './engine';
import type { State } from './engine';

export function person(ctx: CanvasRenderingContext2D, x: number, y: number, color: number, dim = false) {
  ctx.save();
  if (dim) ctx.globalAlpha = 0.55;
  fillRound(ctx, x - 11, y - 2, 22, 20, 8, COLORS[color]);
  circle(ctx, x, y - 10, 8, '#fcd9b6');
  circle(ctx, x, y - 14, 7, COLORS[color]);
  ctx.restore();
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, W, H);
  // Road and bus.
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(0, 22, W, 82);
  ctx.fillStyle = '#facc15';
  for (let x = 6; x < W; x += 40) ctx.fillRect(x, 101, 20, 3);
  if (s.bus) {
    const x = s.busX;
    fillRound(ctx, x - 80, BUS_Y - 30, 160, 58, 12, COLORS[s.bus.color]);
    ctx.fillStyle = 'rgba(15,23,42,0.35)';
    ctx.fillRect(x - 72, BUS_Y - 22, 144, 6);
    for (let k = 0; k < SEATS; k++) {
      const p = seatPos(k, x);
      fillRound(ctx, p.x - 16, p.y - 14, 32, 30, 6, '#e0f2fe');
      if (k < s.bus.filled) person(ctx, p.x, p.y + 4, s.bus.color);
    }
    circle(ctx, x - 52, BUS_Y + 30, 9, '#111827');
    circle(ctx, x + 52, BUS_Y + 30, 9, '#111827');
  }
  // Coming next.
  s.buses.slice(0, 4).forEach((color, k) => fillRound(ctx, W - 18 - k * 16, 6, 12, 12, 3, COLORS[color]));
  text(ctx, `${s.buses.length} more`, 10, 16, { size: 11, color: '#cbd5e1' });
  // Bench.
  fillRound(ctx, benchPos(0, s.benchSize).x - 26, 128, s.benchSize * 40 + 12, 44, 10, '#78350f');
  for (let k = 0; k < s.benchSize; k++) {
    const p = benchPos(k, s.benchSize);
    circle(ctx, p.x, p.y, 15, k === s.benchSize - 1 ? 'rgba(239,68,68,0.35)' : 'rgba(0,0,0,0.25)');
    if (k < s.bench.length) person(ctx, p.x, p.y + 6, s.bench[k]);
  }
  text(ctx, 'Bench', 12, 186, { size: 11, color: '#cbd5e1' });
  // Plaza.
  fillRound(ctx, GRID_X - 6, GRID_Y - 6, COLS * CELL + 12, s.rows * CELL + 12, 12, '#64748b');
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(GRID_X, GRID_Y - 10, COLS * CELL, 6);
  for (let r = 0; r < s.rows; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = GRID_X + c * CELL;
      const y = GRID_Y + r * CELL;
      if (s.beds.includes(c + r * COLS)) {
        fillRound(ctx, x + 3, y + 3, CELL - 6, CELL - 6, 10, '#166534');
        circle(ctx, x + CELL / 2 - 8, y + CELL / 2, 6, '#f472b6');
        circle(ctx, x + CELL / 2 + 8, y + CELL / 2 - 4, 6, '#fde047');
      } else fillRound(ctx, x + 3, y + 3, CELL - 6, CELL - 6, 10, 'rgba(255,255,255,0.08)');
    }
  }
  s.riders.forEach((rider, i) => {
    if (rider.gone) return;
    const p = cellPos(rider.c, rider.r);
    const free = canLeave(s.rows, s.riders, s.beds, i);
    person(ctx, p.x, p.y + 6, rider.color, !free);
  });
  for (const w of s.walkers) person(ctx, w.x + (w.tx - w.x) * w.t, w.y + (w.ty - w.y) * w.t, w.color);
  drawSparks(ctx, s.sparks);
  if (s.banner) {
    fillRound(ctx, W / 2 - 90, H / 2 - 24, 180, 44, 12, 'rgba(15,23,42,0.85)');
    text(ctx, s.banner, W / 2, H / 2 + 6, { size: 20, color: '#fde047', align: 'center', weight: 800 });
  }
}
