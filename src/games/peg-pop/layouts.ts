/**
 * Peg patterns for the twelve levels, drawn by hand from simple shapes.
 * Every point sits inside the play field (x 28–372, y 130–525) and no two
 * pegs overlap; `tidy` drops anything that breaks those rules.
 */
type Pt = [number, number];

const line = (x1: number, y1: number, x2: number, y2: number, n: number): Pt[] =>
  Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
  });

const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n: number): Pt[] =>
  Array.from({ length: n }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / Math.max(1, n - 1);
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });

const ring = (cx: number, cy: number, r: number, n: number, turn = 0): Pt[] =>
  Array.from({ length: n }, (_, i) => {
    const a = turn + (Math.PI * 2 * i) / n;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });

export function tidy(pts: Pt[]): Pt[] {
  const out: Pt[] = [];
  for (const [x, y] of pts) {
    if (x < 28 || x > 372 || y < 130 || y > 525) continue;
    if (out.some(([ox, oy]) => (ox - x) ** 2 + (oy - y) ** 2 < 22 * 22)) continue;
    out.push([Math.round(x), Math.round(y)]);
  }
  return out;
}

const D = Math.PI / 180;

export const LAYOUTS: (() => Pt[])[] = [
  // 1. Staggered rows
  () => {
    const pts: Pt[] = [];
    for (let r = 0; r < 7; r++) for (let c = 0; c < 8; c++) pts.push([44 + c * 44 + (r % 2) * 22, 170 + r * 50]);
    return tidy(pts);
  },
  // 2. Rainbow arches
  () => tidy([...arc(200, 560, 120, 200 * D, 340 * D, 9), ...arc(200, 560, 190, 195 * D, 345 * D, 13), ...arc(200, 560, 260, 200 * D, 340 * D, 16), ...arc(200, 560, 330, 210 * D, 330 * D, 17), ...line(50, 160, 350, 160, 8), ...line(40, 230, 40, 500, 6), ...line(360, 230, 360, 500, 6)]),
  // 3. Three rings
  () => tidy([...ring(110, 250, 62, 12), ...ring(290, 250, 62, 12), ...ring(200, 420, 70, 14), ...ring(110, 250, 22, 4), ...ring(290, 250, 22, 4), ...ring(200, 420, 28, 5)]),
  // 4. Diamond lattice
  () => {
    const pts: Pt[] = [];
    for (let r = 0; r < 9; r++) {
      const half = r < 5 ? r : 8 - r;
      for (let c = -half; c <= half; c++) pts.push([200 + c * 40, 150 + r * 44]);
    }
    return tidy([...pts, ...line(40, 200, 40, 480, 7), ...line(360, 200, 360, 480, 7)]);
  },
  // 5. Spiral
  () => {
    const pts: Pt[] = [];
    for (let i = 0; i < 70; i++) {
      const a = i * 0.42;
      const r = 18 + i * 2.6;
      pts.push([200 + Math.cos(a) * r, 330 + Math.sin(a) * r * 1.05]);
    }
    return tidy(pts);
  },
  // 6. Waves
  () => {
    const pts: Pt[] = [];
    for (let w = 0; w < 5; w++) for (let i = 0; i < 12; i++) pts.push([36 + i * 30, 170 + w * 76 + Math.sin(i * 0.8 + w) * 24]);
    return tidy(pts);
  },
  // 7. Funnel
  () => tidy([...line(40, 160, 175, 400, 9), ...line(360, 160, 225, 400, 9), ...line(60, 470, 340, 470, 9), ...line(110, 520, 290, 520, 6), ...line(110, 200, 290, 200, 6), ...line(140, 270, 260, 270, 4), ...line(170, 335, 230, 335, 2)]),
  // 8. Columns
  () => {
    const pts: Pt[] = [];
    for (let c = 0; c < 7; c++) {
      const top = 160 + ((c * 37) % 90);
      for (let r = 0; r < 7; r++) pts.push([50 + c * 50, top + r * 46]);
    }
    return tidy(pts);
  },
  // 9. Honeycomb with holes
  () => {
    const pts: Pt[] = [];
    for (let r = 0; r < 9; r++)
      for (let c = 0; c < 9; c++) {
        if ((r * 3 + c * 5) % 7 === 0) continue;
        pts.push([40 + c * 40 + (r % 2) * 20, 150 + r * 42]);
      }
    return tidy(pts);
  },
  // 10. Smiling face
  () => tidy([...ring(200, 330, 150, 30, -Math.PI / 2), ...ring(140, 280, 26, 7), ...ring(260, 280, 26, 7), ...arc(200, 340, 85, 25 * D, 155 * D, 9), [200, 330]]),
  // 11. Big X in a box
  () => tidy([...line(60, 160, 340, 500, 13), ...line(340, 160, 60, 500, 13), ...line(40, 140, 360, 140, 9), ...line(40, 520, 360, 520, 9), ...line(32, 200, 32, 470, 6), ...line(368, 200, 368, 470, 6)]),
  // 12. Starburst
  () => {
    const pts: Pt[] = [];
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI * 2) / 10 + 0.15;
      for (let i = 1; i <= 7; i++) pts.push([200 + Math.cos(a) * i * 25, 330 + Math.sin(a) * i * 25]);
    }
    return tidy([...pts, ...ring(200, 330, 180, 24)]);
  },
];
