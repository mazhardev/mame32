import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { SONGS } from './songs';
import { BASE, LANE_W, LEVEL_COUNT, autopilot, buildTiles, create, tapAt, tileBottom, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const ready = (s: State) => {
  s.bannerT = 0;
};

describe('beat tiles', () => {
  it('every song becomes one tile per note, in valid lanes, never repeating a lane twice in a row on a change of pitch', () => {
    for (let i = 0; i < LEVEL_COUNT; i++) {
      const tiles = buildTiles(i);
      expect(tiles.length).toBe(SONGS[i].notes.length);
      for (let k = 1; k < tiles.length; k++) {
        expect(tiles[k].lane).toBeGreaterThanOrEqual(0);
        expect(tiles[k].lane).not.toBe(tiles[k - 1].lane);
        expect(tiles[k].beat).toBeGreaterThan(tiles[k - 1].beat);
      }
    }
  });

  it('tapping a tile at the line plays its note and scores a Perfect', () => {
    const s = create('normal', rng('t'));
    ready(s);
    const t = s.tiles[0];
    s.pos = t.beat;
    tapAt(s, t.lane * LANE_W + 10, tileBottom(s, t) - 10);
    expect(t.hit).toBe(true);
    expect(s.perfects).toBe(1);
    expect(s.events.some((e) => e.startsWith('note'))).toBe(true);
  });

  it('a tap on an empty lane costs a heart', () => {
    const s = create('normal', rng('e'));
    ready(s);
    s.pos = s.tiles[0].beat;
    const empty = [0, 1, 2, 3].find((l) => l !== s.tiles[0].lane && l !== s.tiles[1].lane && l !== s.tiles[2].lane) ?? 0;
    tapAt(s, empty * LANE_W + 10, BASE - 200);
    expect(s.lives).toBe(2);
  });

  it('the D F J K keys tap lanes', () => {
    const s = create('easy', rng('k'));
    ready(s);
    const t = s.tiles[0];
    s.pos = t.beat;
    const input = inputWith([], []);
    input.keys.add(['d', 'f', 'j', 'k'][t.lane]);
    update(s, 1 / 60, input);
    expect(t.hit).toBe(true);
  });

  it('letting tiles slip by ends the run', () => {
    const s = create('hard', rng('s'));
    runSteps(update, s, 30, () => emptyInput());
    expect(s.over).toBe(true);
    expect(s.cause).toMatch(/fell apart/);
  });

  it('the autopilot plays all eight songs on every difficulty', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(d));
      runSteps(update, s, 600, (st) => {
        if (st.bannerT <= 0 && st.endT <= 0) autopilot(st);
        return emptyInput();
      });
      expect(s.won, d).toBe(true);
      expect(s.lives).toBe(s.livesMax);
    }
  });

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('r'));
    const ctx = fakeCtx();
    render(ctx, s);
    ready(s);
    s.pos = 4;
    s.tiles[0].hit = true;
    s.tiles[0].glow = 0.2;
    s.tiles[1].missed = true;
    s.combo = 12;
    s.flash.push({ lane: 1, t: 0.2, bad: true });
    render(ctx, s);
    s.endT = 1;
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 2, 4]);
    expect(game.achievements?.length).toBe(4);
  });
});
