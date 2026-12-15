import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps, tapAt } from '../_shared/arcade/campaign';
import { emptyInput } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { BOX_SIZE, LEVEL_COUNT, bestMove, boltAt, create, free, level, solves, takeBolt, traySizeFor, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;

function ready(d: 'easy' | 'normal' | 'hard' = 'normal', start = 0): State {
  const s = create(d, rng('t'), start);
  s.bannerT = 0;
  s.banner = '';
  return s;
}

/** Taps whatever a careful player would. */
function bot(s: State) {
  if (s.bannerT > 0) return emptyInput();
  const i = bestMove(s.planks, s.bolts, s.boxes, s.queue, s.tray, s.traySize);
  const pick = i >= 0 ? i : s.bolts.findIndex((_, k) => free(s.planks, s.bolts, k));
  if (pick < 0) return emptyInput();
  return tapAt(s.bolts[pick].x, s.bolts[pick].y);
}

describe('bolt out', () => {
  it('every level has whole boxes of bolts and the solver clears it', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      for (let i = 0; i < LEVEL_COUNT; i++) {
        const l = level(i, traySizeFor(d));
        expect(l.bolts.length % BOX_SIZE).toBe(0);
        expect(l.queue.length * BOX_SIZE).toBe(l.bolts.length);
        expect(solves(l, traySizeFor(d))).toBe(true);
      }
    }
  });

  it('covered bolts cannot be taken', () => {
    const s = ready();
    const covered = s.bolts.findIndex((_, i) => !free(s.planks, s.bolts, i));
    if (covered >= 0) expect(takeBolt(s, covered)).toBe(false);
    const open = s.bolts.findIndex((_, i) => free(s.planks, s.bolts, i));
    expect(open).toBeGreaterThanOrEqual(0);
  });

  it('a matching bolt goes into its box, others into the tray', () => {
    const s = ready();
    const colors = s.boxes.map((b) => b!.color);
    const match = s.bolts.findIndex((b, i) => free(s.planks, s.bolts, i) && colors.includes(b.color));
    const other = s.bolts.findIndex((b, i) => free(s.planks, s.bolts, i) && !colors.includes(b.color));
    if (match >= 0) {
      takeBolt(s, match);
      expect(s.boxes.some((b) => b && b.filled > 0) || s.score >= 30).toBe(true);
    }
    if (other >= 0) {
      const before = s.tray.length;
      takeBolt(s, other);
      expect(s.tray.length).toBe(before + 1);
    }
  });

  it('taps pick the bolt under the finger', () => {
    const s = ready();
    const i = s.bolts.findIndex((_, k) => free(s.planks, s.bolts, k));
    expect(boltAt(s, s.bolts[i].x + 3, s.bolts[i].y - 2)).toBeGreaterThanOrEqual(0);
    update(s, 1 / 30, tapAt(s.bolts[i].x, s.bolts[i].y));
    expect(s.moves).toBe(1);
  });

  it('a full tray ends the run', () => {
    const s = ready('hard');
    s.tray = [6, 6, 6];
    const colors = s.boxes.map((b) => b!.color);
    s.bolts.forEach((b) => {
      if (!colors.includes(b.color)) return;
      b.color = 6;
    });
    const any = s.bolts.findIndex((b, i) => free(s.planks, s.bolts, i) && b.color === 6);
    if (any >= 0) {
      takeBolt(s, any);
      expect(s.over).toBe(true);
      expect(s.cause).toMatch(/tray/);
    }
  });

  it('a careful player clears every level on every difficulty', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(d));
      runSteps(update, s, 2000, bot);
      expect(s.won).toBe(true);
      expect(s.cleared).toBe(LEVEL_COUNT);
    }
  });

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('d'));
    const ctx = fakeCtx();
    for (let i = 0; i < 5; i++) {
      runSteps(update, s, 1, bot);
      render(ctx, s);
    }
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 5, 10]);
    expect(game.id).toBe('bolt-out');
  });
});
