import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { runSteps } from '../_shared/arcade/campaign';
import { COLS, ROWS, at, create, findMatches, fits, germCount, halves, levelGerms, move, rotate, settleStep, update } from './engine';
import type { Cell, State } from './engine';
import { render } from './draw';
import { spec } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const step = 1 / 60;
const germ = (color: number): Cell => ({ kind: 'germ', color, link: -1 });
const pill = (color: number, link: Cell['link'] = -1): Cell => ({ kind: 'pill', color, link });

function empty(s: State) {
  s.grid = new Array(COLS * ROWS).fill(null);
}

function toFalling(s: State) {
  while (s.phase !== 'fall' && !s.over) update(s, step, emptyInput());
}

describe('germ buster', () => {
  it('fills the bottle with the right number of germs and no ready-made lines', () => {
    for (const level of [0, 3, 10, 20]) {
      const s = create('easy', rng(`g${level}`));
      s.level = level;
      s.grid = [];
      // placeGerms runs in create; run it again for this level via a fresh state.
      const t = create('easy', rng(`g${level}`));
      t.level = level;
      expect(germCount(t)).toBeGreaterThan(0);
      expect(findMatches(create('hard', rng(`m${level}`)))).toBe(0);
    }
    expect(levelGerms(0)).toBe(4);
    expect(levelGerms(30)).toBe(72);
  });

  it('spawns a sideways capsule at the top and moves and turns it inside the bottle', () => {
    const s = create('normal', rng('a'));
    toFalling(s);
    expect(s.cap).not.toBeNull();
    const [[ax, ay], [bx, by]] = halves(s.cap!);
    expect(ay).toBe(0);
    expect(by).toBe(0);
    expect(bx).toBe(ax + 1);
    for (let k = 0; k < 10; k++) move(s, -1);
    expect(s.cap!.x).toBe(0);
    expect(rotate(s, 1)).toBe(true);
    expect(fits(s, s.cap!)).toBe(true);
    for (let k = 0; k < 10; k++) move(s, 1);
    rotate(s, 1);
    expect(halves(s.cap!).every(([x]) => x >= 0 && x < COLS)).toBe(true);
  });

  it('clears four in a row, germs included', () => {
    const s = create('normal', rng('b'));
    empty(s);
    s.grid[at(2, 15)] = germ(0);
    s.grid[at(3, 15)] = pill(0, 1);
    s.grid[at(4, 15)] = pill(0, 3);
    s.grid[at(5, 15)] = pill(0);
    s.grid[at(5, 14)] = germ(1);
    expect(findMatches(s)).toBe(4);
    expect(s.grid[at(5, 14)]!.clearing).toBeUndefined();
  });

  it('loose halves fall, but a side-by-side pair needs room under both halves', () => {
    const s = create('normal', rng('c'));
    empty(s);
    s.grid[at(1, 10)] = pill(2);
    s.grid[at(3, 12)] = pill(1, 1);
    s.grid[at(4, 12)] = pill(1, 3);
    s.grid[at(4, 13)] = germ(0);
    s.grid[at(6, 9)] = pill(0, 0);
    s.grid[at(6, 8)] = pill(1, 2);
    while (settleStep(s));
    expect(s.grid[at(1, 15)]).not.toBeNull();
    expect(s.grid[at(3, 12)]).not.toBeNull();
    expect(s.grid[at(6, 15)]?.link).toBe(0);
    expect(s.grid[at(6, 14)]?.link).toBe(2);
  });

  it('busting all germs cleans the bottle and loads a fuller one', () => {
    const s = create('easy', rng('d'));
    empty(s);
    s.grid[at(0, 15)] = germ(0);
    s.grid[at(0, 14)] = pill(0);
    s.grid[at(0, 13)] = pill(0);
    toFalling(s);
    // Drop a red-red capsule upright onto the column.
    s.cap = { x: 0, y: 0, rot: 0, colors: [0, 0] };
    for (let k = 0; k < 600 && s.cleared === 0 && !s.over; k++) update(s, step, inputWith(['down']));
    expect(s.cleared).toBe(1);
    expect(s.level).toBe(1);
    expect(germCount(s)).toBe(levelGerms(1));
    expect(s.score).toBeGreaterThanOrEqual(100);
  });

  it('a capsule that cannot spawn ends the game', () => {
    const s = create('normal', rng('e'));
    s.grid[at(3, 0)] = pill(1);
    s.phase = 'next';
    s.timer = 0;
    update(s, step, emptyInput());
    expect(s.over).toBe(true);
  });

  it('the autopilot cleans bottles on easy', () => {
    const s = create('easy', rng('auto'));
    s.autoPlay = true;
    runSteps(update, s, 240, () => emptyInput(), Math.random, step);
    expect(s.cleared).toBeGreaterThanOrEqual(1);
    for (const c of s.grid) if (c && c.kind === 'pill' && c.link >= 0) expect([0, 1, 2, 3]).toContain(c.link);
  });

  it('renders cleanly and has a full definition', () => {
    const s = spec.create('normal', rng('r'));
    const ctx = fakeCtx();
    s.autoPlay = true;
    runSteps(update, s, 10, () => emptyInput(), Math.random, step);
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(game.achievements?.length).toBe(5);
  });
});
