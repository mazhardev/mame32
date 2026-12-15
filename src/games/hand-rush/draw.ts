import { drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { CHARMS, SUITS, SUIT_COLORS, rankLabel } from './cards';
import type { Card } from './cards';
import { CARD_H, CARD_W, DISCARD_BTN, H, PLAY_BTN, W, cardPos, offerRect, preview } from './engine';
import type { State } from './engine';

export function drawCard(ctx: CanvasRenderingContext2D, c: Card, x: number, y: number, glow = false, w = CARD_W, h = CARD_H) {
  if (glow) fillRound(ctx, x - 3, y - 3, w + 6, h + 6, 8, '#fde047');
  fillRound(ctx, x, y, w, h, 6, '#f8fafc');
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  const color = SUIT_COLORS[c.suit];
  text(ctx, rankLabel(c.rank), x + 5, y + 16, { size: 14, color, weight: 800 });
  text(ctx, SUITS[c.suit], x + w / 2, y + h - 12, { size: 20, color, align: 'center' });
}

function button(ctx: CanvasRenderingContext2D, r: { x: number; y: number; w: number; h: number }, label: string, color: string, on: boolean) {
  fillRound(ctx, r.x, r.y, r.w, r.h, 12, on ? color : '#334155');
  text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 6, { size: 16, color: on ? '#0f172a' : '#64748b', align: 'center', weight: 800 });
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#065f46';
  ctx.beginPath();
  ctx.ellipse(W / 2, 300, W * 0.62, 250, 0, 0, Math.PI * 2);
  ctx.fill();
  // Charms in hand.
  for (let k = 0; k < 5; k++) {
    const x = 14 + k * 68;
    fillRound(ctx, x, 12, 60, 50, 10, 'rgba(0,0,0,0.25)');
    const charm = CHARMS.find((c) => c.id === s.charms[k]);
    if (charm) {
      text(ctx, charm.icon, x + 30, 40, { size: 20, align: 'center' });
      text(ctx, charm.name, x + 30, 56, { size: 9, color: '#d1fae5', align: 'center' });
    }
  }
  if (s.phase === 'pick') {
    text(ctx, s.cleared ? 'Table cleared! Pick a charm' : 'Pick your first charm', W / 2, 120, { size: 18, color: '#fef3c7', align: 'center', weight: 800 });
    text(ctx, s.charms.length >= 5 ? 'Your oldest charm will be swapped out' : 'Charms change how your hands score', W / 2, 146, { size: 12, color: '#a7f3d0', align: 'center' });
    s.offers.forEach((id, k) => {
      const charm = CHARMS.find((c) => c.id === id)!;
      const r = offerRect(k);
      fillRound(ctx, r.x, r.y, r.w, r.h, 14, k === s.cursor % 3 ? '#fde68a' : '#fef3c7');
      text(ctx, charm.icon, r.x + r.w / 2, r.y + 50, { size: 34, align: 'center' });
      text(ctx, charm.name, r.x + r.w / 2, r.y + 84, { size: 13, color: '#78350f', align: 'center', weight: 800 });
      const words = charm.text.split(' ');
      let line = '';
      let y = r.y + 106;
      for (const w of words) {
        if ((line + ' ' + w).trim().length > 15) {
          text(ctx, line.trim(), r.x + r.w / 2, y, { size: 11, color: '#451a03', align: 'center' });
          line = w;
          y += 15;
        } else line += ' ' + w;
      }
      text(ctx, line.trim(), r.x + r.w / 2, y, { size: 11, color: '#451a03', align: 'center' });
    });
  } else {
    // Table progress.
    text(ctx, `Table ${s.levelIndex + 1}`, W / 2, 96, { size: 13, color: '#a7f3d0', align: 'center' });
    text(ctx, `${s.tableScore.toLocaleString()} / ${s.target.toLocaleString()}`, W / 2, 124, { size: 24, color: '#fef3c7', align: 'center', weight: 800 });
    const frac = Math.min(1, s.tableScore / s.target);
    fillRound(ctx, 40, 136, W - 80, 10, 5, 'rgba(0,0,0,0.3)');
    if (frac > 0) fillRound(ctx, 40, 136, (W - 80) * frac, 10, 5, '#facc15');
    text(ctx, `Hands ${s.handsLeft}   Discards ${s.discardsLeft}`, W / 2, 168, { size: 13, color: '#d1fae5', align: 'center' });
    const look = s.played ?? preview(s);
    if (look) {
      text(ctx, look.kind, W / 2, 214, { size: 20, color: '#ffffff', align: 'center', weight: 800 });
      text(ctx, `${look.chips} chips × ${Math.round(look.mult * 10) / 10} mult`, W / 2, 242, { size: 14, color: '#a7f3d0', align: 'center' });
      text(ctx, `= ${look.total.toLocaleString()}`, W / 2, 274, { size: s.played ? 30 : 20, color: '#fde047', align: 'center', weight: 800 });
    }
    if (s.played) s.played.cards.forEach((c, k) => drawCard(ctx, c, W / 2 - (s.played!.cards.length * 44) / 2 + k * 44, 300));
    s.hand.forEach((c, i) => {
      const sel = s.selected.includes(i);
      const p = cardPos(i, s.hand.length, sel);
      drawCard(ctx, c, p.x, p.y, sel);
      if (i === s.cursor) fillRound(ctx, p.x + CARD_W / 2 - 4, p.y + CARD_H + 6, 8, 4, 2, '#ffffff');
    });
    button(ctx, PLAY_BTN, 'Play hand', '#facc15', s.selected.length > 0 && !s.played);
    button(ctx, DISCARD_BTN, 'Discard', '#f87171', s.selected.length > 0 && s.discardsLeft > 0 && !s.played);
  }
  drawSparks(ctx, s.sparks);
  if (s.banner) {
    fillRound(ctx, 30, H / 2 - 26, W - 60, 48, 12, 'rgba(15,23,42,0.9)');
    text(ctx, s.banner, W / 2, H / 2 + 6, { size: 18, color: '#fde047', align: 'center', weight: 800 });
  }
}
