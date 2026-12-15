import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { runSteps, tapAt } from '../_shared/arcade/campaign';
import { inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { readHand, scoreHand } from './cards';
import type { Card } from './cards';
import { HAND_SIZE, PLAY_BTN, cardPos, create, discard, offerRect, pick, play, toggle, update } from './engine';
import { botInput } from './bot';
import { render } from './draw';
import { makeSpec, starts } from './spec';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;
let id = 0;
const c = (rank: number, suit = 0): Card => ({ rank, suit, id: id++ });
const ctx0 = { lastHand: false, discardsLeft: 0 };

describe('hand rush', () => {
  it('reads poker hands', () => {
    expect(readHand([c(5), c(5, 1)]).kind).toBe('Pair');
    expect(readHand([c(5), c(5, 1), c(9), c(9, 2)]).kind).toBe('Two pair');
    expect(readHand([c(2), c(3, 1), c(4), c(5, 2), c(14)]).kind).toBe('Straight');
    expect(readHand([c(2, 1), c(7, 1), c(4, 1), c(11, 1), c(13, 1)]).kind).toBe('Flush');
    expect(readHand([c(8), c(8, 1), c(8, 2), c(3), c(3, 1)]).kind).toBe('Full house');
    expect(readHand([c(6), c(7), c(8), c(9), c(10)]).kind).toBe('Straight flush');
    expect(readHand([c(4), c(9, 1), c(12, 2)]).kind).toBe('High card');
  });

  it('scores chips times mult, with charms', () => {
    const pair = [c(10), c(10, 1)];
    expect(scoreHand(pair, [], ctx0).total).toBe((10 + 20) * 2);
    expect(scoreHand(pair, ['spark'], ctx0).total).toBe((10 + 20) * 6);
    expect(scoreHand(pair, ['twins', 'stack'], ctx0).total).toBe((10 + 20 + 40) * 10);
    expect(scoreHand(pair, ['echo'], { lastHand: true, discardsLeft: 0 }).total).toBe(90);
  });

  it('a later start gives charms for the tables skipped', () => {
    expect(create('normal', rng('a'), 4).charms.length).toBe(4);
    expect(create('normal', rng('a'), 0).charms.length).toBe(0);
  });

  it('picking a charm deals a table; play and discard use up hands and discards', () => {
    const s = create('normal', rng('t'));
    expect(s.phase).toBe('pick');
    const r = offerRect(1);
    update(s, 1 / 30, tapAt(r.x + 10, r.y + 10));
    expect(s.charms.length).toBe(1);
    expect(s.phase).toBe('play');
    expect(s.hand.length).toBe(HAND_SIZE);
    s.bannerT = 0;
    toggle(s, 0);
    toggle(s, 1);
    expect(discard(s)).toBe(true);
    expect(s.discardsLeft).toBe(2);
    expect(s.hand.length).toBe(HAND_SIZE);
    const p = cardPos(0, s.hand.length, false);
    update(s, 1 / 30, tapAt(p.x + 5, p.y + 30));
    expect(s.selected).toEqual([0]);
    update(s, 1 / 30, tapAt(PLAY_BTN.x + 10, PLAY_BTN.y + 10));
    expect(s.handsLeft).toBe(3);
    expect(s.tableScore).toBeGreaterThan(0);
    expect(play(s)).toBe(false);
  });

  it('running out of hands below the target ends the run', () => {
    const s = create('hard', rng('t'));
    pick(s, 0);
    s.bannerT = 0;
    s.target = 1e9;
    runSteps(update, s, 20, (st) => {
      st.selected = [0];
      return inputWith([], ['action']);
    });
    expect(s.over).toBe(true);
    expect(s.cause).toMatch(/hands/);
  });

  it('a careful player beats all twelve tables', () => {
    const seeds = { easy: 'a', normal: 'c', hard: 'n' } as const;
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const s = create(d, rng(seeds[d] + d));
      runSteps(update, s, 2000, botInput);
      expect(s.won).toBe(true);
    }
  }, 120000);

  it('renders cleanly and has a full definition', () => {
    const spec = makeSpec(() => 0);
    const s = spec.create('normal', rng('d'));
    const ctx = fakeCtx();
    for (let i = 0; i < 8; i++) {
      runSteps(update, s, 0.7, botInput);
      render(ctx, s);
    }
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s).length).toBe(3);
    expect(starts.map((p) => p.index)).toEqual([0, 4, 8]);
    expect(game.achievements?.length).toBe(6);
  });
});
