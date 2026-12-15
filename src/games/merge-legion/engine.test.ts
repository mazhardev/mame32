import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps, tapAt } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { BUY_BTN, COST, LEVEL_COUNT, SELL_BTN, SLOTS, budget, buy, create, enemyArmy, moveUnit, simulate, slotPos, startBattle, unitCost, update } from './engine';
import type { State } from './engine';
import { prepare } from './bot';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const tapBtn = (b: { x: number; y: number; w: number; h: number }) => tapAt(b.x + b.w / 2, b.y + b.h / 2);

function commander(st: State) {
  if (st.bannerT > 0 || st.phase !== 'prep') return emptyInput();
  prepare(st);
  return inputWith([], ['action']);
}

describe('merge legion', () => {
  it('every enemy army fits the grid and matches its budget', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      for (let w = 0; w < LEVEL_COUNT; w++) {
        const army = enemyArmy(w, d);
        expect(army.length).toBe(SLOTS);
        const worth = army.reduce((a, u) => a + (u ? unitCost(u.lvl) : 0), 0);
        expect(worth).toBeGreaterThanOrEqual(Math.min(budget(w, d), 1));
        expect(worth).toBeLessThanOrEqual(budget(w, d) * 2);
      }
    }
  });

  it('two matching soldiers merge, different ones swap', () => {
    const s = create('normal', rng('m'));
    s.bannerT = 0;
    buy(s, 'sword');
    buy(s, 'sword');
    buy(s, 'bow');
    const swords = s.slots.map((u, k) => (u?.kind === 'sword' ? k : -1)).filter((k) => k >= 0);
    expect(moveUnit(s, swords[1], swords[0])).toBe(true);
    expect(s.slots[swords[0]]).toEqual({ kind: 'sword', lvl: 2 });
    expect(s.coins).toBe(9 - 3 * COST);
    const bowAt = s.slots.findIndex((u) => u?.kind === 'bow');
    moveUnit(s, bowAt, swords[0]);
    expect(s.slots[swords[0]]?.kind).toBe('bow');
  });

  it('taps recruit, pick, sell and fight', () => {
    const s = create('easy', rng('t'));
    s.bannerT = 0;
    update(s, 1 / 30, tapBtn(BUY_BTN.sword));
    expect(s.slots.filter(Boolean).length).toBe(1);
    const k = s.slots.findIndex(Boolean);
    const p = slotPos(k, 0);
    update(s, 1 / 30, tapAt(p.x, p.y));
    expect(s.selected).toBe(k);
    update(s, 1 / 30, tapBtn(SELL_BTN));
    expect(s.slots.some(Boolean)).toBe(false);
    expect(startBattle(s)).toBe(false);
  });

  it('a bigger army wins a fair fight', () => {
    const strong = Array(SLOTS).fill(null);
    strong[0] = { kind: 'sword', lvl: 4 };
    strong[5] = { kind: 'bow', lvl: 3 };
    const weak = Array(SLOTS).fill(null);
    weak[0] = { kind: 'sword', lvl: 2 };
    weak[5] = { kind: 'bow', lvl: 1 };
    expect(simulate(strong, weak)).toBe(true);
    expect(simulate(weak, strong)).toBe(false);
  });

  it('losing a battle costs a life and replays the wave', () => {
    const s = create('normal', rng('l'), 6);
    s.bannerT = 0;
    buy(s, 'bow');
    runSteps(update, s, 60, (st) => (st.phase === 'prep' && st.bannerT <= 0 && st.hearts === 3 ? inputWith([], ['action']) : emptyInput()));
    expect(s.hearts).toBe(2);
    expect(s.levelIndex).toBe(6);
  });

  it('a careful commander beats all fifteen waves on every difficulty', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng('w' + d));
      runSteps(update, s, 1500, commander);
      expect(s.won, d).toBe(true);
      expect(s.cleared).toBe(LEVEL_COUNT);
    }
    const late = create('hard', rng('late'), 10);
    runSteps(update, late, 800, commander);
    expect(late.won).toBe(true);
  }, 240000);

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('d'));
    const ctx = fakeCtx();
    render(ctx, s);
    s.bannerT = 0;
    prepare(s);
    s.selected = 0;
    render(ctx, s);
    startBattle(s);
    for (let i = 0; i < 4; i++) {
      runSteps(update, s, 1);
      render(ctx, s);
    }
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(4);
    expect(starts.map((p) => p.index)).toEqual([0, 5, 10]);
    expect(game.achievements?.length).toBe(5);
  });
});
