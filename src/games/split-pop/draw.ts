import { circle, drawSparks, fillRound, gradientBg, text } from '../_shared/arcade/draw';
import { FLOOR, H, LEVELS, RADII, W, playerBox } from './engine';
import type { PowerKind, State } from './engine';

const BUBBLE = ['#facc15', '#4ade80', '#38bdf8', '#f472b6'];
const SKIES: [string, string][] = [
  ['#1e3a8a', '#60a5fa'],
  ['#7c2d12', '#fdba74'],
  ['#14532d', '#86efac'],
  ['#4c1d95', '#c4b5fd'],
];
const POWER_ICON: Record<PowerKind, string> = { double: '2×', sticky: '⚓', freeze: '❄', shield: '🛡', time: '⏱' };

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const [top, bottom] = SKIES[s.level % SKIES.length];
  gradientBg(ctx, W, H, top, bottom);
  // Distant hills.
  ctx.fillStyle = 'rgba(15,23,42,0.25)';
  ctx.beginPath();
  ctx.moveTo(0, FLOOR);
  for (let x = 0; x <= W; x += 20) ctx.lineTo(x, FLOOR - 50 - Math.sin(x / 60 + s.level) * 25);
  ctx.lineTo(W, FLOOR);
  ctx.fill();
  // Ground.
  ctx.fillStyle = '#78350f';
  ctx.fillRect(0, FLOOR, W, H - FLOOR);
  ctx.fillStyle = '#a16207';
  ctx.fillRect(0, FLOOR, W, 4);

  for (const b of s.blocks) {
    fillRound(ctx, b.x, b.y, b.w, b.h, 3, '#b45309');
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, 3);
  }

  for (const r of s.ropes) {
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let y = FLOOR - 26; y > r.tip; y -= 8) {
      ctx.moveTo(r.x - 3, y);
      ctx.lineTo(r.x + 3, y - 4);
      ctx.lineTo(r.x - 3, y - 8);
    }
    ctx.stroke();
    ctx.fillStyle = r.stuck > 0 ? '#facc15' : '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(r.x, r.tip - 6);
    ctx.lineTo(r.x - 5, r.tip + 3);
    ctx.lineTo(r.x + 5, r.tip + 3);
    ctx.fill();
  }

  for (const b of s.bubbles) {
    const r = RADII[b.size];
    circle(ctx, b.x, b.y, r, BUBBLE[b.size]);
    ctx.globalAlpha = 0.35;
    circle(ctx, b.x + r * 0.2, b.y + r * 0.25, r * 0.7, '#000000');
    ctx.globalAlpha = 1;
    circle(ctx, b.x, b.y, r * 0.85, BUBBLE[b.size]);
    circle(ctx, b.x - r * 0.35, b.y - r * 0.35, r * 0.25, 'rgba(255,255,255,0.8)');
  }

  for (const p of s.powers) {
    if (p.life < 2 && Math.floor(p.life * 8) % 2) continue;
    fillRound(ctx, p.x - 10, p.y - 10, 20, 20, 5, '#f8fafc');
    text(ctx, POWER_ICON[p.kind], p.x, p.y + 1, { size: 12, color: '#0f172a' });
  }

  // The hero: a small explorer with a cap.
  const box = playerBox(s);
  const blink = s.invuln > 0 && Math.floor(s.invuln * 10) % 2 === 0;
  if (!blink) {
    const x = s.px;
    fillRound(ctx, x - 8, FLOOR - 18, 16, 16, 5, '#2563eb');
    circle(ctx, x, FLOOR - 23, 7, '#fcd9b6');
    fillRound(ctx, x - 8, FLOOR - 31, 16, 6, 3, '#dc2626');
    fillRound(ctx, x + (s.facing > 0 ? 2 : -10), FLOOR - 28, 8, 3, 1, '#dc2626');
    circle(ctx, x + s.facing * 3, FLOOR - 23, 1.5, '#0f172a');
    fillRound(ctx, x - 7, FLOOR - 3, 6, 3, 1, '#1e293b');
    fillRound(ctx, x + 1, FLOOR - 3, 6, 3, 1, '#1e293b');
    if (s.shield) {
      ctx.strokeStyle = 'rgba(56,189,248,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, box.y + box.h / 2, 20, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  drawSparks(ctx, s.sparks);

  // Timer bar.
  const full = 60 + s.level * 8;
  fillRound(ctx, 8, 6, W - 16, 6, 3, 'rgba(15,23,42,0.35)');
  fillRound(ctx, 8, 6, Math.max(6, (W - 16) * Math.min(1, s.timeLeft / full)), 6, 3, s.timeLeft < 10 ? '#ef4444' : '#f8fafc');
  const status = [s.double > 0 ? '2×' : '', s.sticky > 0 ? '⚓' : '', s.freeze > 0 ? '❄' : ''].filter(Boolean).join(' ');
  if (status) text(ctx, status, W - 30, 24, { size: 13, color: '#fff' });
  text(ctx, `Level ${s.level + 1}/${LEVELS.length}`, 50, 24, { size: 12, color: 'rgba(255,255,255,0.85)' });
  if (s.banner && (s.wait > 0 || s.over)) {
    fillRound(ctx, W / 2 - 140, H / 2 - 50, 280, 44, 12, 'rgba(15,23,42,0.75)');
    text(ctx, s.banner, W / 2, H / 2 - 28, { size: 17, color: '#fde047' });
  }
}
