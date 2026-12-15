import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps, tapAt } from '../_shared/arcade/campaign';
import { emptyInput } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { HINT_BTN, LEVEL_COUNT, OPEN_BTN, create, interact, nextStep, room, takeHint, tryCode, update, visible, wheelBox } from './engine';
import type { State } from './engine';
import { ROOMS } from './rooms';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;

/** A player who reads the clues: taps the next useful object, entering its code when it has one. */
function escaper(st: State) {
  if (st.bannerT > 0 || st.exitT > 0) return emptyInput();
  if (st.panel?.kind === 'note') return tapAt(10, 10);
  const o = nextStep(st);
  if (!o) return emptyInput();
  if (o.code) {
    tryCode(st, o.id, o.code);
    return emptyInput();
  }
  return tapAt(o.x + o.w / 2, o.y + o.h / 2);
}

describe('locked room', () => {
  it('every room has a door, and every needed item or reveal comes from somewhere', () => {
    for (const r of ROOMS) {
      expect(r.objects.filter((o) => o.kind === 'door').length).toBe(1);
      const gives = new Set(r.objects.flatMap((o) => (o.gives ?? []).map((g) => g.id)));
      const reveals = new Set(r.objects.flatMap((o) => o.reveals ?? []));
      for (const o of r.objects) {
        if (o.needs) expect(gives.has(o.needs), o.id).toBe(true);
        if (o.hidden) expect(reveals.has(o.id), o.id).toBe(true);
        if (o.kind === 'code' || (o.kind === 'door' && o.code)) expect(o.code).toMatch(/^\d{3,4}$/);
      }
    }
  });

  it('every code is written in a clue of the same room or worked out from one', () => {
    const worked: Record<string, string> = { '415': '4 and 15', '275': '2 seeds', '155': '180', '183': '3', '2025': '2024', '314': '3' };
    for (const r of ROOMS) {
      const notes = r.objects.map((o) => o.note ?? '').join(' ');
      for (const o of r.objects) if (o.code) expect(notes.includes(o.code) || notes.includes(worked[o.code] ?? '###'), o.code).toBe(true);
    }
  });

  it('locks stay shut without the item and a wrong code is refused', () => {
    const s = create('normal', rng('a'), 2);
    s.bannerT = 0;
    interact(s, 'vent');
    expect(s.opened.has('vent')).toBe(false);
    expect(tryCode(s, 'box', '999')).toBe(false);
    expect(s.wrongCodes).toBe(1);
    expect(tryCode(s, 'box', '415')).toBe(true);
    interact(s, 'vent');
    expect(s.opened.has('vent')).toBe(true);
  });

  it('the code wheels and Open button work by touch', () => {
    const s = create('easy', rng('w'), 1);
    s.bannerT = 0;
    const safe = visible(s).find((o) => o.id === 'safe')!;
    update(s, 1 / 30, tapAt(safe.x + 5, safe.y + 5));
    expect(s.panel?.kind).toBe('code');
    const code = [1, 9, 8, 7];
    code.forEach((d, k) => {
      const b = wheelBox(k, 4);
      const up = d <= 5;
      for (let n = 0; n < (up ? d : 10 - d); n++) update(s, 1 / 30, tapAt(b.x + 5, up ? b.y + 5 : b.y + b.h - 5));
    });
    update(s, 1 / 30, tapAt(OPEN_BTN.x + 5, OPEN_BTN.y + 5));
    expect(s.opened.has('safe')).toBe(true);
  });

  it('hints point at the next useful thing and run out', () => {
    const s = create('easy', rng('h'), 3);
    s.bannerT = 0;
    update(s, 1 / 30, tapAt(HINT_BTN.x + 5, HINT_BTN.y + 5));
    expect(s.hintsLeft).toBe(2);
    expect(['rug', 'chest']).toContain(s.hintId);
    const hard = create('hard', rng('h'), 3);
    expect(takeHint(hard)).toBe(false);
  });

  it('the clock ends the run on hard', () => {
    const s = create('hard', rng('c'), 0);
    runSteps(update, s, 200);
    expect(s.over).toBe(true);
    expect(s.cause).toMatch(/Time/);
  });

  it('a player who reads the clues escapes all rooms on every difficulty', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(d));
      runSteps(update, s, 200, escaper);
      expect(s.won, d).toBe(true);
      expect(s.cleared).toBe(LEVEL_COUNT);
    }
  });

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const ctx = fakeCtx();
    for (let i = 0; i < LEVEL_COUNT; i++) {
      const s = create('normal', rng('d'), i);
      render(ctx, s);
      s.bannerT = 0;
      for (const o of room(s).objects) {
        interact(s, o.id);
        render(ctx, s);
        s.panel = null;
      }
    }
    expect(ctx.bad).toEqual([]);
    const s = spec.create('normal', rng('d'));
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 2, 4]);
    expect(game.achievements?.length).toBe(4);
  });
});
