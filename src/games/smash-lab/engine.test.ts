import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { CONFIG, STAGE_COUNT, create, destroyed, fireTool, isDown, makeStage, switchTool, toScreen, update } from './engine';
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

function ready(start = 0, d: 'easy' | 'normal' | 'hard' = 'normal'): State {
  const s = create(d, rng('t'), start);
  run(s, 1.1);
  expect(s.bannerT).toBeLessThanOrEqual(0);
  return s;
}

/** Screen point at the foot of the first tower. */
function towerBase(s: State) {
  const p = s.pieces[0].body.getPosition();
  return toScreen(p.x + 0.7, 0.5);
}

describe('smash lab', () => {
  it('builds every stage the same way, with more to smash later on', () => {
    expect(makeStage(3)).toEqual(makeStage(3));
    expect(makeStage(STAGE_COUNT - 1).pieces.length).toBeGreaterThan(makeStage(0).pieces.length);
    for (let i = 0; i < STAGE_COUNT; i++) {
      const st = makeStage(i);
      expect(st.bombs).toBeGreaterThanOrEqual(2);
      expect(st.meteors).toBeGreaterThanOrEqual(1);
    }
  });

  it('towers stand still on their own', () => {
    for (const i of [0, 5, 11]) {
      const s = ready(i);
      run(s, 4);
      expect(destroyed(s)).toBe(0);
      expect(s.totalBroken).toBe(0);
      expect(s.over).toBe(false);
    }
  });

  it('a bomb at the foot of a tower knocks pieces down and scores', () => {
    const s = ready();
    const at = towerBase(s);
    expect(fireTool(s, at.x, at.y)).toBe(true);
    expect(s.bombs).toBe(s.stage.bombs - 1);
    run(s, 3);
    expect(destroyed(s)).toBeGreaterThan(0.3);
    expect(s.score).toBeGreaterThan(0);
  });

  it('switching tools drops a meteor from the sky', () => {
    const s = ready();
    switchTool(s);
    expect(s.tool).toBe('meteor');
    const at = towerBase(s);
    expect(fireTool(s, at.x, 20)).toBe(true);
    expect(s.meteorsLeft).toBe(s.stage.meteors - 1);
    expect(s.meteors).toHaveLength(1);
    run(s, 3);
    expect(s.pieces.some(isDown)).toBe(true);
  });

  it('keys move the aim and fire with Space', () => {
    const s = ready();
    const x0 = s.cursor.x;
    run(s, 0.3, () => inputWith(['left']));
    expect(s.cursor.x).toBeLessThan(x0);
    const bombs = s.bombs;
    update(s, dt, inputWith([], ['action']));
    expect(s.bombs).toBe(bombs - 1);
  });

  it('missing the target with every tool ends the run', () => {
    const s = ready();
    while (s.bombs > 0) fireTool(s, 20, 30);
    switchTool(s);
    while (s.meteorsLeft > 0) fireTool(s, 5, 30);
    run(s, 15);
    expect(s.over).toBe(true);
    expect(s.won).toBe(false);
    expect(s.cause).toMatch(/knocked down/);
  });

  it('a simple player clears every stage on every difficulty', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(d));
      run(s, 600, botPlay);
      expect(s.won).toBe(true);
      expect(s.cleared).toBe(STAGE_COUNT);
    }
    expect(CONFIG.hard.target).toBeGreaterThan(CONFIG.easy.target);
  });

  it('can start further in and remembers how far it got', () => {
    const s = create('easy', rng('start'), 4);
    expect(s.stageIndex).toBe(4);
    expect(s.reached).toBe(4);
    expect(START_POINTS.map((p) => p.index)).toEqual([0, 4, 8]);
  });

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('draw'));
    const ctx = fakeCtx();
    for (let i = 0; i < 6; i++) {
      run(s, 1, botPlay);
      render(ctx, s);
    }
    expect(ctx.bad).toEqual([]);
    expect(ctx.calls).toBeGreaterThan(40);
    expect(spec.hud(s)).toHaveLength(4);
    expect(game.id).toBe('smash-lab');
  });
});
