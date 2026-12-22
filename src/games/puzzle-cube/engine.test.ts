import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { applyTurn, dragTurn, faceTurn, inverse, isSolved, rotate, scramble, solvedCube } from './engine';
import type { Cube, Vec } from './engine';
import { game } from './definition';

const run = (c: Cube, turns: ReturnType<typeof scramble>) => turns.reduce(applyTurn, c);

describe('puzzle cube', () => {
  it('has six faces of n × n stickers', () => {
    for (const n of [2, 3, 4]) {
      const c = solvedCube(n);
      expect(c.stickers).toHaveLength(6 * n * n);
      expect(isSolved(c)).toBe(true);
    }
  });

  it('four quarter turns are the identity and a turn can be undone', () => {
    const c = solvedCube(3);
    const r = faceTurn('R', 3);
    const once = applyTurn(c, r);
    expect(isSolved(once)).toBe(false);
    expect(isSolved(applyTurn(once, inverse(r)))).toBe(true);
    expect(isSolved([r, r, r, r].reduce(applyTurn, c))).toBe(true);
  });

  it('rotations keep vectors on the grid', () => {
    const v: Vec = [2, 0, -2];
    for (let a = 0; a < 3; a++) expect(rotate(rotate(v, a, 1), a, -1)).toEqual(v);
    expect(rotate([0, 0, 1], 0, 1)).toEqual([0, -1, 0]);
  });

  it('the sexy move six times returns home', () => {
    const c = solvedCube(3);
    const seq = [faceTurn('R', 3), faceTurn('U', 3), faceTurn('R', 3, true), faceTurn('U', 3, true)];
    let x = c;
    for (let k = 0; k < 6; k++) x = run(x, seq);
    expect(isSolved(x)).toBe(true);
  });

  it('a scramble is undone by playing it backwards', () => {
    const random = createRng('s').next;
    for (const n of [2, 3, 4]) {
      const turns = scramble(n, 25, random);
      const mixed = run(solvedCube(n), turns);
      expect(isSolved(mixed)).toBe(false);
      const back = [...turns].reverse().map(inverse);
      expect(isSolved(run(mixed, back))).toBe(true);
    }
  });

  it('dragging a front sticker sideways turns its row', () => {
    const c = solvedCube(3);
    const front = c.stickers.find((s) => s.normal[2] === 1 && s.pos[0] === 2 && s.pos[1] === 2)!;
    // Straight-on view: x to the right, y up (screen y is down).
    const t = dragTurn(front, [40, 0], (d) => [d[0] * 20, -d[1] * 20]);
    expect(t.axis).toBe(1);
    expect(t.layer).toBe(2);
    const turned = applyTurn(c, t);
    // The top-front-right sticker moved to the right face.
    expect(turned.stickers.some((s) => s.color === front.color && s.normal[0] === 1)).toBe(true);
    const up = dragTurn(front, [0, -40], (d) => [d[0] * 20, -d[1] * 20]);
    expect(up.axis).toBe(0);
    expect(up.layer).toBe(2);
  });

  it('has a full definition', () => {
    expect(game.achievements?.length).toBeGreaterThanOrEqual(4);
  });
});
