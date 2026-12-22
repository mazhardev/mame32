import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps, tapAt } from '../_shared/arcade/campaign';
import { emptyInput } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { LEVELS, applyGravity, create, findPair, geometry, gw, idx, link, makeBoard, tilesLeft, update } from './engine';
import type { Board } from './engine';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
function blank(cols: number, rows: number): Board {
  return { cols, rows, cells: new Array((cols + 2) * (rows + 2)).fill(-1) };
}

describe('pair link', () => {
  it('fills a board with pairs and a move to make', () => {
    for (let l = 0; l < LEVELS.length; l++) {
      const b = makeBoard(l, rng(`b${l}`));
      expect(tilesLeft(b)).toBe(LEVELS[l].cols * LEVELS[l].rows);
      const counts = new Map<number, number>();
      b.cells.forEach((v) => v >= 0 && counts.set(v, (counts.get(v) ?? 0) + 1));
      for (const n of counts.values()) expect(n % 2).toBe(0);
      expect(findPair(b)).not.toBeNull();
    }
  });

  it('links in a straight line, with one turn and with two turns round the edge', () => {
    const b = blank(4, 4);
    b.cells[idx(b, 0, 0)] = 1;
    b.cells[idx(b, 0, 3)] = 1;
    expect(link(b, idx(b, 0, 0), idx(b, 0, 3))).toHaveLength(2);
    const c = blank(4, 4);
    c.cells[idx(c, 1, 1)] = 2;
    c.cells[idx(c, 3, 2)] = 2;
    expect(link(c, idx(c, 1, 1), idx(c, 3, 2))?.length).toBeLessThanOrEqual(4);
    // Two tiles in the middle walled in on their row: route over the top edge.
    const d = blank(3, 3);
    for (let r = 0; r < 3; r++) for (let col = 0; col < 3; col++) d.cells[idx(d, r, col)] = 9;
    d.cells[idx(d, 1, 0)] = 3;
    d.cells[idx(d, 1, 2)] = 3;
    expect(link(d, idx(d, 1, 0), idx(d, 1, 2))).toBeNull();
    d.cells[idx(d, 0, 0)] = -1;
    d.cells[idx(d, 0, 2)] = -1;
    expect(link(d, idx(d, 1, 0), idx(d, 1, 2))).not.toBeNull();
  });

  it('refuses three turns and different pictures', () => {
    const b = blank(3, 3);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) b.cells[idx(b, r, c)] = 9;
    b.cells[idx(b, 1, 1)] = 4;
    b.cells[idx(b, 0, 0)] = 4;
    expect(link(b, idx(b, 1, 1), idx(b, 0, 0))).toBeNull();
    b.cells[idx(b, 0, 1)] = 5;
    expect(link(b, idx(b, 0, 1), idx(b, 0, 0))).toBeNull();
  });

  it('slides tiles with gravity', () => {
    const b = blank(2, 3);
    b.cells[idx(b, 0, 0)] = 1;
    applyGravity(b, 'down');
    expect(b.cells[idx(b, 2, 0)]).toBe(1);
    applyGravity(b, 'right');
    expect(b.cells[idx(b, 2, 1)]).toBe(1);
    expect(gw(b)).toBe(4);
  });

  it('taps two linkable tiles to clear them', () => {
    const s = create('normal', rng('t'));
    s.introT = 0;
    const p = findPair(s.board)!;
    const { cw, ch, x0, y0 } = geometry(s.board);
    const w = gw(s.board);
    const at = (i: number) => tapAt(x0 + ((i % w) + 0.5) * cw, y0 + (Math.floor(i / w) + 0.5) * ch);
    const before = tilesLeft(s.board);
    update(s, 1 / 30, at(p[0]));
    update(s, 1 / 30, at(p[1]));
    expect(tilesLeft(s.board)).toBe(before - 2);
    expect(s.score).toBeGreaterThan(0);
  });

  it('runs out of time when idle, and the autopilot clears every board', () => {
    const idle = create('hard', rng('i'));
    runSteps(update, idle, 400, () => emptyInput());
    expect(idle.over).toBe(true);
    expect(idle.won).toBe(false);
    for (const d of ['easy', 'hard'] as const) {
      const s = create(d, rng(`auto-${d}`));
      s.autoPlay = true;
      runSteps(update, s, 600, () => emptyInput());
      expect(s.won, d).toBe(true);
    }
  });

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('r'));
    const ctx = fakeCtx();
    render(ctx, s);
    s.picked = findPair(s.board)![0];
    s.hint = findPair(s.board);
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(starts.map((x) => x.index)).toEqual([0, 4, 8]);
    expect(game.achievements).toHaveLength(5);
  });
});
