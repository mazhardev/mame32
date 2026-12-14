import { circle, fillRound, text } from '../_shared/arcade/draw';
import { H, KINDS, ROAD, ROADS, W, WORLD, standings, you } from './engine';
import type { Hole, KindId, State } from './engine';

const CAR_COLORS = ['#ef4444', '#3b82f6', '#facc15', '#f8fafc'];
const ROOFS = ['#b45309', '#be123c', '#0f766e', '#6d28d9'];
const SHIRTS = ['#f472b6', '#38bdf8', '#a3e635', '#fb923c'];

function drawThing(ctx: CanvasRenderingContext2D, kind: KindId, x: number, y: number, dir: number, look: number) {
  const size = KINDS[kind].size;
  ctx.save();
  ctx.translate(x, y);
  switch (kind) {
    case 'cone':
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(5, 5);
      ctx.lineTo(-5, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(-3, 0, 6, 2);
      break;
    case 'person':
      circle(ctx, 0, 2, 5, SHIRTS[look]);
      circle(ctx, 0, -3, 3.2, '#fcd9b6');
      break;
    case 'hydrant':
      fillRound(ctx, -4, -6, 8, 12, 3, '#dc2626');
      circle(ctx, 0, -6, 4, '#b91c1c');
      break;
    case 'bench':
      ctx.rotate(dir);
      fillRound(ctx, -11, -4, 22, 8, 2, '#92400e');
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-11, -1, 22, 1.5);
      break;
    case 'bush':
      circle(ctx, -5, 2, 8, '#15803d');
      circle(ctx, 5, 1, 8, '#16a34a');
      circle(ctx, 0, -4, 8, '#22c55e');
      break;
    case 'car':
    case 'bus': {
      ctx.rotate(dir);
      const len = kind === 'car' ? 30 : 64;
      const wid = kind === 'car' ? 16 : 22;
      fillRound(ctx, -len / 2, -wid / 2, len, wid, 5, kind === 'bus' ? '#facc15' : CAR_COLORS[look]);
      ctx.fillStyle = 'rgba(15,23,42,0.55)';
      if (kind === 'car') ctx.fillRect(2, -wid / 2 + 3, 7, wid - 6);
      else for (let i = 0; i < 6; i++) ctx.fillRect(-len / 2 + 6 + i * 9, -wid / 2 + 3, 6, wid - 6);
      break;
    }
    case 'tree':
      circle(ctx, 3, 4, size, 'rgba(0,0,0,0.15)');
      circle(ctx, 0, 0, size, '#15803d');
      circle(ctx, -size * 0.3, -size * 0.3, size * 0.55, '#22c55e');
      break;
    case 'kiosk':
      fillRound(ctx, -24, -20, 48, 40, 5, '#e2e8f0');
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 ? '#fff' : ROOFS[look];
        ctx.fillRect(-24 + i * 12, -20, 12, 14);
      }
      break;
    case 'house':
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(-40, -36, 86, 82);
      ctx.fillStyle = ROOFS[look];
      ctx.fillRect(-44, -44, 88, 88);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(-44, -44, 88, 44);
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(-6, -10, 12, 20);
      break;
    case 'tower':
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(-60, -56, 130, 130);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(-66, -66, 132, 132);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-52, -52, 104, 104);
      ctx.fillStyle = '#cbd5e1';
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) ctx.fillRect(-46 + i * 24, -46 + j * 24, 16, 16);
      break;
  }
  ctx.restore();
}

function drawGround(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
  ctx.fillStyle = '#86c06c';
  ctx.fillRect(0, 0, WORLD, WORLD);
  // Pavements around each block, then the roads.
  ctx.fillStyle = '#d6d3d1';
  for (const c of ROADS) {
    ctx.fillRect(c - ROAD / 2 - 10, 0, ROAD + 20, WORLD);
    ctx.fillRect(0, c - ROAD / 2 - 10, WORLD, ROAD + 20);
  }
  ctx.fillStyle = '#475569';
  for (const c of ROADS) {
    ctx.fillRect(c - ROAD / 2, 0, ROAD, WORLD);
    ctx.fillRect(0, c - ROAD / 2, WORLD, ROAD);
  }
  // Lane markings only where the camera can see.
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 14]);
  for (const c of ROADS) {
    if (c >= x0 - ROAD && c <= x1 + ROAD) {
      ctx.beginPath();
      ctx.moveTo(c, Math.max(0, y0));
      ctx.lineTo(c, Math.min(WORLD, y1));
      ctx.stroke();
    }
    if (c >= y0 - ROAD && c <= y1 + ROAD) {
      ctx.beginPath();
      ctx.moveTo(Math.max(0, x0), c);
      ctx.lineTo(Math.min(WORLD, x1), c);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
}

function drawHole(ctx: CanvasRenderingContext2D, h: Hole, zoom: number) {
  const g = ctx.createRadialGradient(h.x, h.y, h.r * 0.2, h.x, h.y, h.r);
  g.addColorStop(0, '#020617');
  g.addColorStop(0.8, '#0f172a');
  g.addColorStop(1, '#1e293b');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = h.color;
  ctx.lineWidth = Math.max(3, h.r * 0.12);
  ctx.stroke();
  const size = Math.max(11, 13 / zoom);
  text(ctx, h.name, h.x, h.y - h.r - size * 0.9, { size, color: '#0f172a', weight: 800 });
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const z = s.camZ;
  const halfW = W / 2 / z;
  const halfH = H / 2 / z;
  const x0 = s.camX - halfW;
  const y0 = s.camY - halfH;
  const x1 = s.camX + halfW;
  const y1 = s.camY + halfH;
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(z, z);
  ctx.translate(-s.camX, -s.camY);
  drawGround(ctx, x0, y0, x1, y1);
  // Holes sit in the ground, under everything standing on it.
  for (const h of s.holes) if (h.alive) drawHole(ctx, h, z);
  // Things tipping into a hole shrink and slide towards its centre.
  for (const f of s.falling) {
    const h = s.holes[f.hole];
    const k = 1 - f.t;
    ctx.save();
    ctx.globalAlpha = Math.max(0, k);
    ctx.translate(h.x + (f.x - h.x) * k, h.y + (f.y - h.y) * k);
    ctx.scale(k, k);
    drawThing(ctx, f.kind, 0, 0, f.dir + f.t * 3, f.look);
    ctx.restore();
  }
  const pad = 80;
  for (const t of s.things) {
    if (t.x < x0 - pad || t.x > x1 + pad || t.y < y0 - pad || t.y > y1 + pad) continue;
    drawThing(ctx, t.kind, t.x, t.y, t.dir, t.look);
  }
  for (const f of s.floats) {
    ctx.globalAlpha = Math.min(1, f.t * 2);
    text(ctx, f.text, f.x, f.y - (1 - f.t) * 30, { size: 16 / z, color: '#fff', weight: 800 });
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 6;
  ctx.strokeRect(0, 0, WORLD, WORLD);
  ctx.restore();

  // Mini leaderboard.
  const rows = standings(s);
  fillRound(ctx, W - 118, 8, 110, 16 + rows.length * 16, 8, 'rgba(15,23,42,0.72)');
  rows.forEach((h, i) => {
    const y = 24 + i * 16;
    circle(ctx, W - 106, y, 5, h.color);
    text(ctx, `${i + 1}. ${h.name}`, W - 96, y, { size: 11, color: h.you ? '#93c5fd' : '#fff', align: 'left', weight: h.you ? 800 : 600 });
    text(ctx, h.alive ? String(Math.round(h.r)) : '—', W - 14, y, { size: 11, color: '#cbd5e1', align: 'right' });
  });
  // Clock.
  const secs = Math.ceil(s.left);
  const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  fillRound(ctx, 8, 8, 64, 26, 13, secs <= 10 ? 'rgba(220,38,38,0.85)' : 'rgba(15,23,42,0.72)');
  text(ctx, clock, 40, 21, { size: 14, color: '#fff', weight: 800 });
  // Minimap.
  const mm = 74;
  const mx = 8;
  const my = H - mm - 8;
  fillRound(ctx, mx, my, mm, mm, 6, 'rgba(15,23,42,0.6)');
  for (const h of s.holes) {
    if (!h.alive) continue;
    circle(ctx, mx + (h.x / WORLD) * mm, my + (h.y / WORLD) * mm, Math.max(2.5, (h.r / WORLD) * mm), h.color);
  }
  if (s.noticeT > 0 && s.notice) {
    ctx.globalAlpha = Math.min(1, s.noticeT * 2);
    fillRound(ctx, W / 2 - 140, 44, 280, 30, 15, 'rgba(15,23,42,0.85)');
    text(ctx, s.notice, W / 2, 59, { size: 13, color: '#fff', weight: 700 });
    ctx.globalAlpha = 1;
  }
  if (!you(s).alive) {
    ctx.fillStyle = 'rgba(15,23,42,0.25)';
    ctx.fillRect(0, 0, W, H);
  }
}
