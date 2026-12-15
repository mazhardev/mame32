import { circle, drawSparks, fillRound, gradientBg, text } from '../_shared/arcade/draw';
import { BUY_BTN, CELL, COST, FIGHT_BTN, H, SELL_BTN, SLOTS, W, sellValue, slotPos } from './engine';
import type { Fighter, Kind, State } from './engine';

const TEAM = ['#2563eb', '#dc2626'];
const TRIM = ['#bfdbfe', '#fecaca'];

function soldier(ctx: CanvasRenderingContext2D, x: number, y: number, kind: Kind, lvl: number, side: number, flash = 0) {
  const r = 11 + Math.min(lvl, 8) * 1.3;
  circle(ctx, x, y + r * 0.35, r * 0.95, flash > 0 ? '#fff' : TEAM[side]);
  circle(ctx, x, y - r * 0.45, r * 0.55, '#fcd9b6');
  ctx.strokeStyle = kind === 'sword' ? '#e5e7eb' : '#a16207';
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (kind === 'sword') {
    ctx.moveTo(x + r * 0.8, y + r * 0.4);
    ctx.lineTo(x + r * 1.3, y - r * 0.9);
  } else {
    ctx.arc(x - r * 0.9, y, r * 0.8, -1.1, 1.1);
  }
  ctx.stroke();
  fillRound(ctx, x - 9, y + r * 0.9, 18, 13, 6, TRIM[side]);
  text(ctx, String(lvl), x, y + r * 0.9 + 7, { size: 10, color: '#0f172a', weight: 800 });
}

function bar(ctx: CanvasRenderingContext2D, f: Fighter) {
  const w = 26;
  ctx.fillStyle = 'rgba(15,23,42,0.35)';
  ctx.fillRect(f.x - w / 2, f.y - 30, w, 4);
  ctx.fillStyle = f.side === 0 ? '#22c55e' : '#f97316';
  ctx.fillRect(f.x - w / 2, f.y - 30, (w * Math.max(0, f.hp)) / Math.max(1, f.max), 4);
}

function button(ctx: CanvasRenderingContext2D, b: { x: number; y: number; w: number; h: number }, label: string, sub: string, color: string, off: boolean) {
  fillRound(ctx, b.x, b.y, b.w, b.h, 12, off ? '#94a3b8' : color);
  text(ctx, label, b.x + b.w / 2, b.y + 20, { size: 16, color: '#fff', weight: 800 });
  text(ctx, sub, b.x + b.w / 2, b.y + 40, { size: 12, color: '#f8fafc', weight: 600 });
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  gradientBg(ctx, W, H, '#d9f99d', '#a3e635');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(0, 290, W, 4);
  text(ctx, `🪙 ${s.coins}`, 16, 30, { size: 18, color: '#3f2d07', weight: 800, align: 'left' });
  text(ctx, '❤️'.repeat(Math.max(0, s.hearts)), W - 16, 30, { size: 16, color: '#000', align: 'right' });
  text(ctx, `Wave ${s.levelIndex + 1}`, W / 2, 30, { size: 18, color: '#14532d', weight: 800 });
  if (s.phase === 'prep') {
    for (let k = 0; k < SLOTS; k++) {
      for (const side of [0, 1] as const) {
        const p = slotPos(k, side);
        fillRound(ctx, p.x - CELL / 2 + 3, p.y - CELL / 2 + 3, CELL - 6, CELL - 6, 10, side === 0 ? 'rgba(37,99,235,0.14)' : 'rgba(220,38,38,0.12)');
        const u = side === 0 ? s.slots[k] : s.enemy[k];
        if (u) soldier(ctx, p.x, p.y, u.kind, u.lvl, side);
      }
      if (k === s.selected) {
        const p = slotPos(k, 0);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.strokeRect(p.x - CELL / 2 + 3, p.y - CELL / 2 + 3, CELL - 6, CELL - 6);
      }
    }
    text(ctx, 'Enemy army', W / 2, 70, { size: 13, color: '#7f1d1d', weight: 700 });
    text(ctx, 'Tap two matching soldiers to merge them', W / 2, 270, { size: 13, color: '#14532d', weight: 700 });
  } else {
    for (const sh of s.shots) {
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sh.x1, sh.y1);
      ctx.lineTo(sh.x2, sh.y2);
      ctx.stroke();
    }
    for (const f of s.fighters) {
      if (f.hp <= 0) continue;
      soldier(ctx, f.x, f.y, f.kind, f.lvl, f.side, f.flash);
      bar(ctx, f);
    }
  }
  drawSparks(ctx, s.sparks);
  const busy = s.phase !== 'prep';
  if (s.selected >= 0 && s.slots[s.selected]) {
    button(ctx, SELL_BTN, 'Sell', `+${sellValue(s.slots[s.selected]!.lvl)} coins`, '#a16207', busy);
  } else {
    button(ctx, BUY_BTN.sword, '⚔️ Sword', `${COST} coins`, '#2563eb', busy || s.coins < COST);
    button(ctx, BUY_BTN.bow, '🏹 Archer', `${COST} coins`, '#0891b2', busy || s.coins < COST);
  }
  button(ctx, FIGHT_BTN, 'Fight!', 'Space', '#dc2626', busy || !s.slots.some(Boolean));
  if (s.phase === 'result') {
    fillRound(ctx, 50, 250, W - 100, 80, 16, 'rgba(15,23,42,0.82)');
    text(ctx, s.lastWin ? 'Victory!' : 'Defeat', W / 2, 290, { size: 30, color: s.lastWin ? '#86efac' : '#fca5a5', weight: 800 });
  }
  if (s.bannerT > 0) {
    fillRound(ctx, 50, 250, W - 100, 80, 16, 'rgba(15,23,42,0.82)');
    text(ctx, s.banner, W / 2, 290, { size: 28, color: '#fff', weight: 800 });
  }
}
