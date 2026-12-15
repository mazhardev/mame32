import { drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { H, ICONS, TRAY_Y, UNDO_BTN, W, free, slotPos, tileRect } from './engine';
import type { State } from './engine';

function tile(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, icon: number, dim: boolean) {
  fillRound(ctx, x, y + 4, w, h, 8, '#a16207');
  fillRound(ctx, x, y, w, h, 8, dim ? '#d6d3d1' : '#fef3c7');
  ctx.save();
  if (dim) ctx.globalAlpha = 0.45;
  text(ctx, ICONS[icon], x + w / 2, y + h / 2 + 9, { size: 26, align: 'center' });
  ctx.restore();
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  ctx.fillStyle = '#14532d';
  ctx.fillRect(0, 0, W, H);
  text(ctx, `${s.tiles.filter((t) => !t.taken).length} tiles left`, 16, 36, { size: 14, color: '#bbf7d0', weight: 700 });
  fillRound(ctx, UNDO_BTN.x, UNDO_BTN.y, UNDO_BTN.w, UNDO_BTN.h, 10, s.undoLeft > 0 && s.lastTaken >= 0 ? '#facc15' : '#334155');
  text(ctx, `↶ Undo ${s.undoLeft}`, UNDO_BTN.x + UNDO_BTN.w / 2, UNDO_BTN.y + 23, { size: 13, color: '#0f172a', align: 'center', weight: 800 });
  s.tiles.forEach((t, i) => {
    if (t.taken) return;
    const r = tileRect(t);
    tile(ctx, r.x, r.y, r.w, r.h, t.icon, !free(s.tiles, i));
  });
  // Tray.
  fillRound(ctx, slotPos(0, s.traySize).x - 30, TRAY_Y, s.traySize * 44 + 16, 60, 12, '#78350f');
  for (let k = 0; k < s.traySize; k++) {
    const p = slotPos(k, s.traySize);
    fillRound(ctx, p.x - 20, p.y - 24, 40, 48, 6, k === s.traySize - 1 ? 'rgba(239,68,68,0.35)' : 'rgba(0,0,0,0.3)');
    if (k < s.tray.length) tile(ctx, p.x - 20, p.y - 24, 40, 46, s.tray[k], false);
  }
  for (const f of s.flyers) tile(ctx, f.x + (f.tx - f.x) * f.t - 20, f.y + (f.ty - f.y) * f.t - 24, 40, 46, f.icon, false);
  drawSparks(ctx, s.sparks);
  if (s.banner) {
    fillRound(ctx, W / 2 - 90, H / 2 - 24, 180, 44, 12, 'rgba(15,23,42,0.85)');
    text(ctx, s.banner, W / 2, H / 2 + 6, { size: 20, color: '#fde047', align: 'center', weight: 800 });
  }
}
