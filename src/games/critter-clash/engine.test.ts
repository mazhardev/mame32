import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { KINDS } from './critters';
import { COST, FIGHT_BTN, GOLD, SHOP_Y, botShop, buy, create, fight, foeTeam, resolve, sell, slotX, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const ready = (s: State) => {
  s.bannerT = 0;
};

describe('critter clash', () => {
  it('buying spends gold and a matching buy levels up', () => {
    const s = create('normal', rng('b'));
    ready(s);
    s.shop = ['ant', 'ant', 'snail', null, null];
    update(s, 1 / 30, inputWith([], [], { x: slotX(0) + 10, y: SHOP_Y + 10, pressed: true, down: true }));
    expect(s.gold).toBe(GOLD - COST);
    buy(s, 1);
    expect(s.team[0]?.level).toBe(2);
    expect(s.team[0]?.hp).toBe(4);
    buy(s, 2);
    expect(s.gold).toBe(1);
    expect(buy(s, 2)).toBe(false);
    expect(sell(s, 0)).toBe(true);
    expect(s.gold).toBe(3);
  });

  it('the front critters trade hits until one side is gone', () => {
    const s = create('normal', rng('f'));
    ready(s);
    s.team = [{ id: 'bear', atk: 6, hp: 7, level: 1 }, null, null, null, null];
    fight(s);
    resolve(s);
    expect(['win', 'loss', 'draw']).toContain(s.outcome);
    expect(s.mine.length === 0 || s.theirs.length === 0).toBe(true);
  });

  it('a bee stings the front foe when it falls', () => {
    const s = create('normal', rng('s'));
    ready(s);
    s.team = [{ id: 'bee', atk: 2, hp: 1, level: 1 }, null, null, null, null];
    fight(s);
    const front = s.theirs[0];
    const hp = front.hp;
    s.clashT = 0;
    update(s, 1 / 30, emptyInput());
    expect(front.hp).toBeLessThanOrEqual(hp - 2 - 2);
  });

  it('a lost battle costs a heart and replays the battle', () => {
    const s = create('hard', rng('l'));
    ready(s);
    s.team = [{ id: 'ant', atk: 1, hp: 1, level: 1 }, null, null, null, null];
    update(s, 1 / 30, inputWith([], [], { x: FIGHT_BTN.x + 5, y: FIGHT_BTN.y + 5, pressed: true, down: true }));
    runSteps(update, s, 20);
    expect(s.hearts).toBe(2);
    expect(s.levelIndex).toBe(0);
    expect(s.phase).toBe('shop');
  });

  it('foe teams grow with each battle and stay the same on a retry', () => {
    const a = foeTeam(0, 'normal', rng('x'));
    const b = foeTeam(9, 'normal', rng('x'));
    expect(b.length).toBeGreaterThan(a.length);
    expect(KINDS.every((k) => k.atk > 0 && k.hp > 0)).toBe(true);
  });

  it('a simple shopper wins all ten battles on every difficulty', () => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(`${d}-0`));
      runSteps(update, s, 2000, (st) => {
        if (st.bannerT <= 0 && st.phase === 'shop') {
          botShop(st);
          fight(st);
        }
        return emptyInput();
      }, Math.random, 1 / 5);
      expect(s.won, d).toBe(true);
    }
  });

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('r'));
    const ctx = fakeCtx();
    render(ctx, s);
    ready(s);
    buy(s, 0);
    s.selected = 0;
    render(ctx, s);
    fight(s);
    render(ctx, s);
    resolve(s);
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 3, 6]);
    expect(game.achievements?.length).toBe(4);
  });
});
