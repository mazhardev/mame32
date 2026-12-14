import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import {
  CONFIG,
  COLS,
  LEVEL_COUNT,
  PLAIN,
  ROWS,
  T,
  WALL,
  blend,
  center,
  create,
  exposure,
  findPath,
  lineOfSight,
  makeLevel,
  sees,
  tileAt,
  update,
} from './engine';
import type { State } from './engine';
import { botPlay } from './bot';
import { render } from './draw';
import { START_POINTS, makeSpec } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const dt = 1 / 30;

function run(s: State, seconds: number, input: (s: State) => Input = () => emptyInput()) {
  for (let t = 0; t < seconds && !s.over; t += dt) {
    s.time += dt;
    update(s, dt, input(s));
    s.events.length = 0;
  }
}

/** A room with the banner gone and the seekers parked far away, looking away. */
function quiet(seed = 'quiet'): State {
  const s = create('normal', rng(seed));
  s.bannerT = 0;
  s.banner = '';
  s.bots = [];
  s.repaintT = 1e9;
  for (const k of s.seekers) {
    k.x = -999;
    k.y = -999;
    k.look = 1e9;
  }
  return s;
}

describe('hue hide', () => {
  it('builds every room the same way, walled in and fully connected', () => {
    for (let i = 0; i < LEVEL_COUNT; i++) {
      const a = makeLevel(i);
      expect(makeLevel(i).tiles).toEqual(a.tiles);
      expect(a.tiles[0].every((v) => v === WALL)).toBe(true);
      expect(a.tiles[ROWS - 1].every((v) => v === WALL)).toBe(true);
      const [sc, sr] = a.start;
      expect(a.tiles[sr][sc]).not.toBe(WALL);
      for (const [c, r] of a.seekerStarts) expect(findPath(a.tiles, [sc, sr], [c, r]).length).toBeGreaterThan(0);
      expect(a.time).toBeGreaterThanOrEqual(30);
    }
  });

  it('you start plain, and blending takes the floor colour', () => {
    const s = quiet();
    expect(s.player.color).toBe(PLAIN);
    expect(exposure(s, s.player)).toBe(1);
    expect(blend(s, s.player)).toBe(true);
    expect(s.player.color).toBe(tileAt(s.tiles, s.player.x, s.player.y));
    expect(exposure(s, s.player)).toBe(0);
    expect(blend(s, s.player)).toBe(false);
  });

  it('walks with keys and never through walls', () => {
    const s = quiet();
    const r = Math.floor(s.player.y / T);
    for (let c = 1; c < COLS - 1; c++) if (s.tiles[r][c] === WALL) s.tiles[r][c] = 0;
    s.player.x = center(7);
    run(s, 0.3, () => inputWith(['right']));
    expect(s.player.x).toBeGreaterThan(center(7) + 20);
    expect(s.player.moving).toBe(true);
    run(s, 6, () => inputWith(['up']));
    expect(s.player.y).toBeGreaterThanOrEqual(T);
    expect(tileAt(s.tiles, s.player.x, s.player.y)).not.toBe(WALL);
  });

  it('a seeker torch is a cone that walls block', () => {
    const s = quiet();
    const k = s.seekers[0];
    k.x = center(2);
    k.y = center(1);
    k.dir = 0;
    s.tiles[1][4] = WALL;
    expect(sees(s, k, center(3), center(1))).toBe(true);
    expect(sees(s, k, center(6), center(1))).toBe(false);
    expect(lineOfSight(s.tiles, k.x, k.y, center(6), center(1))).toBe(false);
    expect(sees(s, k, k.x - 60, k.y)).toBe(false);
  });

  it('a seeker finds a blob that stands out, and loses you a life', () => {
    const s = quiet();
    const r = 4;
    for (let c = 1; c < COLS - 1; c++) s.tiles[r][c] = 1;
    s.player.x = center(9);
    s.player.y = center(r);
    const k = s.seekers[0];
    const lives = s.lives;
    for (let i = 0; i < 60 && s.catches === 0; i++) {
      k.x = center(7);
      k.y = center(r);
      k.dir = 0;
      k.look = 5;
      update(s, dt, emptyInput());
    }
    expect(s.lives).toBe(lives - 1);
    expect(s.catches).toBe(1);
  });

  it('a blended, still blob in the torch light stays hidden', () => {
    const s = quiet();
    blend(s, s.player);
    const k = s.seekers[0];
    k.x = s.player.x - 70;
    k.y = s.player.y;
    k.dir = 0;
    for (let c = 0; c < COLS; c++) {
      const r = Math.floor(s.player.y / T);
      if (s.tiles[r][c] !== WALL) s.tiles[r][c] = s.player.color;
    }
    run(s, 3);
    expect(s.player.sus).toBe(0);
    expect(s.catches).toBe(0);
  });

  it('the floor flashes, then repaints a patch', () => {
    const s = quiet();
    s.repaintT = 0;
    run(s, 0.1);
    expect(s.repaint).not.toBeNull();
    const [c, r] = s.repaint!.cells[0];
    const color = s.repaint!.color;
    run(s, 2);
    expect(s.tiles[r][c]).toBe(color);
  });

  it('surviving the clock clears the room and loads the next', () => {
    const s = quiet();
    s.clock = 0.05;
    run(s, 0.1);
    expect(s.levelIndex).toBe(1);
    expect(s.cleared).toBe(1);
    expect(s.reached).toBe(1);
    expect(s.score).toBeGreaterThan(200);
  });

  it('the last room wins the game, and later start points begin further in', () => {
    const s = create('easy', rng('end'), 11);
    expect(s.levelIndex).toBe(11);
    s.bannerT = 0;
    s.clock = 0.05;
    run(s, 0.1);
    expect(s.over && s.won).toBe(true);
    expect(START_POINTS.map((p) => p.index)).toEqual([0, 4, 8]);
  });

  it('a simple careful player clears every room on easy and normal', () => {
    for (const d of ['easy', 'normal'] as const) {
      const s = create(d, rng(`bot-${d}`));
      run(s, 900, botPlay);
      expect(s.won).toBe(true);
    }
    expect(CONFIG.hard.extraSeekers).toBe(1);
  });

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('hard', rng('draw'));
    const ctx = fakeCtx();
    for (let i = 0; i < 5; i++) {
      run(s, 1.5, botPlay);
      render(ctx, s);
    }
    expect(ctx.bad).toEqual([]);
    expect(ctx.calls).toBeGreaterThan(100);
    expect(spec.hud(s)).toHaveLength(4);
    expect(game.id).toBe('hue-hide');
  });
});
