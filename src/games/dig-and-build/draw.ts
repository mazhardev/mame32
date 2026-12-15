import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { AIR, COLS, DIRT, H, ORE, ROCK, ROWS, STONE, T, TOP, W, at, idx } from './engine';
import type { State } from './engine';

const COLOR: Record<number, string> = { [DIRT]: '#92400e', [STONE]: '#6b7280', [ORE]: '#6b7280', [ROCK]: '#1f2937' };

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const night = s.phase === 'night';
  const dusk = s.phase === 'day' && s.clock < 8 ? 1 - s.clock / 8 : 0;
  const sky = ctx.createLinearGradient(0, TOP, 0, TOP + 200);
  sky.addColorStop(0, night ? '#0b1026' : dusk > 0.5 ? '#7c2d12' : '#38bdf8');
  sky.addColorStop(1, night ? '#1e1b4b' : dusk > 0.5 ? '#f59e0b' : '#bae6fd');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  if (night) circle(ctx, 300, TOP + 40, 14, '#f1f5f9');
  else circle(ctx, 60 + (1 - s.clock / s.dayLen) * 240, TOP + 40 + dusk * 60, 16, '#fde047');
  // Cave background behind dug dirt and stone.
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const v = s.grid[idx(c, r)];
      const x = c * T;
      const y = TOP + r * T;
      if (v === AIR) {
        if (r >= s.surface[c]) {
          ctx.fillStyle = '#3f2a1a';
          ctx.fillRect(x, y, T, T);
        }
        continue;
      }
      ctx.fillStyle = COLOR[v];
      ctx.fillRect(x, y, T, T);
      if (v === DIRT && at(s, c, r - 1) === AIR && r <= s.surface[c]) {
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(x, y, T, 3);
      }
      if (v === ORE) {
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(x + 3, y + 3, 3, 3);
        ctx.fillRect(x + 7, y + 6, 3, 3);
      }
      if (v === STONE) {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(x, y, T, 1);
      }
    }
  }
  // Glooms: round shadow blobs with glowing eyes.
  for (const g of s.glooms) {
    circle(ctx, g.x + g.w / 2, g.y + g.h / 2, g.w / 2 + 1, g.burrow ? '#581c87' : '#312e81');
    circle(ctx, g.x + 3.5, g.y + 5, 1.6, '#f0abfc');
    circle(ctx, g.x + g.w - 3.5, g.y + 5, 1.6, '#f0abfc');
  }
  // Player.
  const p = s.player;
  if (!(s.hurtT > 0 && Math.floor(s.hurtT * 10) % 2 === 0)) {
    fillRound(ctx, p.x, p.y + 8, p.w, p.h - 8, 3, '#0ea5e9');
    circle(ctx, p.x + p.w / 2, p.y + 5, 5, '#fcd9b6');
    fillRound(ctx, p.x - 1, p.y - 1, p.w + 2, 4, 2, '#eab308');
    circle(ctx, p.x + p.w / 2 + s.face * 2, p.y + 5, 1.2, '#1c1917');
  }
  if (night) {
    const light = ctx.createRadialGradient(p.x + p.w / 2, p.y + p.h / 2, 20, p.x + p.w / 2, p.y + p.h / 2, 150);
    light.addColorStop(0, 'rgba(2,6,23,0)');
    light.addColorStop(1, 'rgba(2,6,23,0.6)');
    ctx.fillStyle = light;
    ctx.fillRect(0, TOP, W, H - TOP);
  }
  drawSparks(ctx, s.sparks);
  // HUD.
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, W, TOP);
  text(ctx, '❤️'.repeat(Math.max(0, s.hearts)), 10, 16, { size: 13, color: '#000', align: 'left' });
  const t = Math.max(0, Math.ceil(s.clock));
  text(ctx, `${night ? '🌙 Night' : '☀️ Day'} ${s.levelIndex + 1} · ${t}s`, 10, 36, { size: 13, color: night ? '#c4b5fd' : '#fde68a', weight: 700, align: 'left' });
  const pick = (x: number, label: string, n: number, on: boolean, color: string) => {
    fillRound(ctx, x, 6, 74, 36, 8, on ? '#334155' : '#1e293b');
    ctx.fillStyle = color;
    ctx.fillRect(x + 8, 16, 14, 14);
    text(ctx, `${label} ${n}`, x + 48, 24, { size: 12, color: on ? '#fff' : '#94a3b8', weight: 700 });
    if (on) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, 7, 72, 34);
    }
  };
  pick(196, 'Dirt', s.dirt, s.block === DIRT, COLOR[DIRT]);
  pick(276, 'Stone', s.stone, s.block === STONE, COLOR[STONE]);
  if (s.bannerT > 0) {
    fillRound(ctx, 60, 230, W - 120, 70, 16, 'rgba(15,23,42,0.85)');
    text(ctx, s.banner, W / 2, 265, { size: 28, color: '#fff', weight: 800 });
  }
}
