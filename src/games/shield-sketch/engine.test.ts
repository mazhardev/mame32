import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { LEVEL_COUNT, addPoint, canInk, create, drawArcs, release, update } from './engine';
import type { State } from './engine';
import { LEVELS } from './levels';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;

function play(i: number, d: 'easy' | 'normal' | 'hard', seed: string, shield: boolean) {
  const s = create(d, rng(seed), i);
  s.bannerT = 0;
  if (shield) drawArcs(s, LEVELS[i].hint);
  release(s);
  runSteps(update, s, 16);
  return s;
}

describe('shield sketch', () => {
  it('every hint shield fits the ink and keeps the puppy safe', () => {
    for (let i = 0; i < LEVEL_COUNT; i++) {
      for (const d of ['easy', 'normal', 'hard'] as const) {
        for (const seed of ['a', 'b']) {
          const s = play(i, d, seed + i, true);
          expect(s.cleared, `level ${i} ${d} ${seed}`).toBe(1);
        }
      }
    }
  }, 120000);

  it('with no line the bees always get the puppy', () => {
    for (let i = 0; i < LEVEL_COUNT; i++) {
      const s = play(i, 'easy', 'x' + i, false);
      expect(s.cleared).toBe(0);
      expect(s.over).toBe(true);
      expect(s.cause).toMatch(/stung/);
    }
  }, 60000);

  it('ink runs out and cannot cover the puppy', () => {
    const s = create('normal', rng('i'), 0);
    s.bannerT = 0;
    const dog = LEVELS[0].dog;
    expect(canInk(s, dog.x, dog.y)).toBe(false);
    expect(addPoint(s, 10, 300)).toBe(true);
    let x = 10;
    while (addPoint(s, x + 8, 300)) x += 8;
    expect(s.inkUsed).toBeLessThanOrEqual(s.inkMax);
    expect(x).toBeLessThan(10 + s.inkMax + 8);
  });

  it('drawing with the pointer and lifting it starts the swarm', () => {
    const s = create('easy', rng('p'), 0);
    s.bannerT = 0;
    const at = (x: number, y: number, down: boolean, released = false) =>
      inputWith([], [], { x, y, down, pressed: false, released, active: true });
    for (let x = 60; x <= 300; x += 10) update(s, 1 / 30, at(x, 420, true));
    expect(s.line.length).toBeGreaterThan(10);
    update(s, 1 / 30, at(300, 420, false, true));
    expect(s.phase).toBe('swarm');
    expect(s.bees.length).toBe(6);
  });

  it('a player who knows the shields clears all ten levels on hard', () => {
    const s = create('hard', rng('h'));
    let drawn = -1;
    const bot = (st: State) => {
      if (st.bannerT <= 0 && st.phase === 'draw' && drawn !== st.levelIndex + st.cleared * 100) {
        drawn = st.levelIndex + st.cleared * 100;
        drawArcs(st, LEVELS[st.levelIndex].hint);
        return inputWith([], ['action']);
      }
      return emptyInput();
    };
    runSteps(update, s, 400, bot);
    expect(s.won).toBe(true);
    expect(s.cleared).toBe(LEVEL_COUNT);
  }, 120000);

  it('renders every phase cleanly and wires the spec', () => {
    const ctx = fakeCtx();
    for (let i = 0; i < LEVEL_COUNT; i++) {
      const s = create('normal', rng('r'), i);
      render(ctx, s);
      s.bannerT = 0;
      drawArcs(s, LEVELS[i].hint);
      render(ctx, s);
      release(s);
      runSteps(update, s, 2);
      render(ctx, s);
    }
    expect(ctx.bad).toEqual([]);
    const spec = makeSpec(() => 0);
    expect(spec.hud(spec.create('normal', rng('s'))).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 3, 6]);
    expect(game.achievements?.length).toBe(5);
  });
});
