import { emptyInput } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { BLOCK, CELL, COLS, ROWS, idx, landing, rotate } from './engine';
import type { Piece, State } from './engine';

/** Picks a spot for the current piece: next to its own colour, low down. */
export function plan(s: State, p: Piece = s.piece): { shape: [number, number][]; x: number; turns: number; score: number } {
  let best = { shape: p.shape, x: p.x, turns: 0, score: -Infinity };
  let shape = p.shape;
  for (let t = 0; t < 4; t++) {
    const width = (Math.max(...shape.map((b) => b[0])) + 1) * BLOCK;
    for (let x = 0; x <= COLS - width; x++) {
      const y = landing(s.grid, shape, x, p.y);
      if (y < 0) continue;
      let score = y * 4;
      const cells = new Set<number>();
      for (const [bx, by] of shape) {
        for (let cy = 0; cy < BLOCK; cy++) for (let cx = 0; cx < BLOCK; cx++) cells.add(idx(x + bx * BLOCK + cx, y + by * BLOCK + cy));
      }
      // How wide the patch of this colour would become.
      const v = p.color + 1;
      const seen = new Set<number>(cells);
      const stack = [...cells];
      let lo = COLS;
      let hi = -1;
      while (stack.length) {
        const i = stack.pop()!;
        const c = i % COLS;
        const r = (i - c) / COLS;
        lo = Math.min(lo, c);
        hi = Math.max(hi, c);
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nc = c + dc;
            const nr = r + dr;
            if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
            const n = idx(nc, nr);
            if (seen.has(n) || s.grid[n] !== v) continue;
            seen.add(n);
            stack.push(n);
          }
        }
      }
      score += (hi - lo) * 3;
      for (const i of cells) {
        const c = i % COLS;
        const r = (i - c) / COLS;
        const below = r + 1 < ROWS ? s.grid[idx(c, r + 1)] : 0;
        if (below && below !== v && !cells.has(idx(c, r + 1))) score -= 1.5;
      }
      if (score > best.score) best = { shape, x, turns: t, score };
    }
    shape = rotate(shape);
  }
  return best;
}

/** A careful player: turns the piece, slides it over the spot and drops it. */
export function botInput(s: State, memo: { id: number; x: number; turns: number }): Input {
  if (s.bannerT > 0 || s.flash || s.settling) return emptyInput();
  const p = s.piece;
  if (memo.id !== p.id) {
    if (!s.swapped && plan(s, { ...s.next, x: p.x, y: p.y }).score > plan(s).score + 8) {
      const input = emptyInput();
      input.pressed.add('action2');
      return input;
    }
    const best = plan(s);
    memo.id = p.id;
    memo.x = best.x;
    memo.turns = best.turns;
  }
  const input = emptyInput();
  if (memo.turns > 0) {
    memo.turns--;
    input.pressed.add('up');
    return input;
  }
  if (p.x !== memo.x) {
    input.pointer = { x: (memo.x + (Math.max(...p.shape.map((b) => b[0])) + 1) * BLOCK / 2) * CELL, y: 300, down: true, pressed: false, released: false, active: true };
    return input;
  }
  input.pressed.add('action');
  return input;
}
