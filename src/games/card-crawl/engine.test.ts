import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps } from '../_shared/arcade/campaign';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { CARDS, FOES, REWARD_POOL } from './cards';
import { END_BTN, HAND_Y, LEVEL_COUNT, botStep, create, endTurn, handX, incoming, playCard, update } from './engine';
import type { State } from './engine';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
const ready = (s: State) => {
  s.bannerT = 0;
};
function bot(s: State, seconds = 3000) {
  runSteps(update, s, seconds, (st) => {
    if (st.bannerT <= 0) botStep(st);
    return emptyInput();
  }, Math.random, 1 / 10);
}

describe('card crawl', () => {
  it('every card in the pool exists and costs 0 to 3', () => {
    for (const id of [...REWARD_POOL, 'slash', 'brace']) {
      expect(CARDS[id].id).toBe(id);
      expect(CARDS[id].cost).toBeGreaterThanOrEqual(0);
      expect(CARDS[id].cost).toBeLessThanOrEqual(3);
    }
    expect(FOES.length).toBe(LEVEL_COUNT);
  });

  it('a turn starts with 3 energy and 5 cards, and tapping a card plays it', () => {
    const s = create('normal', rng('t'));
    ready(s);
    expect(s.energy).toBe(3);
    expect(s.hand.length).toBe(5);
    const before = s.foe.hp + s.foe.block + s.block;
    update(s, 1 / 30, inputWith([], [], { x: handX(s, 0) + 10, y: HAND_Y + 20, pressed: true, down: true }));
    expect(s.hand.length).toBe(4);
    expect(s.energy).toBe(2);
    expect(s.foe.hp + s.foe.block + s.block).not.toBe(before);
  });

  it('block soaks the foe attack', () => {
    const s = create('normal', rng('b'));
    ready(s);
    s.hand = ['wall', 'brace'];
    s.energy = 3;
    playCard(s, 0);
    playCard(s, 0);
    const hp = s.hp;
    const hit = incoming(s);
    update(s, 1 / 30, inputWith([], [], { x: END_BTN.x + 5, y: END_BTN.y + 5, pressed: true, down: true }));
    runSteps(update, s, 1);
    expect(s.hp).toBe(hp - Math.max(0, hit - 18));
  });

  it('poison ticks on the foe and wears off', () => {
    const s = create('normal', rng('p'));
    ready(s);
    s.hand = ['venom'];
    playCard(s, 0);
    const hp = s.foe.hp;
    endTurn(s);
    runSteps(update, s, 1);
    expect(s.foe.hp).toBe(hp - 5);
    expect(s.foe.poison).toBe(4);
  });

  it('you cannot play a card you cannot pay for', () => {
    const s = create('normal', rng('c'));
    ready(s);
    s.hand = ['crush'];
    s.energy = 2;
    expect(playCard(s, 0)).toBe(false);
  });

  it('a careful bot clears the whole dungeon on every difficulty', () => {
    const wins: Record<string, number> = {};
    for (const d of ['easy', 'normal', 'hard'] as const) {
      wins[d] = 0;
      for (let seed = 0; seed < 8 && wins[d] === 0; seed++) {
        const s = create(d, rng(`${d}-${seed}`));
        bot(s);
        if (s.won) wins[d]++;
      }
      expect(wins[d], d).toBe(1);
    }
    let easyWins = 0;
    for (let seed = 0; seed < 5; seed++) {
      const s = create('easy', rng(`e${seed}`));
      bot(s);
      if (s.won) easyWins++;
    }
    expect(easyWins).toBe(5);
  });

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('r'));
    const ctx = fakeCtx();
    render(ctx, s);
    ready(s);
    s.foe.poison = 3;
    s.foe.block = 4;
    s.foe.weak = 1;
    s.block = 5;
    s.strength = 2;
    render(ctx, s);
    s.phase = 'reward';
    s.rewards = ['crush', 'wind', 'cry'];
    render(ctx, s);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 3, 6]);
    expect(game.achievements?.length).toBe(4);
  });
});
