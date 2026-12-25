import { describe, expect, it } from 'vitest';
import { cells, parseLevel, roll, solve, starsFor, step } from './engine';
import type { Block } from './engine';
import { LEVEL_PACKS } from './levels';
import { game } from './definition';

describe('roll the block', () => {
  it('tips over the way a 1×1×2 block should', () => {
    const up: Block = { x: 5, y: 5, o: 'up' };
    expect(roll(up, 'right')).toEqual({ x: 6, y: 5, o: 'h' });
    expect(roll(up, 'left')).toEqual({ x: 3, y: 5, o: 'h' });
    expect(roll(up, 'up')).toEqual({ x: 5, y: 3, o: 'v' });
    expect(roll(up, 'down')).toEqual({ x: 5, y: 6, o: 'v' });
    expect(roll({ x: 3, y: 5, o: 'h' }, 'right')).toEqual({ x: 5, y: 5, o: 'up' });
    expect(roll({ x: 3, y: 5, o: 'h' }, 'down')).toEqual({ x: 3, y: 6, o: 'h' });
    expect(roll({ x: 5, y: 3, o: 'v' }, 'down')).toEqual({ x: 5, y: 5, o: 'up' });
    expect(roll({ x: 5, y: 3, o: 'v' }, 'left')).toEqual({ x: 4, y: 3, o: 'v' });
    // Rolling four times in one direction from standing comes back to standing.
    let b = up;
    for (const d of ['right', 'right', 'left', 'left'] as const) b = roll(b, d);
    expect(b).toEqual(up);
    expect(cells({ x: 1, y: 1, o: 'v' })).toEqual([
      [1, 1],
      [1, 2],
    ]);
  });

  it('falls off edges, breaks fragile tiles and wins only upright on the hole', () => {
    const { level, pos } = parseLevel(['oSofG', 'oooo ']);
    expect(step(level, pos, 'up').outcome).toBe('fall');
    const lie = step(level, pos, 'right');
    expect(lie.outcome).toBe('ok');
    expect(step(level, { ...pos, block: { x: 3, y: 0, o: 'up' } }, 'down').outcome).toBe('fall');
    expect(step(level, { ...pos, block: { x: 2, y: 0, o: 'h' } }, 'left').outcome).toBe('ok');
    const t = parseLevel(['oSoofoG']);
    expect(step(t.level, { ...t.pos, block: { x: 3, y: 0, o: 'h' } }, 'right').outcome).toBe('ok');
    expect(step(t.level, { ...t.pos, block: { x: 2, y: 0, o: 'h' } }, 'right').outcome).toBe('break');
    expect(step(t.level, { ...t.pos, block: { x: 4, y: 0, o: 'h' } }, 'right').outcome).toBe('win');
    expect(step(t.level, { ...t.pos, block: { x: 5, y: 0, o: 'h' } }, 'up').outcome).toBe('fall');
  });

  it('soft switches toggle bridges on contact and heavy ones only when standing', () => {
    const { level, pos } = parseLevel(['Soao11oG']);
    expect(pos.bridges).toBe(0);
    const r = step(level, pos, 'right');
    expect(r.toggled).toEqual([0]);
    expect(r.pos.bridges).toBe(1);
    const h = parseLevel(['SooAo11oG']);
    const lying = step(h.level, { ...h.pos, block: { x: 2, y: 0, o: 'up' } }, 'right');
    expect(lying.toggled).toEqual([]);
    const standing = step(h.level, { ...h.pos, block: { x: 1, y: 0, o: 'h' } }, 'right');
    expect(standing.toggled).toEqual([0]);
    expect(parseLevel(['S5o']).pos.bridges).toBe(1);
  });

  it('every level is solvable in exactly its par number of rolls', () => {
    for (const [pack, list] of Object.entries(LEVEL_PACKS)) {
      list.forEach((def, i) => {
        const { level, pos } = parseLevel(def.rows);
        expect(def.rows.join('').split('S').length - 1, `${pack} ${i + 1} start`).toBe(1);
        expect(def.rows.join('').split('G').length - 1, `${pack} ${i + 1} goal`).toBe(1);
        const path = solve(level, pos);
        expect(path, `${pack} ${i + 1}`).not.toBeNull();
        expect(path!.length, `${pack} ${i + 1}`).toBe(def.par);
        // Replaying the solution really wins.
        let p = pos;
        let outcome = 'ok';
        for (const d of path!) {
          const r = step(level, p, d);
          p = r.pos;
          outcome = r.outcome;
        }
        expect(outcome).toBe('win');
      });
    }
  });

  it('levels get longer from pack to pack', () => {
    const avg = (pack: keyof typeof LEVEL_PACKS) => LEVEL_PACKS[pack].reduce((a, l) => a + l.par, 0) / LEVEL_PACKS[pack].length;
    expect(avg('easy')).toBeLessThan(avg('normal'));
    expect(avg('normal')).toBeLessThan(avg('hard'));
  });

  it('awards stars by rolls against par', () => {
    expect(starsFor(10, 10)).toBe(3);
    expect(starsFor(15, 10)).toBe(2);
    expect(starsFor(16, 10)).toBe(1);
    expect(game.achievements?.length).toBe(6);
    expect(game.hasLevels).toBe(true);
  });
});
