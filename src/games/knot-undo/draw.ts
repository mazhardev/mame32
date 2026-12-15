import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { AREA, H, HINT_BTN, PIN_R, W, crossingPairs, tune } from './engine';
import type { State } from './engine';

const ROPES = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#14b8a6', '#eab308'];

export function render(ctx: CanvasRenderingContext2D, s: State) {
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(0, 0, W, H);
  fillRound(ctx, AREA.x - 8, AREA.y - 8, AREA.w + 16, AREA.h + 16, 18, '#78350f');
  fillRound(ctx, AREA.x - 2, AREA.y - 2, AREA.w + 4, AREA.h + 4, 14, '#a16207');
  const show = tune(s.difficulty).show;
  const bad = new Set<number>();
  if (show) for (const [i, j] of crossingPairs(s.pins, s.puzzle.edges)) {
    bad.add(i);
    bad.add(j);
  }
  ctx.lineCap = 'round';
  s.puzzle.edges.forEach(([a, b], k) => {
    const A = s.pins[a];
    const B = s.pins[b];
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(A.x + 2, A.y + 3);
    ctx.lineTo(B.x + 2, B.y + 3);
    ctx.stroke();
    ctx.strokeStyle = s.doneT > 0 ? '#4ade80' : bad.has(k) ? '#f87171' : ROPES[k % ROPES.length];
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.lineTo(B.x, B.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.lineTo(B.x, B.y);
    ctx.stroke();
    ctx.setLineDash([]);
  });
  s.pins.forEach((p, k) => {
    circle(ctx, p.x, p.y + 2, PIN_R, 'rgba(0,0,0,0.4)');
    circle(ctx, p.x, p.y, PIN_R, k === s.drag ? '#fde68a' : '#e7e5e4');
    circle(ctx, p.x, p.y, PIN_R - 5, k === s.drag ? '#f59e0b' : '#78716c');
  });
  drawSparks(ctx, s.sparks);
  text(ctx, `Knot ${s.levelIndex + 1}`, 16, 28, { size: 18, color: '#fef3c7', weight: 800, align: 'left' });
  text(ctx, s.doneT > 0 ? 'Untangled!' : `Crossings: ${s.crossings}`, W - 16, 28, { size: 16, color: s.doneT > 0 ? '#4ade80' : '#fca5a5', weight: 800, align: 'right' });
  text(ctx, `Moves ${s.moves}`, 16, 54, { size: 13, color: '#d6d3d1', align: 'left' });
  if (s.timed) {
    const t = Math.max(0, Math.ceil(s.timeLeft));
    text(ctx, `⏱ ${t}s`, W - 16, 54, { size: 13, color: t < 15 ? '#f87171' : '#d6d3d1', weight: 700, align: 'right' });
  }
  text(ctx, 'Drag the pins until no ropes cross', 16, 554, { size: 13, color: '#a8a29e', align: 'left' });
  if (s.hintsLeft > 0) {
    fillRound(ctx, HINT_BTN.x, HINT_BTN.y, HINT_BTN.w, HINT_BTN.h, 10, '#ca8a04');
    text(ctx, `💡 Hint ${s.hintsLeft}`, HINT_BTN.x + HINT_BTN.w / 2, HINT_BTN.y + HINT_BTN.h / 2, { size: 14, color: '#fff', weight: 800 });
  }
  if (s.bannerT > 0) {
    fillRound(ctx, 60, 250, W - 120, 70, 16, 'rgba(28,25,23,0.9)');
    text(ctx, s.banner, W / 2, 285, { size: 28, color: '#fef3c7', weight: 800 });
  }
}
