import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { LEVELS } from './levels';
import { BALL_R, CLEAR_BTN, GO_BTN, H, LINE_T, W, tune } from './engine';
import type { State } from './engine';

function line(ctx: CanvasRenderingContext2D, pts: { x: number; y: number }[], color: string, width: number) {
  if (pts.length < 2) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
  ctx.stroke();
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const l = LEVELS[s.levelIndex];
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, W, H);
  // Graph paper.
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  if (tune(s.difficulty).ghost && s.phase === 'draw' && s.tries > 0) {
    ctx.setLineDash([6, 8]);
    for (const st of l.solution) line(ctx, st.map(([x, y]) => ({ x, y })), 'rgba(99,102,241,0.35)', 4);
    ctx.setLineDash([]);
  }
  for (const w of l.walls) line(ctx, [{ x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 }], '#334155', LINE_T + 2);
  for (const sp of l.spikes) {
    const len = Math.hypot(sp.x2 - sp.x1, sp.y2 - sp.y1);
    const n = Math.max(1, Math.round(len / 12));
    ctx.fillStyle = '#ef4444';
    for (let k = 0; k < n; k++) {
      const t0 = k / n;
      const t1 = (k + 1) / n;
      const ax = sp.x1 + (sp.x2 - sp.x1) * t0;
      const ay = sp.y1 + (sp.y2 - sp.y1) * t0;
      const bx = sp.x1 + (sp.x2 - sp.x1) * t1;
      const by = sp.y1 + (sp.y2 - sp.y1) * t1;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo((ax + bx) / 2, (ay + by) / 2 - 10);
      ctx.lineTo(bx, by);
      ctx.closePath();
      ctx.fill();
    }
  }
  const c = l.cup;
  fillRound(ctx, c.x, c.y, c.w, c.h, 6, 'rgba(250,204,21,0.25)');
  line(ctx, [{ x: c.x, y: c.y }, { x: c.x, y: c.y + c.h }, { x: c.x + c.w, y: c.y + c.h }, { x: c.x + c.w, y: c.y }], '#ca8a04', LINE_T + 1);
  text(ctx, '🏆', c.x + c.w / 2, c.y + c.h / 2 + 4, { size: 18 });
  for (const st of s.strokes) line(ctx, st, '#1e293b', LINE_T);
  const b = s.ball;
  circle(ctx, b.x + 2, b.y + 3, BALL_R, 'rgba(15,23,42,0.18)');
  circle(ctx, b.x, b.y, BALL_R, '#6366f1');
  circle(ctx, b.x - 3, b.y - 4, 4, 'rgba(255,255,255,0.7)');
  drawSparks(ctx, s.sparks);
  // Ink bar and buttons.
  const left = Math.max(0, 1 - s.inkUsed / Math.max(1, s.inkMax));
  fillRound(ctx, 16, 14, W - 32, 12, 6, '#e2e8f0');
  fillRound(ctx, 16, 14, Math.max(12, (W - 32) * left), 12, 6, left < 0.2 ? '#f87171' : '#6366f1');
  text(ctx, `${l.name}`, 16, 42, { size: 14, color: '#334155', weight: 800, align: 'left' });
  if (s.triesMax > 0) text(ctx, `Tries ${Math.max(0, s.triesMax - s.tries)}`, W - 16, 42, { size: 13, color: '#475569', weight: 700, align: 'right' });
  if (s.phase === 'draw') {
    fillRound(ctx, GO_BTN.x, GO_BTN.y, GO_BTN.w, GO_BTN.h, 12, '#22c55e');
    text(ctx, '▶ Drop', GO_BTN.x + GO_BTN.w / 2, GO_BTN.y + GO_BTN.h / 2, { size: 16, color: '#fff', weight: 800 });
    fillRound(ctx, CLEAR_BTN.x, CLEAR_BTN.y, CLEAR_BTN.w, CLEAR_BTN.h, 12, '#94a3b8');
    text(ctx, '✖ Clear', CLEAR_BTN.x + CLEAR_BTN.w / 2, CLEAR_BTN.y + CLEAR_BTN.h / 2, { size: 15, color: '#fff', weight: 800 });
  }
  if (s.phase === 'done') {
    fillRound(ctx, 50, 250, W - 100, 64, 16, s.failed ? 'rgba(127,29,29,0.9)' : 'rgba(21,128,61,0.9)');
    text(ctx, s.failed ? s.message : 'In the cup!', W / 2, 282, { size: 20, color: '#fff', weight: 800 });
  }
  if (s.bannerT > 0) {
    fillRound(ctx, 50, 250, W - 100, 64, 16, 'rgba(30,41,59,0.92)');
    text(ctx, s.banner, W / 2, 282, { size: 24, color: '#fff', weight: 800 });
  }
}
