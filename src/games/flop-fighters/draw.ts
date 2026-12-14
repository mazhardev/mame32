import { circle, drawSparks, fillRound, text } from '../_shared/arcade/draw';
import { HEAD_R, partSize } from './physics';
import type { Part } from './physics';
import { H, MAX_HP, SCALE, W, WINS_NEEDED } from './game';
import type { Fighter, State } from './game';

const COLORS = [
  { body: '#38bdf8', limb: '#0ea5e9', dark: '#075985' },
  { body: '#fb7185', limb: '#f43f5e', dark: '#9f1239' },
];
/** Back limbs first, so the near arm and leg sit in front. */
const ORDER: Part[] = ['upperL', 'lowerL', 'thighL', 'shinL', 'torso', 'thighR', 'shinR', 'head', 'upperR', 'lowerR'];

const px = (x: number) => x * SCALE;
const py = (y: number) => H - y * SCALE;

function drawFighter(ctx: CanvasRenderingContext2D, f: Fighter, i: number) {
  const c = COLORS[i];
  for (const p of ORDER) {
    const b = f.doll.bodies[p];
    const pos = b.getPosition();
    const x = px(pos.x);
    const y = py(pos.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    if (p === 'head') {
      circle(ctx, x, y, HEAD_R * SCALE, f.stun > 0 ? '#fde68a' : '#fcd9b6');
      // Eyes look toward the other fighter.
      const ex = f.doll.facing * HEAD_R * SCALE * 0.4;
      circle(ctx, x + ex, y - 2, 2.2, '#1f2937');
      circle(ctx, x + ex + f.doll.facing * 5, y - 2, 2.2, '#1f2937');
      fillRound(ctx, x - HEAD_R * SCALE, y - HEAD_R * SCALE, HEAD_R * SCALE * 2, 5, 2, c.dark);
      if (f.stun > 0) text(ctx, '💫', x, y - HEAD_R * SCALE - 8, { size: 14, align: 'center' });
      continue;
    }
    const [hw, hh] = partSize(p);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-b.getAngle());
    const color = p === 'torso' ? c.body : p.startsWith('lower') || p.startsWith('shin') ? c.limb : c.body;
    fillRound(ctx, -hw * SCALE, -hh * SCALE, hw * SCALE * 2, hh * SCALE * 2, Math.min(hw, hh) * SCALE, color);
    ctx.restore();
  }
  // Fists as small round gloves.
  for (const p of ['lowerL', 'lowerR'] as Part[]) {
    const b = f.doll.bodies[p];
    const tip = b.getWorldPoint({ x: 0, y: -partSize(p)[1] });
    if (Number.isFinite(tip.x) && Number.isFinite(tip.y)) circle(ctx, px(tip.x), py(tip.y), 6, c.dark);
  }
}

function hpBar(ctx: CanvasRenderingContext2D, f: Fighter, i: number) {
  const w = 180;
  const x = i === 0 ? 16 : W - 16 - w;
  fillRound(ctx, x, 12, w, 12, 6, 'rgba(15,23,42,0.6)');
  const fw = (w * f.hp) / MAX_HP;
  if (fw > 0) fillRound(ctx, i === 0 ? x : x + w - fw, 12, fw, 12, 6, f.hp > 30 ? COLORS[i].body : '#facc15');
  text(ctx, i === 0 ? 'You' : 'Bot', i === 0 ? x : x + w, 38, { size: 12, color: '#e2e8f0', align: i === 0 ? 'left' : 'right', weight: 700 });
  for (let k = 0; k < WINS_NEEDED; k++) {
    const cx = i === 0 ? x + 42 + k * 14 : x + w - 42 - k * 14;
    circle(ctx, cx, 34, 5, k < f.wins ? '#facc15' : 'rgba(148,163,184,0.5)');
  }
}

export function render(ctx: CanvasRenderingContext2D, s: State) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1e1b4b');
  g.addColorStop(1, '#4c1d95');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Crowd lights and the ring floor.
  for (let i = 0; i < 12; i++) circle(ctx, 20 + i * 40, 70 + (i % 3) * 8, 3, 'rgba(250,204,21,0.35)');
  fillRound(ctx, 0, H - 4, W, 4, 0, '#a78bfa');
  ctx.fillStyle = '#312e81';
  ctx.fillRect(0, H - 2, W, 2);
  drawFighter(ctx, s.f[1], 1);
  drawFighter(ctx, s.f[0], 0);
  drawSparks(ctx, s.sparks);
  for (const fl of s.floats) {
    text(ctx, fl.text, px(fl.x), py(fl.y), { size: 16, color: '#fef08a', align: 'center', weight: 800 });
  }
  hpBar(ctx, s.f[0], 0);
  hpBar(ctx, s.f[1], 1);
  text(ctx, String(Math.max(0, Math.ceil(s.roundClock))), W / 2, 26, { size: 20, color: '#f8fafc', align: 'center', weight: 800 });
  if (s.banner) {
    text(ctx, s.banner, W / 2, H / 2 - 20, { size: 34, color: '#fde047', align: 'center', weight: 900 });
  }
}
