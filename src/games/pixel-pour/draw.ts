import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import {
  BELT_SIDE,
  BELT_X,
  BELT_Y,
  CELL,
  CUP,
  H,
  LANE_W,
  LANE_Y,
  N,
  PIC,
  PIC_X,
  PIC_Y,
  TRAY_SLOT,
  TRAY_Y,
  W,
  beltSpot,
  canLaunch,
  laneX,
  slotX,
} from './engine';
import type { Cup, State } from './engine';
import { PAINTS, PICTURES } from './pictures';

/** All Pixel Pour art is drawn here with plain canvas shapes. */

function mix(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const m = (v: number) => Math.round(v + (255 - v) * amount);
  return `rgb(${m(r)},${m(g)},${m(b)})`;
}

function cup(ctx: CanvasRenderingContext2D, x: number, y: number, c: Cup, size = CUP, dim = false) {
  const color = PAINTS[c.paint].color;
  ctx.globalAlpha = dim ? 0.55 : 1;
  fillRound(ctx, x - size / 2, y - size / 2, size, size, 9, '#0f172a');
  fillRound(ctx, x - size / 2 + 3, y - size / 2 + 3, size - 6, size - 6, 7, color);
  fillRound(ctx, x - size / 2 + 6, y - size / 2 + 5, size - 12, 5, 2, 'rgba(255,255,255,0.45)');
  text(ctx, String(c.amount), x, y + 3, { size: size > 34 ? 15 : 12, color: '#0f172a', weight: 800 });
  ctx.globalAlpha = 1;
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1e1b4b');
  g.addColorStop(1, '#312e81');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  text(ctx, `${s.levelIndex + 1}. ${PICTURES[s.levelIndex].name}`, W / 2, 22, { size: 16, color: '#fde68a', weight: 800 });

  // Belt.
  fillRound(ctx, BELT_X - 18, BELT_Y - 18, BELT_SIDE + 36, BELT_SIDE + 36, 24, '#334155');
  fillRound(ctx, BELT_X + 18, BELT_Y + 18, BELT_SIDE - 36, BELT_SIDE - 36, 10, '#1e293b');
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  const off = (s.time * s.cfg.speed) % 24;
  ctx.setLineDash([10, 14]);
  ctx.lineDashOffset = -off;
  ctx.strokeRect(BELT_X, BELT_Y, BELT_SIDE, BELT_SIDE);
  ctx.setLineDash([]);
  // Entry arrow at the bottom left corner.
  text(ctx, '▲', BELT_X, BELT_Y + BELT_SIDE + 2, { size: 14, color: canLaunch(s) ? '#4ade80' : '#f87171' });

  // Picture.
  for (let c = 0; c < N * N; c++) {
    const x = PIC_X + (c % N) * CELL;
    const y = PIC_Y + Math.floor(c / N) * CELL;
    const color = PAINTS[s.target[c]].color;
    ctx.fillStyle = s.painted[c] ? color : mix(color, 0.78);
    ctx.fillRect(x, y, CELL, CELL);
    if (!s.painted[c]) {
      ctx.fillStyle = 'rgba(15,23,42,0.08)';
      ctx.fillRect(x + CELL / 2 - 2, y + CELL / 2 - 2, 4, 4);
    }
  }
  ctx.strokeStyle = 'rgba(15,23,42,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(PIC_X, PIC_Y, PIC, PIC);

  // Paint shots.
  for (const sh of s.shots) {
    const k = Math.min(1, sh.t / 0.12);
    ctx.strokeStyle = sh.color;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 1 - sh.t / 0.3;
    ctx.beginPath();
    ctx.moveTo(sh.x0, sh.y0);
    ctx.lineTo(sh.x0 + (sh.x1 - sh.x0) * k, sh.y0 + (sh.y1 - sh.y0) * k);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  for (const c of s.belt) {
    const p = beltSpot(c.d);
    cup(ctx, p.x, p.y, c, 30);
  }

  // Tray.
  text(ctx, 'Tray', 18, TRAY_Y - 34, { size: 12, color: '#c7d2fe', align: 'left' });
  for (let i = 0; i < s.cfg.slots; i++) {
    const x = slotX(s, i);
    fillRound(ctx, x - TRAY_SLOT / 2 + 3, TRAY_Y - TRAY_SLOT / 2 + 3, TRAY_SLOT - 6, TRAY_SLOT - 6, 10, 'rgba(255,255,255,0.08)');
    const c = s.tray[i];
    if (c) cup(ctx, x, TRAY_Y, c, 40);
  }

  // Lanes.
  for (let i = 0; i < s.cfg.lanes; i++) {
    const x = laneX(s, i);
    fillRound(ctx, x - LANE_W / 2 + 6, LANE_Y - 10, LANE_W - 12, H - LANE_Y + 2, 12, 'rgba(255,255,255,0.06)');
    const q = s.lanes[i];
    for (let k = Math.min(2, q.length - 1); k >= 0; k--) cup(ctx, x, LANE_Y + 22 + k * 30, q[k], k === 0 ? 46 : 34, k > 0);
    if (q.length > 3) text(ctx, `+${q.length - 3}`, x + LANE_W / 2 - 16, H - 14, { size: 11, color: '#c7d2fe' });
  }

  drawSparks(ctx, s.sparks);

  if (s.phase !== 'play') {
    const msg = s.phase === 'clear' ? 'Picture painted!' : s.cause;
    fillRound(ctx, W / 2 - 120, PIC_Y + PIC / 2 - 26, 240, 52, 12, 'rgba(15,23,42,0.88)');
    text(ctx, msg, W / 2, PIC_Y + PIC / 2, { size: 18, color: s.phase === 'clear' ? '#fde047' : '#fda4af', weight: 800 });
    if (s.phase === 'clear') circle(ctx, W / 2, PIC_Y + PIC / 2 - 40, 4, '#fde047');
  }
}
