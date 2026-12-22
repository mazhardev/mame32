import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import {
  BOARD,
  MAX_HOUSES,
  MAX_ROUNDS,
  PASS_START,
  START_CASH,
  botBuildChoice,
  botWantsToBuy,
  build,
  buildable,
  buy,
  endTurn,
  houseCost,
  netWorth,
  newGame,
  rentFor,
  roll,
  setSquares,
  skipBuy,
} from './engine';
import type { BotLevel, LBState } from './engine';
import { game } from './definition';

const fresh = (bots = [false, true, true]) => newGame(['You', 'Rosa', 'Bram'].slice(0, bots.length), bots, createRng(1).next);

describe('Land Baron', () => {
  it('has a 24-square board with seven pairs of streets and two transports', () => {
    expect(BOARD).toHaveLength(24);
    for (let set = 0; set < 7; set++) expect(setSquares(set)).toHaveLength(2);
    expect(BOARD.filter((b) => b.kind === 'transport')).toHaveLength(2);
    expect(game.id).toBe('land-baron');
  });

  it('moves by the dice and offers an unowned street', () => {
    let s = fresh();
    s = roll(s, 1, 2); // square 3: Willow Row
    expect(s.players[0].pos).toBe(3);
    expect(s.phase).toBe('buy');
    s = buy(s);
    expect(s.owner[3]).toBe(0);
    expect(s.players[0].cash).toBe(START_CASH - 60);
    expect(s.phase).toBe('build');
    s = endTurn(s);
    expect(s.turn).toBe(1);
    expect(s.phase).toBe('roll');
  });

  it('pays the start bonus when passing Start', () => {
    let s = fresh();
    s.players[0].pos = 22;
    s = roll(s, 1, 1); // 22 -> 0
    expect(s.players[0].pos).toBe(0);
    expect(s.players[0].cash).toBe(START_CASH + PASS_START);
  });

  it('charges rent, doubled for a full set and more with houses', () => {
    const s = fresh();
    s.owner[1] = 1;
    expect(rentFor(s, 1)).toBe(6);
    s.owner[3] = 1;
    expect(rentFor(s, 1)).toBe(12);
    s.houses[1] = 1;
    expect(rentFor(s, 1)).toBe(24);
    s.houses[1] = 3;
    expect(rentFor(s, 1)).toBe(132);
    s.owner[5] = 2;
    expect(rentFor(s, 5)).toBe(25);
    s.owner[15] = 2;
    expect(rentFor(s, 5)).toBe(60);

    let t = fresh();
    t.owner[9] = 1;
    t = roll(t, 4, 5);
    expect(t.players[0].cash).toBe(START_CASH - 12);
    expect(t.players[1].cash).toBe(START_CASH + 12);
  });

  it('builds evenly and only on full sets', () => {
    let s = fresh();
    s.owner[1] = 0;
    expect(buildable(s, 0)).toEqual([]);
    s.owner[3] = 0;
    s.phase = 'build';
    expect(buildable(s, 0)).toEqual([1, 3]);
    s = build(s, 1);
    expect(s.houses[1]).toBe(1);
    expect(s.players[0].cash).toBe(START_CASH - houseCost(1));
    expect(buildable(s, 0)).toEqual([3]);
    s = build(s, 1); // not allowed: uneven
    expect(s.houses[1]).toBe(1);
    s.houses = s.houses.map((h, i) => (i === 1 || i === 3 ? MAX_HOUSES : h));
    expect(buildable(s, 0)).toEqual([]);
  });

  it('sells houses and streets to pay, then goes bankrupt', () => {
    let s = fresh();
    s.owner[22] = 1;
    s.owner[23] = 1;
    s.houses[22] = 3;
    s.owner[1] = 2;
    s.houses = s.houses.slice();
    s.players[2].cash = 100;
    s.turn = 2;
    s.players[2].pos = 20;
    s = roll(s, 1, 1); // Summit Avenue with 3 houses: rent 35 * 22 = 770
    expect(s.players[2].out).toBe(true);
    expect(s.owner[1]).toBeNull();
    expect(s.players[1].cash).toBeGreaterThan(START_CASH);
    expect(s.turn).toBe(0);
  });

  it('ends the game when the person goes bankrupt', () => {
    let s = fresh();
    s.owner[22] = 1;
    s.owner[23] = 1;
    s.houses[22] = 3;
    s.players[0].cash = 50;
    s.players[0].pos = 20;
    s = roll(s, 1, 1);
    expect(s.players[0].out).toBe(true);
    expect(s.phase).toBe('over');
    expect(s.winner).not.toBe(0);
  });

  it('makes a player miss a turn after the traffic jam', () => {
    let s = fresh();
    s.players[0].pos = 12;
    s = roll(s, 3, 3); // 18: Traffic Jam
    expect(s.players[0].skip).toBe(true);
    s = endTurn(s); // Rosa
    s = roll(s, 1, 1);
    s = endTurn(skipBuy(s)); // Bram
    s = roll(s, 2, 2);
    s = endTurn(skipBuy(s)); // You miss: straight back to Rosa
    expect(s.turn).toBe(1);
    expect(s.players[0].skip).toBe(false);
  });

  it('bots buy within their means and build on full sets', () => {
    const s = fresh();
    s.turn = 1;
    s.players[1].pos = 3;
    s.owner[1] = 1;
    expect(botWantsToBuy(s, 'normal', () => 0.5)).toBe(true);
    s.players[1].cash = 100;
    expect(botWantsToBuy(s, 'normal', () => 0.5)).toBe(true); // completes the set
    s.players[1].pos = 23;
    expect(botWantsToBuy(s, 'hard', () => 0.5)).toBe(false); // cannot afford
    const t = fresh();
    t.turn = 1;
    t.owner[22] = 1;
    t.owner[23] = 1;
    t.phase = 'build';
    expect(botBuildChoice(t, 'hard')).not.toBeNull();
    t.players[1].cash = 200;
    expect(botBuildChoice(t, 'hard')).toBeNull();
  });

  for (const level of ['easy', 'normal', 'hard'] as BotLevel[]) {
    it(`all-computer games (${level}) end with a winner and never go negative`, () => {
      for (let seed = 1; seed <= 20; seed++) {
        const rng = createRng(seed * 13).next;
        let s: LBState = newGame(['A', 'B', 'C', 'D'], [true, true, true, true], rng);
        let steps = 0;
        while (s.phase !== 'over' && steps < 5000) {
          steps++;
          if (s.phase === 'roll') s = roll(s, 1 + Math.floor(rng() * 6), 1 + Math.floor(rng() * 6));
          else if (s.phase === 'buy') s = botWantsToBuy(s, level, rng) ? buy(s) : skipBuy(s);
          else if (s.phase === 'build') {
            let b = botBuildChoice(s, level);
            while (b !== null) {
              s = build(s, b);
              b = botBuildChoice(s, level);
            }
            s = endTurn(s);
          }
          for (const p of s.players) expect(p.cash).toBeGreaterThanOrEqual(0);
          s.houses.forEach((h, i) => {
            if (h > 0) {
              expect(s.owner[i]).not.toBeNull();
              expect(setSquares(BOARD[i].set!).every((j) => s.owner[j] === s.owner[i])).toBe(true);
            }
          });
        }
        expect(s.phase).toBe('over');
        expect(s.winner).not.toBeNull();
        expect(s.round).toBeLessThanOrEqual(MAX_ROUNDS + 1);
        const worths = s.players.map((_, i) => netWorth(s, i));
        expect(worths[s.winner!]).toBe(Math.max(...worths));
      }
    });
  }
});
