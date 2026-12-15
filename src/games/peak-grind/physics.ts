/** Peak Grind physics: a round climber and a pick on a stick that grips rock. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Climber {
  bx: number;
  by: number;
  vx: number;
  vy: number;
  hx: number;
  hy: number;
  /** Current pick offset from the body. */
  dx: number;
  dy: number;
  gripped: boolean;
  onGround: boolean;
}

export const BODY_R = 15;
export const HEAD_R = 6;
export const MIN_ARM = 26;
export const GRAVITY = 950;
const MAX_SPEED = 620;
const ARM_RATE = 1100;
const TURN_RATE = 12;

export function clampArm(dx: number, dy: number, reach: number) {
  const len = Math.hypot(dx, dy);
  if (len < 0.001) return { dx: 0, dy: MIN_ARM };
  const l = Math.min(reach, Math.max(MIN_ARM, len));
  return { dx: (dx / len) * l, dy: (dy / len) * l };
}

/** Pushes a circle out of every rect it overlaps. Returns the summed push. */
export function pushOut(x: number, y: number, r: number, rects: Rect[]) {
  let px = 0;
  let py = 0;
  for (const b of rects) {
    const cx = Math.max(b.x, Math.min(x + px, b.x + b.w));
    const cy = Math.max(b.y, Math.min(y + py, b.y + b.h));
    const ox = x + px - cx;
    const oy = y + py - cy;
    const d = Math.hypot(ox, oy);
    if (d >= r) continue;
    if (d > 0.0001) {
      px += (ox / d) * (r - d);
      py += (oy / d) * (r - d);
    } else {
      // Centre inside the rect: leave by the nearest side.
      const left = x + px - b.x;
      const right = b.x + b.w - (x + px);
      const top = y + py - b.y;
      const bottom = b.y + b.h - (y + py);
      const m = Math.min(left, right, top, bottom);
      if (m === top) py -= top + r;
      else if (m === bottom) py += bottom + r;
      else if (m === left) px -= left + r;
      else px += right + r;
    }
  }
  return { px, py };
}

export function hitsAny(x: number, y: number, r: number, rects: Rect[]) {
  for (const b of rects) {
    const cx = Math.max(b.x, Math.min(x, b.x + b.w));
    const cy = Math.max(b.y, Math.min(y, b.y + b.h));
    if (Math.hypot(x - cx, y - cy) < r) return true;
  }
  return false;
}

function settleBody(c: Climber, rects: Rect[]) {
  c.onGround = false;
  for (let k = 0; k < 3; k++) {
    const { px, py } = pushOut(c.bx, c.by, BODY_R, rects);
    if (!px && !py) break;
    c.bx += px;
    c.by += py;
    const n = Math.hypot(px, py);
    const nx = px / n;
    const ny = py / n;
    const vn = c.vx * nx + c.vy * ny;
    if (vn < 0) {
      c.vx -= vn * nx;
      c.vy -= vn * ny;
    }
    if (ny < -0.5) {
      c.onGround = true;
      c.vx *= 0.8;
    }
  }
}

/** One physics step. want is the pick offset the player asks for. */
export function step(c: Climber, rects: Rect[], wantX: number, wantY: number, reach: number, dt: number) {
  const startX = c.bx;
  const startY = c.by;
  // Ease the arm toward what the player wants. It slides straight there,
  // except when that path would cross the body, where it turns around instead.
  const want = clampArm(wantX, wantY, reach);
  const ex = want.dx - c.dx;
  const ey = want.dy - c.dy;
  const el = Math.hypot(ex, ey);
  const maxMove = ARM_RATE * dt;
  const f = el > maxMove ? maxMove / el : 1;
  const nx = c.dx + ex * f;
  const ny = c.dy + ey * f;
  if (Math.hypot(nx, ny) >= MIN_ARM - 0.01) {
    c.dx = nx;
    c.dy = ny;
  } else {
    const curA = Math.atan2(c.dy, c.dx);
    let da = Math.atan2(want.dy, want.dx) - curA;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    const turn = TURN_RATE * dt;
    const a = curA + Math.max(-turn, Math.min(turn, da));
    const l = Math.max(MIN_ARM, Math.hypot(c.dx, c.dy));
    c.dx = Math.cos(a) * l;
    c.dy = Math.sin(a) * l;
  }
  const arm = clampArm(c.dx, c.dy, reach);
  c.dx = arm.dx;
  c.dy = arm.dy;
  // Body falls.
  c.vy += GRAVITY * dt;
  c.bx += c.vx * dt;
  c.by += c.vy * dt;
  settleBody(c, rects);
  // Pick moves toward the body plus offset, stopping on rock.
  const tx = c.bx + c.dx;
  const ty = c.by + c.dy;
  const mx = tx - c.hx;
  const my = ty - c.hy;
  const dist = Math.hypot(mx, my);
  const steps = Math.max(1, Math.ceil(dist / 3));
  let blocked = false;
  for (let k = 1; k <= steps; k++) {
    const nx = c.hx + (mx * 1) / steps;
    const ny = c.hy + (my * 1) / steps;
    if (hitsAny(nx, ny, HEAD_R, rects)) {
      blocked = true;
      break;
    }
    c.hx = nx;
    c.hy = ny;
  }
  c.gripped = blocked || hitsAny(c.hx, c.hy, HEAD_R + 1.5, rects);
  if (blocked) {
    // The pick holds, so the body moves instead.
    c.bx = c.hx - c.dx;
    c.by = c.hy - c.dy;
    settleBody(c, rects);
    // If the body could not get there, the pick slips to stay on the arm.
    const sx = c.bx + c.dx;
    const sy = c.by + c.dy;
    if (Math.hypot(sx - c.hx, sy - c.hy) > 2 && !hitsAny(sx, sy, HEAD_R, rects)) {
      c.hx = sx;
      c.hy = sy;
    }
    c.vx = (c.bx - startX) / dt;
    c.vy = (c.by - startY) / dt;
  }
  const sp = Math.hypot(c.vx, c.vy);
  if (sp > MAX_SPEED) {
    c.vx = (c.vx / sp) * MAX_SPEED;
    c.vy = (c.vy / sp) * MAX_SPEED;
  }
}
