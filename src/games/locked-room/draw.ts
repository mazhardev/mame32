import { drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { CLOSE_BTN, H, HINT_BTN, INV_Y, OPEN_BTN, ROOM_BOTTOM, ROOM_TOP, W, room, visible, wheelBox } from './engine';
import type { State } from './engine';

function wrap(ctx: CanvasRenderingContext2D, str: string, max: number) {
  const words = str.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > max && line) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const r = room(s);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = r.wall;
  ctx.fillRect(0, ROOM_TOP, W, ROOM_BOTTOM - ROOM_TOP);
  ctx.fillStyle = r.floor;
  ctx.fillRect(0, 280, W, ROOM_BOTTOM - 280);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(0, 276, W, 4);
  const pulse = 0.5 + 0.5 * Math.sin(s.time * 8);
  for (const o of visible(s)) {
    const open = s.opened.has(o.id);
    fillRound(ctx, o.x, o.y, o.w, o.h, 10, o.kind === 'door' ? (open ? '#1f2937' : '#7c2d12') : 'rgba(255,255,255,0.35)');
    const icon = open && o.openIcon ? o.openIcon : o.icon;
    text(ctx, icon, o.x + o.w / 2, o.y + o.h / 2 - 6, { size: Math.min(o.w, o.h) * 0.5, color: '#000' });
    text(ctx, o.label, o.x + o.w / 2, o.y + o.h - 9, { size: 11, color: o.kind === 'door' ? '#fde68a' : '#111827', weight: 700 });
    if (o.kind === 'door' && o.code && !open) text(ctx, '🔢', o.x + o.w - 14, o.y + 16, { size: 16, color: '#000' });
    if (s.hintT > 0 && s.hintId === o.id) {
      ctx.strokeStyle = `rgba(250,204,21,${0.5 + 0.5 * pulse})`;
      ctx.lineWidth = 4;
      ctx.strokeRect(o.x - 3, o.y - 3, o.w + 6, o.h + 6);
    }
  }
  drawSparks(ctx, s.sparks);
  // Top bar.
  text(ctx, `Room ${s.levelIndex + 1}: ${r.name}`, 14, 22, { size: 15, color: '#e2e8f0', weight: 800, align: 'left' });
  if (s.timed) {
    const t = Math.max(0, Math.ceil(s.timeLeft));
    text(ctx, `⏱ ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, 14, 44, { size: 14, color: t < 30 ? '#f87171' : '#94a3b8', weight: 700, align: 'left' });
  }
  fillRound(ctx, HINT_BTN.x, HINT_BTN.y, HINT_BTN.w, HINT_BTN.h, 10, s.hintsLeft > 0 ? '#ca8a04' : '#475569');
  text(ctx, `💡 Hint (${s.hintsLeft})`, HINT_BTN.x + HINT_BTN.w / 2, HINT_BTN.y + HINT_BTN.h / 2, { size: 14, color: '#fff', weight: 700 });
  // Inventory.
  text(ctx, 'Items', 14, INV_Y + 4, { size: 12, color: '#94a3b8', weight: 700, align: 'left' });
  s.inventory.forEach((it, k) => {
    const x = 14 + k * 60;
    fillRound(ctx, x, INV_Y + 14, 52, 44, 8, s.used.has(it.id) ? '#334155' : '#1e3a8a');
    text(ctx, it.icon, x + 26, INV_Y + 36, { size: 24, color: '#000' });
  });
  if (!s.inventory.length) text(ctx, 'Nothing yet. Search the room.', 14, INV_Y + 36, { size: 13, color: '#64748b', align: 'left' });
  if (s.messageT > 0) text(ctx, s.message, W / 2, 530, { size: 15, color: '#fde68a', weight: 700 });
  else text(ctx, 'Tap things to look, open and use your items.', W / 2, 530, { size: 13, color: '#64748b' });
  // Panels.
  if (s.panel?.kind === 'note') {
    fillRound(ctx, 30, 150, W - 60, 220, 16, 'rgba(254,243,199,0.97)');
    ctx.font = '600 16px Inter, system-ui, sans-serif';
    const lines = wrap(ctx, s.panel.text, W - 100);
    lines.forEach((ln, k) => text(ctx, ln, W / 2, 190 + k * 24, { size: 16, color: '#422006', weight: 600 }));
    text(ctx, 'Tap to close', W / 2, 350, { size: 12, color: '#92400e' });
  } else if (s.panel?.kind === 'code') {
    const panel = s.panel;
    const dx = panel.shake > 0 ? Math.sin(panel.shake * 60) * 6 : 0;
    fillRound(ctx, 24 + dx, 200, W - 48, 240, 16, 'rgba(15,23,42,0.95)');
    text(ctx, 'Enter the code', W / 2 + dx, 232, { size: 17, color: '#e2e8f0', weight: 800 });
    panel.digits.forEach((dg, k) => {
      const b = wheelBox(k, panel.digits.length);
      fillRound(ctx, b.x + dx, b.y, b.w, b.h, 10, '#1e293b');
      text(ctx, '▲', b.x + b.w / 2 + dx, b.y + 12, { size: 12, color: '#64748b' });
      text(ctx, String(dg), b.x + b.w / 2 + dx, b.y + b.h / 2 + 2, { size: 30, color: '#f8fafc', weight: 800 });
      text(ctx, '▼', b.x + b.w / 2 + dx, b.y + b.h - 10, { size: 12, color: '#64748b' });
    });
    fillRound(ctx, OPEN_BTN.x, OPEN_BTN.y, OPEN_BTN.w, OPEN_BTN.h, 10, '#16a34a');
    text(ctx, 'Open', OPEN_BTN.x + OPEN_BTN.w / 2, OPEN_BTN.y + OPEN_BTN.h / 2, { size: 16, color: '#fff', weight: 800 });
    fillRound(ctx, CLOSE_BTN.x, CLOSE_BTN.y, CLOSE_BTN.w, CLOSE_BTN.h, 10, '#475569');
    text(ctx, 'Back', CLOSE_BTN.x + CLOSE_BTN.w / 2, CLOSE_BTN.y + CLOSE_BTN.h / 2, { size: 16, color: '#fff', weight: 800 });
  }
  if (s.bannerT > 0) {
    fillRound(ctx, 40, 220, W - 80, 90, 18, 'rgba(15,23,42,0.9)');
    text(ctx, `Room ${s.levelIndex + 1}`, W / 2, 250, { size: 14, color: '#94a3b8', weight: 700 });
    text(ctx, s.banner, W / 2, 282, { size: 26, color: '#fff', weight: 800 });
  }
}
