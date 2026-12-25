import { describe, expect, it } from 'vitest';
import { COLS, ROWS, canMove, move, occupancy, parseLayout, solve, solved, starsFor, stateKey } from './engine';
import { LEVEL_PACKS } from './levels';
import { game } from './definition';

describe('klotski', () => {
  it('reads the traditional layout into ten blocks', () => {
    const pieces = parseLayout(['VBBV', 'VBBV', 'VHHV', 'VSSV', 'S..S']);
    expect(pieces.length).toBe(10);
    expect(pieces.filter((p) => p.kind === 'B')).toEqual([{ id: 1, kind: 'B', x: 1, y: 0, w: 2, h: 2 }]);
    expect(pieces.filter((p) => p.kind === 'V').length).toBe(4);
    expect(pieces.filter((p) => p.kind === 'S').length).toBe(4);
    const grid = occupancy(pieces);
    expect([...grid].filter((c) => c === -1).length).toBe(2);
    expect(() => parseLayout(['VBBV', 'VBBV', 'VHHV', 'VSSV'])).toThrow();
  });

  it('slides only into empty squares inside the box', () => {
    const pieces = parseLayout(['VBBV', 'VBBV', 'VHHV', 'VSSV', 'S..S']);
    const small = pieces.find((p) => p.x === 1 && p.y === 3)!;
    expect(canMove(pieces, small.id, 'down')).toBe(true);
    expect(canMove(pieces, small.id, 'up')).toBe(false);
    const corner = pieces.find((p) => p.x === 0 && p.y === 4)!;
    expect(canMove(pieces, corner.id, 'right')).toBe(true);
    expect(canMove(pieces, corner.id, 'left')).toBe(false);
    expect(canMove(pieces, 1, 'up')).toBe(false);
    const after = move(pieces, small.id, 'down');
    expect(after.find((p) => p.id === small.id)).toMatchObject({ x: 1, y: 4 });
    expect(after.length).toBe(pieces.length);
  });

  it('is solved when the big block reaches the bottom middle', () => {
    expect(solved(parseLayout(['SSSS', 'S..S', 'VSSV', 'VBBV', '.BB.']))).toBe(true);
    expect(solved(parseLayout(['VBBV', 'VBBV', 'VHHV', 'VSSV', 'S..S']))).toBe(false);
  });

  it('treats same-shaped blocks as interchangeable in the solver key', () => {
    const a = parseLayout(['S...', '....', '....', '....', '...S']);
    const b = parseLayout(['S...', '....', '....', '....', '...S']).map((p) => ({ ...p, id: 1 - p.id }));
    expect(stateKey(a)).toBe(stateKey(b));
  });

  const all = Object.entries(LEVEL_PACKS).flatMap(([pack, list]) => list.map((def) => [`${pack} ${def.name}`, def] as const));
  it.each(all)('%s is solvable in exactly its par, and the solution replays', (_name, def) => {
    const start = parseLayout(def.rows);
    expect(def.rows.length).toBe(ROWS);
    expect(def.rows.every((r) => r.length === COLS)).toBe(true);
    const r = solve(start);
    expect(r).not.toBeNull();
    expect(r!.steps).toBe(def.par);
    let ps = start;
    for (const s of r!.path) {
      expect(canMove(ps, s.id, s.dir)).toBe(true);
      ps = move(ps, s.id, s.dir);
    }
    expect(solved(ps)).toBe(true);
  });

  it('packs get harder and the classic is last', () => {
    const avg = (k: keyof typeof LEVEL_PACKS) => LEVEL_PACKS[k].reduce((a, l) => a + l.par, 0) / LEVEL_PACKS[k].length;
    expect(avg('easy')).toBeLessThan(avg('normal'));
    expect(avg('normal')).toBeLessThan(avg('hard'));
    expect(LEVEL_PACKS.hard[LEVEL_PACKS.hard.length - 1].name).toBe('Forget-me-not');
    expect(starsFor(10, 10)).toBe(3);
    expect(starsFor(14, 10)).toBe(2);
    expect(starsFor(15, 10)).toBe(1);
    expect(game.achievements?.length).toBe(6);
  });
});
