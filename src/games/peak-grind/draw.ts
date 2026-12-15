import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { BODY_R, HEAD_R } from './physics';
import { H, W, stageOf } from './engine';
import type { State } from './engine';

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const st = stageOf(s);
  const progress = 1 - Math.max(0, Math.min(1, s.camY / Math.max(1, st.height - H)));
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, progress > 0.7 ? '#1e3a8a' : '#60a5fa');
  sky.addColorStop(1, '#e0f2fe');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // Far mountains drift slower than the rock.
  ctx.fillStyle = 'rgba(100,116,139,0.35)';
  for (let k = 0; k < 4; k++) {
    const y = ((k * 260 - s.camY * 0.3) % 1040 + 1040) % 1040 - 200;
    ctx.beginPath();
    ctx.moveTo(-20, y + 200);
    ctx.lineTo(80 + k * 50, y);
    ctx.lineTo(200 + k * 30, y + 200);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(0, -s.camY);
  for (const r of st.rects) {
    if (r.y > s.camY + H || r.y + r.h < s.camY) continue;
    ctx.fillStyle = '#57534e';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = '#78716c';
    ctx.fillRect(r.x, r.y, r.w, Math.min(5, r.h));
    if (r.w < 200) {
      ctx.fillStyle = '#e7e5e4';
      ctx.fillRect(r.x, r.y, r.w, 2);
    }
  }
  // Flag at the top.
  ctx.fillStyle = '#44403c';
  ctx.fillRect(st.flag.x - 1, st.flag.y - 46, 3, 46);
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.moveTo(st.flag.x + 2, st.flag.y - 46);
  ctx.lineTo(st.flag.x + 26, st.flag.y - 38);
  ctx.lineTo(st.flag.x + 2, st.flag.y - 30);
  ctx.fill();
  // Climber: a round mountaineer with a pick on a pole.
  const c = s.c;
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(c.bx, c.by);
  ctx.lineTo(c.hx, c.hy);
  ctx.stroke();
  const a = Math.atan2(c.hy - c.by, c.hx - c.bx);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(c.hx + Math.cos(a + 1.57) * 9, c.hy + Math.sin(a + 1.57) * 9);
  ctx.lineTo(c.hx - Math.cos(a + 1.57) * 9, c.hy - Math.sin(a + 1.57) * 9);
  ctx.stroke();
  circle(ctx, c.hx, c.hy, HEAD_R - 2, c.gripped ? '#f59e0b' : '#94a3b8');
  circle(ctx, c.bx, c.by, BODY_R, '#ea580c');
  circle(ctx, c.bx, c.by - 3, BODY_R * 0.62, '#fcd9b6');
  fillRound(ctx, c.bx - BODY_R * 0.7, c.by - BODY_R, BODY_R * 1.4, 6, 3, '#1d4ed8');
  circle(ctx, c.bx - 3 + Math.cos(a) * 2, c.by - 3 + Math.sin(a) * 2, 1.5, '#1c1917');
  circle(ctx, c.bx + 3 + Math.cos(a) * 2, c.by - 3 + Math.sin(a) * 2, 1.5, '#1c1917');
  ctx.restore();
  drawSparks(ctx, s.sparks);
  // Height meter on the side.
  const top = st.height - 20 - BODY_R - (st.flag.y - BODY_R);
  const now = Math.max(0, st.height - 20 - BODY_R - c.by);
  fillRound(ctx, W - 14, 60, 6, 300, 3, 'rgba(15,23,42,0.25)');
  fillRound(ctx, W - 14, 60 + 300 * (1 - Math.min(1, now / top)), 6, 300 * Math.min(1, now / top), 3, '#f97316');
  text(ctx, `${Math.round(now / 10)} m`, W - 20, 48, { size: 13, color: '#0f172a', weight: 800, align: 'right' });
  text(ctx, `Stage ${s.levelIndex + 1}: ${st.name}`, 12, 22, { size: 14, color: '#0f172a', weight: 800, align: 'left' });
  if (s.flagT > 0) text(ctx, 'Summit! 🚩', W / 2, 200, { size: 34, color: '#b91c1c', weight: 800 });
  if (s.bannerT > 0) {
    fillRound(ctx, 40, 230, W - 80, 90, 18, 'rgba(15,23,42,0.85)');
    text(ctx, `Stage ${s.levelIndex + 1}`, W / 2, 262, { size: 14, color: '#bae6fd', weight: 700 });
    text(ctx, s.banner, W / 2, 294, { size: 26, color: '#fff', weight: 800 });
  }
}
