import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { DAWN, ENEMIES, H, PR, UPGRADES, W, bladeCount, bladeRadius, choiceBox, magnetOf, novaRadius, xpNeeded } from './engine';
import type { Enemy, State } from './engine';

/** All Night Swarm art is drawn here with plain canvas shapes. */

function creature(ctx: CanvasRenderingContext2D, e: Enemy, t: number) {
  const k = ENEMIES[e.kind];
  const color = e.hitT > 0 ? '#ffffff' : k.color;
  if (e.kind === 'bat') {
    const flap = Math.sin(t * 18 + e.id) * 5;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(e.x - 12, e.y - 2 + flap);
    ctx.lineTo(e.x, e.y - 4);
    ctx.lineTo(e.x + 12, e.y - 2 + flap);
    ctx.lineTo(e.x, e.y + 4);
    ctx.closePath();
    ctx.fill();
    circle(ctx, e.x, e.y, 5, color);
  } else if (e.kind === 'wisp') {
    circle(ctx, e.x, e.y, k.r + 3, 'rgba(103,232,249,0.25)');
    circle(ctx, e.x, e.y, k.r, color);
  } else {
    const squish = e.kind === 'slime' ? Math.sin(t * 6 + e.id) * 2 : 0;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + squish / 2, k.r + squish, k.r - squish, 0, 0, Math.PI * 2);
    ctx.fill();
    if (e.kind === 'boss') {
      ctx.fillStyle = '#facc15';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(e.x + i * 12 - 6, e.y - k.r + 4);
        ctx.lineTo(e.x + i * 12, e.y - k.r - 12);
        ctx.lineTo(e.x + i * 12 + 6, e.y - k.r + 4);
        ctx.fill();
      }
    }
  }
  const eye = Math.max(1.5, k.r / 6);
  circle(ctx, e.x - k.r / 3, e.y - k.r / 5, eye, '#0f172a');
  circle(ctx, e.x + k.r / 3, e.y - k.r / 5, eye, '#0f172a');
  if (e.kind === 'brute' || e.kind === 'boss') {
    const w = k.r * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(e.x - w / 2, e.y - k.r - 18, w, 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(e.x - w / 2, e.y - k.r - 18, (w * Math.max(0, e.hp)) / e.maxHp, 4);
  }
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  // Night turns to dawn as the clock runs.
  const dawn = Math.min(1, s.clock / DAWN);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, dawn > 0.85 ? '#7c3aed' : '#0b1026');
  g.addColorStop(1, dawn > 0.85 ? '#fb923c' : '#1e1b4b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const ox = W / 2 - s.x;
  const oy = H / 2 - s.y;
  // Grass tufts on a grid so movement shows.
  ctx.fillStyle = 'rgba(134,239,172,0.12)';
  const gs = 60;
  const sx = Math.floor((s.x - W / 2) / gs) * gs;
  const sy = Math.floor((s.y - H / 2) / gs) * gs;
  for (let x = sx; x < s.x + W / 2 + gs; x += gs)
    for (let y = sy; y < s.y + H / 2 + gs; y += gs) {
      const j = ((x * 31 + y * 17) % 23) - 11;
      ctx.fillRect(x + ox + j, y + oy - j / 2, 3, 6);
    }

  ctx.save();
  ctx.translate(ox, oy);
  ctx.strokeStyle = 'rgba(250,204,21,0.08)';
  ctx.beginPath();
  ctx.arc(s.x, s.y, magnetOf(s), 0, Math.PI * 2);
  ctx.stroke();
  for (const gm of s.gems) {
    const c = gm.value >= 6 ? '#f472b6' : gm.value >= 2 ? '#38bdf8' : '#4ade80';
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(gm.x, gm.y - 5);
    ctx.lineTo(gm.x + 4, gm.y);
    ctx.lineTo(gm.x, gm.y + 5);
    ctx.lineTo(gm.x - 4, gm.y);
    ctx.fill();
  }
  if (s.novaFx > 0) {
    ctx.fillStyle = `rgba(253,224,71,${(s.novaFx / 0.35) * 0.35})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, novaRadius(s), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const e of s.enemies) creature(ctx, e, s.time);
  for (const b of s.bolts) circle(ctx, b.x, b.y, 4, '#fde047');
  const blades = bladeCount(s);
  for (let i = 0; i < blades; i++) {
    const a = s.bladeAngle + (i * Math.PI * 2) / blades;
    const bx = s.x + Math.cos(a) * bladeRadius;
    const by = s.y + Math.sin(a) * bladeRadius;
    circle(ctx, bx, by, 8, '#e0e7ff');
    circle(ctx, bx + 3, by - 2, 6, '#1e1b4b');
  }
  // The lantern bearer.
  const blink = s.hurtT > 0 && Math.floor(s.hurtT * 20) % 2 === 0;
  if (!blink) {
    circle(ctx, s.x, s.y, PR + 6, 'rgba(253,224,71,0.18)');
    circle(ctx, s.x, s.y, PR, '#38bdf8');
    circle(ctx, s.x, s.y - 3, PR - 4, '#fde68a');
    circle(ctx, s.x - 3 + Math.cos(s.facing) * 2, s.y - 4, 1.7, '#0f172a');
    circle(ctx, s.x + 3 + Math.cos(s.facing) * 2, s.y - 4, 1.7, '#0f172a');
  }
  drawSparks(ctx, s.sparks);
  ctx.restore();

  // Health and experience bars.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(10, 10, W - 20, 8);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(10, 10, ((W - 20) * s.xp) / xpNeeded(s.level), 8);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(W / 2 - 24, H / 2 + PR + 6, 48, 5);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(W / 2 - 24, H / 2 + PR + 6, (48 * s.hp) / s.maxHp, 5);
  const left = Math.max(0, Math.ceil(DAWN - s.clock));
  text(ctx, left > 0 ? `Dawn in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Sunrise!', W / 2, 32, { size: 14, color: '#fde68a' });

  if (s.choices.length) {
    ctx.fillStyle = 'rgba(2,6,23,0.78)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, `Level ${s.level}! Pick an upgrade`, W / 2, 84, { size: 20, color: '#fde047', weight: 800 });
    s.choices.forEach((id, i) => {
      const b = choiceBox(i);
      const u = UPGRADES[id];
      fillRound(ctx, b.x, b.y, b.w, b.h, 14, '#1e293b');
      text(ctx, u.icon, b.x + 36, b.y + b.h / 2, { size: 30 });
      text(ctx, `${i + 1}. ${u.name}${s.levels[id] ? ` (level ${s.levels[id] + 1})` : ' (new)'}`, b.x + 70, b.y + 30, { size: 16, color: '#f8fafc', align: 'left', weight: 800 });
      text(ctx, u.desc(s.levels[id]), b.x + 70, b.y + 56, { size: 13, color: '#cbd5e1', align: 'left', weight: 500 });
    });
  }
}
