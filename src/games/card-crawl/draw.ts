import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { CARD_H, CARD_W, END_BTN, H, HAND_Y, REWARD_Y, SKIP_BTN, W, canPlay, card, handX, incoming, intent, rewardX } from './engine';
import type { State } from './engine';

const KIND_COLOR = { attack: '#b91c1c', skill: '#1d4ed8', power: '#7e22ce' } as const;

function drawCard(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, w: number, h: number, usable: boolean) {
  const c = card(id);
  fillRound(ctx, x + 2, y + 3, w, h, 10, 'rgba(0,0,0,0.35)');
  fillRound(ctx, x, y, w, h, 10, usable ? '#fef3c7' : '#a8a29e');
  fillRound(ctx, x + 4, y + 4, w - 8, h * 0.36, 7, KIND_COLOR[c.kind]);
  const big = w > 90;
  text(ctx, c.name, x + w / 2, y + 4 + h * 0.18, { size: big ? 13 : 10, color: '#fff', weight: 800 });
  text(ctx, c.lines[0], x + w / 2, y + h * 0.58, { size: big ? 14 : 11, color: '#1c1917', weight: 700 });
  if (c.lines[1]) text(ctx, c.lines[1], x + w / 2, y + h * 0.58 + (big ? 18 : 14), { size: big ? 12 : 10, color: '#44403c' });
  circle(ctx, x + 8, y + 8, big ? 12 : 10, '#0f766e');
  text(ctx, String(c.cost), x + 8, y + 8, { size: big ? 14 : 12, color: '#fff', weight: 900 });
}

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, value: number, max: number, color: string) {
  fillRound(ctx, x, y, w, 12, 6, 'rgba(0,0,0,0.45)');
  fillRound(ctx, x, y, Math.max(6, (w * Math.max(0, value)) / Math.max(1, max)), 12, 6, color);
  text(ctx, `${Math.max(0, value)}/${max}`, x + w / 2, y + 6, { size: 10, color: '#fff', weight: 800 });
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1c1917');
  g.addColorStop(1, '#292524');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Dungeon wall.
  for (let y = 0; y < 300; y += 26) {
    for (let x = (y / 26) % 2 === 0 ? 0 : -24; x < W; x += 48) fillRound(ctx, x + 2, y + 2, 44, 22, 3, 'rgba(120,113,108,0.18)');
  }
  text(ctx, '🔥', 24, 60, { size: 22 });
  text(ctx, '🔥', W - 24, 60, { size: 22 });
  // Foe.
  const f = s.foe;
  const shake = f.shake > 0 ? Math.sin(f.shake * 80) * 5 : 0;
  if (f.hp > 0) {
    text(ctx, f.icon, 180 + shake, 160, { size: 78 });
    const i = intent(s);
    const parts: string[] = [];
    if (i.atk) parts.push(`⚔️ ${incoming(s) / (i.times ?? 1)}${i.times ? `×${i.times}` : ''}`);
    if (i.block) parts.push(`🛡️ ${i.block}`);
    if (i.str) parts.push(`💪 +${i.str}`);
    fillRound(ctx, 110, 70, 140, 30, 12, 'rgba(15,23,42,0.85)');
    text(ctx, parts.join('  '), 180, 85, { size: 14, color: '#fde68a', weight: 800 });
  }
  text(ctx, f.name, 180, 222, { size: 15, color: '#e7e5e4', weight: 800 });
  bar(ctx, 100, 236, 160, f.hp, f.maxHp, '#dc2626');
  const tags: string[] = [];
  if (f.block > 0) tags.push(`🛡️${f.block}`);
  if (f.poison > 0) tags.push(`☠️${f.poison}`);
  if (f.weak > 0) tags.push(`🩹${f.weak}`);
  if (f.str > 0) tags.push(`💪${f.str}`);
  if (tags.length) text(ctx, tags.join(' '), 180, 264, { size: 13, color: '#e7e5e4', weight: 700 });
  // You.
  fillRound(ctx, 8, 290, W - 16, 100, 14, 'rgba(41,37,36,0.9)');
  text(ctx, '🧝 You', 22, 308, { size: 14, color: '#e7e5e4', weight: 800, align: 'left' });
  bar(ctx, 22, 322, 150, s.hp, s.maxHp, '#16a34a');
  if (s.block > 0) text(ctx, `🛡️ ${s.block}`, 200, 328, { size: 15, color: '#93c5fd', weight: 800 });
  if (s.strength > 0) text(ctx, `💪 ${s.strength}`, 260, 328, { size: 14, color: '#fdba74', weight: 800 });
  for (let k = 0; k < Math.max(3, s.energy); k++) circle(ctx, 30 + k * 26, 366, 10, k < s.energy ? '#2dd4bf' : 'rgba(45,212,191,0.2)');
  text(ctx, `Deck ${s.draw.length} · Used ${s.discard.length}`, 230, 366, { size: 11, color: '#a8a29e', align: 'right' });
  if (s.phase === 'player') {
    fillRound(ctx, END_BTN.x, END_BTN.y, END_BTN.w, END_BTN.h, 12, '#b45309');
    text(ctx, 'End turn', END_BTN.x + END_BTN.w / 2, END_BTN.y + END_BTN.h / 2, { size: 15, color: '#fff', weight: 800 });
  }
  if (s.phase === 'enemy') text(ctx, `${f.name} acts…`, 120, 420, { size: 14, color: '#fca5a5', weight: 800 });
  s.hand.forEach((id, k) => drawCard(ctx, id, handX(s, k), HAND_Y, CARD_W, CARD_H, canPlay(s, k)));
  for (const fl of s.floats) {
    ctx.globalAlpha = Math.min(1, fl.t * 2);
    text(ctx, fl.text, fl.x, fl.y, { size: 18, color: fl.color, weight: 900 });
    ctx.globalAlpha = 1;
  }
  drawSparks(ctx, s.sparks);
  if (s.phase === 'reward') {
    ctx.fillStyle = 'rgba(12,10,9,0.88)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'Pick a card for your deck', W / 2, 190, { size: 18, color: '#fde68a', weight: 800 });
    s.rewards.forEach((id, k) => drawCard(ctx, id, rewardX(k), REWARD_Y, 100, 140, true));
    fillRound(ctx, SKIP_BTN.x, SKIP_BTN.y, SKIP_BTN.w, SKIP_BTN.h, 12, '#57534e');
    text(ctx, 'Skip', SKIP_BTN.x + SKIP_BTN.w / 2, SKIP_BTN.y + SKIP_BTN.h / 2, { size: 15, color: '#fff', weight: 800 });
    text(ctx, `Deck: ${s.deckList.length} cards`, W / 2, 500, { size: 12, color: '#a8a29e' });
  }
  if (s.bannerT > 0) {
    fillRound(ctx, 30, 250, W - 60, 64, 16, 'rgba(12,10,9,0.92)');
    text(ctx, s.banner, W / 2, 282, { size: 18, color: '#fde68a', weight: 900 });
  }
}
