import { drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { kind } from './critters';
import { COST, FIGHT_BTN, H, LEVEL_COUNT, REROLL_BTN, SELL_BTN, SHOP_Y, SLOT, SLOTS, TEAM_Y, W, slotX } from './engine';
import type { Fighter, State, Unit } from './engine';

function critter(ctx: CanvasRenderingContext2D, u: Unit | Fighter, x: number, y: number, size: number, flash = 0) {
  fillRound(ctx, x, y, size, size, 12, flash > 0 ? '#fecaca' : '#fefce8');
  text(ctx, kind(u.id).icon, x + size / 2, y + size * 0.42, { size: size * 0.48 });
  fillRound(ctx, x - 2, y + size - 16, 22, 18, 7, '#dc2626');
  text(ctx, String(Math.max(0, u.atk)), x + 9, y + size - 7, { size: 12, color: '#fff', weight: 900 });
  fillRound(ctx, x + size - 20, y + size - 16, 22, 18, 7, '#16a34a');
  text(ctx, String(Math.max(0, u.hp)), x + size - 9, y + size - 7, { size: 12, color: '#fff', weight: 900 });
  if (u.level > 1) {
    fillRound(ctx, x + size - 22, y - 6, 26, 16, 7, '#7c3aed');
    text(ctx, `L${u.level}`, x + size - 9, y + 2, { size: 10, color: '#fff', weight: 900 });
  }
}

function button(ctx: CanvasRenderingContext2D, b: { x: number; y: number; w: number; h: number }, label: string, color: string, on: boolean) {
  fillRound(ctx, b.x, b.y, b.w, b.h, 12, on ? color : '#78716c');
  text(ctx, label, b.x + b.w / 2, b.y + b.h / 2, { size: 14, color: '#fff', weight: 800 });
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#bbf7d0');
  g.addColorStop(1, '#65a30d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  fillRound(ctx, 8, 8, W - 16, 40, 12, 'rgba(20,83,45,0.85)');
  text(ctx, `${s.levelIndex === LEVEL_COUNT - 1 ? 'Final' : `Battle ${s.levelIndex + 1}`}`, 20, 28, { size: 15, color: '#fff', weight: 800, align: 'left' });
  text(ctx, '❤️'.repeat(Math.max(0, s.hearts)), W / 2 + 10, 28, { size: 13 });
  text(ctx, `🪙 ${s.gold}`, W - 20, 28, { size: 15, color: '#fde68a', weight: 900, align: 'right' });
  if (s.phase === 'shop') {
    text(ctx, 'Your team  (front ←)', 18, TEAM_Y - 18, { size: 13, color: '#14532d', weight: 800, align: 'left' });
    for (let i = 0; i < SLOTS; i++) {
      const u = s.team[i];
      const x = slotX(i);
      fillRound(ctx, x, TEAM_Y, SLOT, SLOT, 12, i === s.selected ? '#fde047' : 'rgba(20,83,45,0.25)');
      if (u) critter(ctx, u, x + (i === s.selected ? 3 : 0), TEAM_Y + (i === s.selected ? 3 : 0), SLOT - (i === s.selected ? 6 : 0));
    }
    const sel = s.selected >= 0 ? s.team[s.selected] : null;
    const info = sel ? `${kind(sel.id).name}: ${kind(sel.id).about}` : 'Tap two of your critters to swap them. Front fights first.';
    text(ctx, info, W / 2, TEAM_Y + SLOT + 26, { size: 11, color: '#14532d' });
    text(ctx, `Shop  (${COST} 🪙 each, buy a match to level up)`, 18, SHOP_Y - 18, { size: 13, color: '#14532d', weight: 800, align: 'left' });
    for (let i = 0; i < SLOTS; i++) {
      const id = s.shop[i];
      const x = slotX(i);
      fillRound(ctx, x, SHOP_Y, SLOT, SLOT, 12, 'rgba(255,255,255,0.35)');
      if (id) {
        const k = kind(id);
        critter(ctx, { id, atk: k.atk, hp: k.hp, level: 1 }, x, SHOP_Y, SLOT);
        if (s.team.some((u) => u?.id === id)) text(ctx, '⬆', x + SLOT / 2, SHOP_Y - 6, { size: 13, color: '#7c3aed', weight: 900 });
      }
    }
    button(ctx, REROLL_BTN, '🔄 Reroll 1', '#0369a1', s.gold >= 1);
    button(ctx, SELL_BTN, '💰 Sell', '#b45309', s.selected >= 0);
    button(ctx, FIGHT_BTN, '⚔️ Fight!', '#b91c1c', s.team.some(Boolean));
  } else {
    text(ctx, 'Foes', W / 2, 150, { size: 15, color: '#7f1d1d', weight: 800 });
    s.theirs.forEach((f, i) => critter(ctx, f, 14 + i * 67, 170, SLOT, f.flash));
    text(ctx, '⚔️', 46, 262, { size: 22 });
    s.mine.forEach((f, i) => critter(ctx, f, 14 + i * 67, 290, SLOT, f.flash));
    text(ctx, 'Your team', W / 2, 380, { size: 15, color: '#14532d', weight: 800 });
    if (s.phase === 'result') {
      const msg = s.outcome === 'win' ? 'Victory!' : s.outcome === 'loss' ? 'Defeat, lost a heart' : 'A draw, try again';
      fillRound(ctx, 40, 420, W - 80, 64, 16, s.outcome === 'win' ? 'rgba(21,128,61,0.92)' : 'rgba(127,29,29,0.92)');
      text(ctx, msg, W / 2, 452, { size: 20, color: '#fff', weight: 900 });
    }
  }
  drawSparks(ctx, s.sparks);
  if (s.bannerT > 0) {
    fillRound(ctx, 50, 250, W - 100, 64, 16, 'rgba(20,83,45,0.92)');
    text(ctx, s.banner, W / 2, 282, { size: 22, color: '#fff', weight: 900 });
  }
}
