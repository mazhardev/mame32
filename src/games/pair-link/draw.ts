import { drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { H, HINT_BTN, SHUFFLE_BTN, ICONS, W, geometry, gw } from './engine';
import type { State } from './engine';

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1e3a8a');
  g.addColorStop(1, '#0f172a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const b = s.board;
  const { cw, ch, x0, y0 } = geometry(b);
  const w = gw(b);
  // Buttons.
  fillRound(ctx, HINT_BTN.x, HINT_BTN.y, HINT_BTN.w, HINT_BTN.h, 10, s.hints ? '#facc15' : '#334155');
  text(ctx, `💡 Hint ${s.hints}`, HINT_BTN.x + HINT_BTN.w / 2, HINT_BTN.y + HINT_BTN.h / 2, { size: 13, color: '#0f172a', weight: 800 });
  fillRound(ctx, SHUFFLE_BTN.x, SHUFFLE_BTN.y, SHUFFLE_BTN.w, SHUFFLE_BTN.h, 10, s.shuffles ? '#38bdf8' : '#334155');
  text(ctx, `🔀 Shuffle ${s.shuffles}`, SHUFFLE_BTN.x + SHUFFLE_BTN.w / 2, SHUFFLE_BTN.y + SHUFFLE_BTN.h / 2, { size: 13, color: '#0f172a', weight: 800 });
  // Time bar.
  const frac = s.timeMax ? s.timeLeft / s.timeMax : 0;
  fillRound(ctx, 108, 26, W - 228, 12, 6, 'rgba(255,255,255,0.15)');
  fillRound(ctx, 108, 26, Math.max(0, (W - 228) * frac), 12, 6, frac > 0.3 ? '#4ade80' : frac > 0.15 ? '#facc15' : '#f87171');
  // Tiles.
  ctx.font = `${Math.floor(cw * 0.62)}px 'Noto Color Emoji','Apple Color Emoji','Segoe UI Emoji',sans-serif`;
  b.cells.forEach((v, i) => {
    if (v < 0) return;
    const x = x0 + (i % w) * cw;
    const y = y0 + Math.floor(i / w) * ch;
    const picked = s.picked === i;
    const hinted = !!s.hint && (s.hint[0] === i || s.hint[1] === i);
    fillRound(ctx, x + 1.5, y + 3.5, cw - 3, ch - 3, 6, '#92400e');
    fillRound(ctx, x + 1.5, y + 1.5, cw - 3, ch - 4, 6, picked ? '#fde047' : hinted ? '#bbf7d0' : '#fef3c7');
    text(ctx, ICONS[v], x + cw / 2, y + ch / 2 + 1, { size: Math.floor(cw * 0.6) });
  });
  // Link lines.
  for (const f of s.flash) {
    ctx.globalAlpha = Math.min(1, f.t * 4);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    f.points.forEach(([r, c], k) => {
      const px = x0 + (c + 0.5) * cw;
      const py = y0 + (r + 0.5) * ch;
      if (k) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    });
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  drawSparks(ctx, s.sparks);
  if (s.combo > 2 && s.time - s.lastMatch < 1.2) text(ctx, `Combo ×${s.combo}`, W / 2, H - 22, { size: 18, color: '#fde047', weight: 800 });
  if (s.banner) {
    fillRound(ctx, 30, H / 2 - 26, W - 60, 48, 12, 'rgba(15,23,42,0.88)');
    text(ctx, s.banner, W / 2, H / 2 - 2, { size: 17, color: '#fde047', weight: 800 });
  }
}
