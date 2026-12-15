import { drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { GOODS, H, SLOTS, SLOT_W, W, shelfRect, slotRect } from './engine';
import type { State } from './engine';

export function render(ctx: CanvasRenderingContext2D, s: State) {
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(0, 0, W, H);
  // Timer.
  const frac = s.timeMax ? Math.max(0, s.timeLeft / s.timeMax) : 1;
  fillRound(ctx, 16, 20, W - 32, 14, 7, '#e7e5e4');
  fillRound(ctx, 16, 20, Math.max(14, (W - 32) * frac), 14, 7, frac < 0.25 ? '#ef4444' : '#22c55e');
  text(ctx, `${Math.ceil(s.timeLeft)}s`, W / 2, 60, { size: 16, color: '#78350f', align: 'center', weight: 800 });
  if (s.comboT > 0 && s.combo > 1) text(ctx, `Combo x${s.combo}`, W - 20, 60, { size: 14, color: '#ea580c', align: 'right', weight: 800 });
  s.shelves.forEach((sh, k) => {
    const r = shelfRect(k);
    fillRound(ctx, r.x, r.y, r.w, r.h, 8, '#b45309');
    fillRound(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 14, 6, '#fde68a');
    fillRound(ctx, r.x - 2, r.y + r.h - 12, r.w + 4, 12, 4, '#78350f');
    // The row behind peeks over the front.
    const back = sh[1];
    if (back) {
      for (let slot = 0; slot < SLOTS; slot++) {
        if (back[slot] < 0) continue;
        ctx.save();
        ctx.globalAlpha = 0.45;
        text(ctx, GOODS[back[slot]], r.x + 3 + slot * (SLOT_W + 1) + SLOT_W / 2, r.y + 26, { size: 16, align: 'center' });
        ctx.restore();
      }
    }
    const depth = sh.filter((l) => l.some((v) => v >= 0)).length;
    if (depth > 2) text(ctx, `+${depth - 2}`, r.x + r.w - 6, r.y + 16, { size: 10, color: '#78350f', align: 'right', weight: 800 });
    for (let slot = 0; slot < SLOTS; slot++) {
      const item = sh[0][slot];
      if (item < 0) continue;
      const sr = slotRect(k, slot);
      const lift = s.held && s.held.shelf === k && s.held.slot === slot ? 14 : 0;
      if (lift) fillRound(ctx, sr.x, sr.y - lift, sr.w, sr.h - 6, 8, 'rgba(250,204,21,0.6)');
      text(ctx, GOODS[item], sr.x + sr.w / 2, sr.y + 48 - lift, { size: 28, align: 'center' });
    }
  });
  for (const p of s.pops) {
    const r = shelfRect(p.shelf);
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.t * 2);
    text(ctx, `${GOODS[p.item]}${GOODS[p.item]}${GOODS[p.item]}`, r.x + r.w / 2, r.y + 60 - (0.5 - p.t) * 60, { size: 22, align: 'center' });
    ctx.restore();
  }
  drawSparks(ctx, s.sparks);
  if (s.banner) {
    fillRound(ctx, W / 2 - 90, H / 2 - 24, 180, 44, 12, 'rgba(15,23,42,0.85)');
    text(ctx, s.banner, W / 2, H / 2 + 6, { size: 20, color: '#fde047', align: 'center', weight: 800 });
  }
}
