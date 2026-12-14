import { drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { H, HINT_BTN, LEVEL_COUNT, LIMITS, Q_LINE, Q_SIZE, W, bounds, wrap } from './engine';
import type { State } from './engine';
import { PUZZLES } from './puzzles';
import type { Obj } from './puzzles';

/** All Brain Twist art is drawn here. */

function obj(ctx: CanvasRenderingContext2D, o: Obj, lifted: boolean) {
  if (o.box) {
    const b = bounds(o);
    fillRound(ctx, b.x, b.y + 3, b.w, b.h, 14, 'rgba(15,23,42,0.18)');
    fillRound(ctx, b.x, b.y, b.w, b.h, 14, o.bg ?? '#ffffff');
    if (o.id === 'question') {
      wrap(o.text).forEach((line, i, all) =>
        text(ctx, line, o.x, o.y - ((all.length - 1) * Q_LINE) / 2 + i * Q_LINE, { size: Q_SIZE, color: '#1e293b', weight: 800 }),
      );
      return;
    }
    text(ctx, o.text, o.x, o.y + 1, { size: o.size, color: o.bg ? '#ffffff' : '#1e293b', weight: 800 });
    return;
  }
  if (lifted) {
    ctx.fillStyle = 'rgba(15,23,42,0.12)';
    ctx.beginPath();
    ctx.ellipse(o.x, o.y + o.size * 0.55, o.size * 0.45, o.size * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = o.color ? 0.45 : 1;
  text(ctx, o.text, o.x, o.y, { size: o.size, color: o.color ?? '#1e293b', weight: 800 });
  ctx.globalAlpha = 1;
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#e0f2fe');
  g.addColorStop(1, '#fef9c3');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  text(ctx, `Puzzle ${s.levelIndex + 1} of ${LEVEL_COUNT}`, W / 2, 16, { size: 12, color: '#64748b', weight: 700 });

  const shake = s.shakeT > 0 ? Math.sin(s.shakeT * 60) * 6 : 0;
  ctx.save();
  ctx.translate(shake, 0);
  const p = PUZZLES[s.levelIndex];
  if (p.dragQuestion) {
    for (const o of s.scene.objs) obj(ctx, o, o.id === s.dragId);
    for (const o of s.words) obj(ctx, o, false);
  } else {
    for (const o of s.words) text(ctx, o.text, o.x, o.y, { size: Q_SIZE, color: '#1e293b', weight: 800 });
    for (const o of s.scene.objs) obj(ctx, o, o.id === s.dragId);
  }
  ctx.restore();

  // Hint button and hint text.
  const b = HINT_BTN;
  const left = LIMITS[s.difficulty].hints;
  const label = Number.isFinite(left) ? `💡 Hint (${s.hintsLeft})` : '💡 Hint';
  fillRound(ctx, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 12, s.hintsLeft > 0 && !s.showHint ? '#f59e0b' : '#cbd5e1');
  text(ctx, label, b.x, b.y + 1, { size: 15, color: '#ffffff', weight: 800 });
  if (s.showHint) {
    fillRound(ctx, 16, H - 100, W - 32, 36, 10, 'rgba(15,23,42,0.85)');
    text(ctx, p.hint, W / 2, H - 82, { size: 13, color: '#fde68a', weight: 600 });
  }
  const maxM = LIMITS[s.difficulty].mistakes;
  text(ctx, Number.isFinite(maxM) ? `Mistakes ${s.mistakes}/${maxM}` : `Mistakes ${s.mistakes}`, 20, H - 46, { size: 13, color: '#64748b', align: 'left', weight: 700 });

  drawSparks(ctx, s.sparks);
  if (s.phase !== 'play') {
    fillRound(ctx, W / 2 - 120, H / 2 - 32, 240, 64, 16, 'rgba(15,23,42,0.88)');
    text(ctx, s.phase === 'solved' ? 'Clever! ✨' : 'Too many mistakes', W / 2, H / 2, { size: 22, color: s.phase === 'solved' ? '#fde047' : '#fda4af', weight: 900 });
  }
}
