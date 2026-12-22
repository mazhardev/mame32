import type { DifficultySetting } from '@/types';

/**
 * An n × n × n twisty puzzle cube. Positions use doubled coordinates so
 * every cubie centre is an integer: -(n - 1), …, n - 1 in steps of 2 on each
 * axis. Every sticker remembers its cubie centre, the outward normal of its
 * face and its colour. Turning a layer rotates both.
 */
export type Vec = [number, number, number];

export interface Sticker {
  pos: Vec;
  normal: Vec;
  color: number;
}

export interface Cube {
  n: number;
  stickers: Sticker[];
}

/** Axis 0 = x (right), 1 = y (up), 2 = z (towards you). */
export interface Turn {
  axis: 0 | 1 | 2;
  /** Doubled coordinate of the layer along the axis. */
  layer: number;
  /** +1 = a quarter turn counter-clockwise looking from the positive end of the axis. */
  dir: 1 | -1;
}

export const SIZES: Record<DifficultySetting, number> = { easy: 2, normal: 3, hard: 4 };
export const SCRAMBLE: Record<DifficultySetting, number> = { easy: 10, normal: 22, hard: 32 };
/** Face colours, indexed by face: +x, -x, +y, -y, +z, -z. */
export const COLORS = ['#ef4444', '#f97316', '#f8fafc', '#facc15', '#22c55e', '#3b82f6'];

export function faceIndex(normal: Vec): number {
  for (let a = 0; a < 3; a++) if (normal[a]) return a * 2 + (normal[a] > 0 ? 0 : 1);
  return 0;
}

export function solvedCube(n: number): Cube {
  const stickers: Sticker[] = [];
  const max = n - 1;
  for (let a = 0; a < 3; a++) {
    for (const s of [1, -1]) {
      const normal: Vec = [0, 0, 0];
      normal[a] = s;
      const [b, c] = [0, 1, 2].filter((x) => x !== a);
      for (let i = -max; i <= max; i += 2) {
        for (let j = -max; j <= max; j += 2) {
          const pos: Vec = [0, 0, 0];
          pos[a] = s * max;
          pos[b] = i;
          pos[c] = j;
          stickers.push({ pos, normal, color: faceIndex(normal) });
        }
      }
    }
  }
  return { n, stickers };
}

/** Rotates a vector a quarter turn about a positive axis (counter-clockwise from its tip when dir is +1). */
export function rotate(v: Vec, axis: number, dir: number): Vec {
  const [x, y, z] = v;
  if (axis === 0) return dir > 0 ? [x, -z, y] : [x, z, -y];
  if (axis === 1) return dir > 0 ? [z, y, -x] : [-z, y, x];
  return dir > 0 ? [-y, x, z] : [y, -x, z];
}

export function applyTurn(cube: Cube, t: Turn): Cube {
  return {
    n: cube.n,
    stickers: cube.stickers.map((s) => (s.pos[t.axis] === t.layer ? { pos: rotate(s.pos, t.axis, t.dir), normal: rotate(s.normal, t.axis, t.dir), color: s.color } : s)),
  };
}

export const inverse = (t: Turn): Turn => ({ ...t, dir: -t.dir as 1 | -1 });

export function isSolved(cube: Cube): boolean {
  const seen = new Map<number, number>();
  for (const s of cube.stickers) {
    const f = faceIndex(s.normal);
    const c = seen.get(f);
    if (c === undefined) seen.set(f, s.color);
    else if (c !== s.color) return false;
  }
  return true;
}

/** A random scramble that never undoes its previous turn. */
export function scramble(n: number, count: number, random: () => number): Turn[] {
  const out: Turn[] = [];
  const max = n - 1;
  while (out.length < count) {
    const axis = Math.floor(random() * 3) as 0 | 1 | 2;
    const layer = -max + 2 * Math.floor(random() * n);
    const dir = random() < 0.5 ? 1 : -1;
    const prev = out[out.length - 1];
    if (prev && prev.axis === axis && prev.layer === layer && prev.dir !== dir) continue;
    // Skip middle-layer turns on odd cubes: they only move the centres around.
    if (n % 2 === 1 && layer === 0 && random() < 0.7) continue;
    out.push({ axis, layer, dir });
  }
  return out;
}

/** The outer face turn for a face letter, clockwise as seen from outside that face. */
export function faceTurn(face: 'U' | 'D' | 'L' | 'R' | 'F' | 'B', n: number, prime = false): Turn {
  const max = n - 1;
  const spec: Record<string, [0 | 1 | 2, number]> = { R: [0, 1], L: [0, -1], U: [1, 1], D: [1, -1], F: [2, 1], B: [2, -1] };
  const [axis, sign] = spec[face];
  // Clockwise from outside is a negative turn about the outward normal.
  const dir = (sign * (prime ? 1 : -1)) as 1 | -1;
  return { axis, layer: sign * max, dir };
}

/* ------------------------------------------------------------ drawing maths */

export interface View {
  yaw: number;
  pitch: number;
}

export function viewRotate(v: Vec, view: View): Vec {
  const cy = Math.cos(view.yaw);
  const sy = Math.sin(view.yaw);
  const x1 = v[0] * cy + v[2] * sy;
  const z1 = -v[0] * sy + v[2] * cy;
  const cp = Math.cos(view.pitch);
  const sp = Math.sin(view.pitch);
  return [x1, v[1] * cp - z1 * sp, v[1] * sp + z1 * cp];
}

const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The two unit axes that lie in a face. */
export function faceAxes(normal: Vec): [Vec, Vec] {
  const a = normal.findIndex((x) => x !== 0);
  const [b, c] = [0, 1, 2].filter((x) => x !== a);
  const u: Vec = [0, 0, 0];
  const v: Vec = [0, 0, 0];
  u[b] = 1;
  v[c] = 1;
  return [u, v];
}

/**
 * The layer turn a drag on a sticker asks for. `move` is the drag in screen
 * pixels and `project` maps a 3D direction to screen pixels.
 */
export function dragTurn(sticker: Sticker, move: [number, number], project: (d: Vec) => [number, number]): Turn {
  const [u, v] = faceAxes(sticker.normal);
  const su = project(u);
  const sv = project(v);
  const du = (move[0] * su[0] + move[1] * su[1]) / (Math.hypot(...su) || 1);
  const dv = (move[0] * sv[0] + move[1] * sv[1]) / (Math.hypot(...sv) || 1);
  const along = Math.abs(du) >= Math.abs(dv) ? u : v;
  const sign = Math.abs(du) >= Math.abs(dv) ? Math.sign(du) : Math.sign(dv);
  const want: Vec = [along[0] * sign, along[1] * sign, along[2] * sign];
  // Rotating about w moves the sticker along `along`.
  const w = cross(sticker.normal, along);
  const axis = w.findIndex((x) => x !== 0) as 0 | 1 | 2;
  const e: Vec = [0, 0, 0];
  e[axis] = 1;
  const surface: Vec = [sticker.pos[0] + sticker.normal[0], sticker.pos[1] + sticker.normal[1], sticker.pos[2] + sticker.normal[2]];
  const velocity = cross(e, surface);
  const dir = (dot(velocity, want) >= 0 ? 1 : -1) as 1 | -1;
  return { axis, layer: sticker.pos[axis], dir };
}

export function scoreFor(n: number, moves: number, ms: number): number {
  const base = n === 2 ? 600 : n === 3 ? 2000 : 4000;
  return Math.max(100, Math.round(base - moves * (n === 2 ? 8 : 4) - ms / 1000));
}
