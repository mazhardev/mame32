import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { CELL, COLS, GOLD, H, HERO_C, LAVA, STONE, TOP, W, WALL, WATER, pinBoxes } from './engine';
import type { State } from './engine';
import { LEVELS } from './levels';

const FILL: Record<number, string> = { [WALL]: '#57534e', [GOLD]: '#facc15', [WATER]: '#38bdf8', [LAVA]: '#f97316', [STONE]: '#78716c' };

export function render(ctx: CanvasRenderingContext2D, s: State) {
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(0, 0, W, H);
  const b = s.board;
  // Hero's room glow.
  ctx.fillStyle = 'rgba(250,204,21,0.07)';
  for (let i = 0; i < b.zone.length; i++) {
    if (!b.zone[i]) continue;
    const c = i % COLS;
    ctx.fillRect(c * CELL, TOP + ((i - c) / COLS) * CELL, CELL, CELL);
  }
  for (const kind of [WALL, STONE, WATER, LAVA, GOLD]) {
    ctx.fillStyle = FILL[kind];
    for (let i = 0; i < b.grid.length; i++) {
      if (b.grid[i] !== kind) continue;
      const c = i % COLS;
      ctx.fillRect(c * CELL, TOP + ((i - c) / COLS) * CELL, CELL + 0.5, CELL + 0.5);
    }
  }
  // Glints on gold and glow on lava.
  for (let i = 0; i < b.grid.length; i += 7) {
    const v = b.grid[i];
    if (v !== GOLD && v !== LAVA) continue;
    const c = i % COLS;
    ctx.fillStyle = v === GOLD ? '#fef9c3' : '#fde047';
    ctx.fillRect(c * CELL + 3, TOP + ((i - c) / COLS) * CELL + 3, 3, 3);
  }
  // Pins with their pull rings.
  for (const box of pinBoxes(LEVELS[s.levelIndex].map)) {
    const anim = s.pullAnim.find((a) => a.id === box.id);
    if (s.pulled[box.id] && !anim) continue;
    const slide = anim ? anim.t * 2 * box.w * (box.handleLeft ? -1 : 1) : 0;
    const y = box.y + box.h / 2 - CELL / 2;
    ctx.save();
    if (anim) ctx.globalAlpha = 1 - anim.t * 2;
    fillRound(ctx, box.x + slide, y, box.w, CELL, 4, '#cbd5e1');
    const hx = (box.handleLeft ? box.x + 6 : box.x + box.w - 6) + slide;
    circle(ctx, hx, y + CELL / 2, 9, '#e2e8f0');
    circle(ctx, hx, y + CELL / 2, 5, '#475569');
    ctx.restore();
  }
  // The hero.
  let bottom = 0;
  for (let i = 0; i < b.hero.length; i++) if (b.hero[i]) bottom = Math.max(bottom, Math.floor(i / COLS));
  const hx = (HERO_C + 3) * CELL;
  const hy = TOP + (bottom + 1) * CELL;
  fillRound(ctx, hx - 12, hy - 34, 24, 26, 8, '#2563eb');
  circle(ctx, hx, hy - 44, 12, '#fcd9b6');
  fillRound(ctx, hx - 14, hy - 58, 28, 8, 4, '#92400e');
  fillRound(ctx, hx - 9, hy - 66, 18, 10, 4, '#92400e');
  const mood = s.heroMood;
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(hx - 6, hy - 47, 3, 3);
  ctx.fillRect(hx + 3, hy - 47, 3, 3);
  if (mood === 'happy') text(ctx, '◡', hx, hy - 34, { size: 12, color: '#1f2937', align: 'center' });
  else if (mood === 'hurt') text(ctx, '﹏', hx, hy - 35, { size: 11, color: '#1f2937', align: 'center' });
  else ctx.fillRect(hx - 4, hy - 39, 8, 2);
  fillRound(ctx, hx - 10, hy - 8, 8, 8, 2, '#1e3a8a');
  fillRound(ctx, hx + 2, hy - 8, 8, 8, 2, '#1e3a8a');
  // Gold meter.
  const inRoom = b.grid.reduce((t, v, i) => t + (v === GOLD && b.zone[i] ? 1 : 0), 0);
  const frac = Math.min(1, inRoom / Math.max(1, s.need));
  text(ctx, LEVELS[s.levelIndex].name, 14, 24, { size: 15, color: '#fef3c7', weight: 800 });
  fillRound(ctx, 14, 36, W - 28, 12, 6, '#44403c');
  fillRound(ctx, 14, 36, Math.max(12, (W - 28) * frac), 12, 6, '#facc15');
  text(ctx, `Gold home ${Math.round(frac * 100)}%`, W - 14, 24, { size: 12, color: '#fde68a', align: 'right' });
  drawSparks(ctx, s.sparks);
  if (s.banner) {
    fillRound(ctx, 40, H / 2 - 26, W - 80, 48, 12, 'rgba(15,23,42,0.9)');
    text(ctx, s.banner, W / 2, H / 2 + 6, { size: 20, color: '#fde047', align: 'center', weight: 800 });
  }
}
