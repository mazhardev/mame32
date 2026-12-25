import { drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { CELL, COLORS, GRID, H, ONE_BTN, TWO_BTN, W } from './engine';
import type { State } from './engine';

function button(ctx: CanvasRenderingContext2D, b: typeof ONE_BTN, label: string, sub: string, color: string) {
  fillRound(ctx, b.x, b.y, b.w, b.h, 12, color);
  text(ctx, label, b.x + b.w / 2, b.y + 24, { size: 17, color: '#0f172a' });
  text(ctx, sub, b.x + b.w / 2, b.y + 46, { size: 11, color: '#0f172a', weight: 600 });
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(56,189,248,0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= GRID; i += 2) {
    ctx.moveTo(i * CELL + 0.5, 0);
    ctx.lineTo(i * CELL + 0.5, H);
    ctx.moveTo(0, i * CELL + 0.5);
    ctx.lineTo(W, i * CELL + 0.5);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(56,189,248,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, W - 2, H - 2);

  if (s.mode === 'pick') {
    text(ctx, 'LIGHT TRAILS', W / 2, H / 2 - 90, { size: 30, color: '#22d3ee' });
    text(ctx, 'Choose how to play', W / 2, H / 2 - 52, { size: 14, color: '#cbd5e1', weight: 600 });
    button(ctx, ONE_BTN, 'vs Computer', 'press 1', '#22d3ee');
    button(ctx, TWO_BTN, '2 Players', 'press 2', '#fb923c');
    text(ctx, 'First to 3 rounds wins', W / 2, H / 2 + 80, { size: 13, color: '#94a3b8', weight: 600 });
    return;
  }

  // Trails: each cell in its rider's colour, with a soft glow.
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++) {
      const v = s.grid[y * GRID + x];
      if (!v) continue;
      const rider = s.riders[v - 1];
      ctx.globalAlpha = rider && rider.alive ? 0.85 : 0.35;
      ctx.fillStyle = COLORS[v - 1];
      ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
    }
  ctx.globalAlpha = 1;
  for (const r of s.riders) {
    if (!r.alive) continue;
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = r.color;
    ctx.fillRect(r.x * CELL - 5, r.y * CELL - 5, CELL + 10, CELL + 10);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(r.x * CELL + 1, r.y * CELL + 1, CELL - 2, CELL - 2);
  }
  drawSparks(ctx, s.sparks);

  // Round tally along the top.
  const names = s.mode === 'duo' ? ['Player 1', 'Player 2'] : ['You', 'Computer'];
  text(ctx, `${names[0]} ${s.wins[0] ?? 0}   ·   ${names[1]} ${s.wins[1] ?? 0}`, W / 2, 16, { size: 12, color: '#e2e8f0', weight: 600 });

  if (s.banner) {
    fillRound(ctx, W / 2 - 150, H / 2 - 30, 300, 60, 12, 'rgba(5,7,15,0.8)');
    text(ctx, s.banner, W / 2, H / 2 - 4, { size: 20, color: '#fde047' });
    if (!s.roundOver && s.wait > 0) text(ctx, 'Get ready…', W / 2, H / 2 + 18, { size: 12, color: '#cbd5e1', weight: 600 });
  }
}
