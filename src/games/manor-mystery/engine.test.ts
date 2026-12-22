import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import {
  CARD_COUNT,
  CARD_NAMES,
  Notes,
  Table,
  categoryOf,
  chooseAsk,
  chooseShow,
  deal,
  findRefuter,
  passersBefore,
  sameTriple,
  scoreFor,
} from './engine';
import type { BotLevel, Triple } from './engine';
import { game } from './definition';

describe('Manor Mystery', () => {
  it('has 21 named cards in three groups', () => {
    expect(CARD_NAMES).toHaveLength(CARD_COUNT);
    expect(new Set(CARD_NAMES).size).toBe(CARD_COUNT);
    expect([0, 5, 6, 14, 15, 20].map(categoryOf)).toEqual([0, 0, 1, 1, 2, 2]);
    expect(game.id).toBe('manor-mystery');
  });

  it('deals every card except the secret three exactly once', () => {
    for (const players of [3, 4]) {
      const d = deal(players, createRng(players).next);
      expect(d.solution.map(categoryOf)).toEqual([0, 1, 2]);
      const all = [...d.hands.flat(), ...d.solution].sort((a, b) => a - b);
      expect(all).toEqual(Array.from({ length: CARD_COUNT }, (_, c) => c));
      const sizes = d.hands.map((h) => h.length);
      expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
    }
  });

  it('asks players in turn order and stops at the first who can answer', () => {
    const hands = [[0, 6], [1, 7], [2, 15], [3, 16]];
    expect(findRefuter(hands, 0, [2, 7, 20])).toEqual({ player: 1, matches: [7] });
    expect(findRefuter(hands, 1, [0, 8, 20])).toEqual({ player: 0, matches: [0] });
    expect(findRefuter(hands, 0, [5, 8, 20])).toBeNull();
    expect(passersBefore(4, 1, 0)).toEqual([2, 3]);
    expect(passersBefore(4, 0, null)).toEqual([1, 2, 3]);
  });

  it('deduces from a player who could not answer and from hand sizes', () => {
    const n = new Notes(0, [6, 6, 6], [0, 6, 7, 8, 15, 16], 'normal');
    // Player 1 has none of Lady Ashford, Gallery, Hatbox.
    n.passed(1, [1, 9, 17]);
    expect(n.has[1][1]).toBe(0);
    expect(n.has[1][9]).toBe(0);
    // Once all six of player 1's cards are known, the rest of the row clears.
    for (const c of [2, 3, 10, 11, 18, 19]) n.sawCard(1, c);
    expect(n.has[1][4]).toBe(0);
    expect(n.has[1].filter((v) => v === 1)).toHaveLength(6);
  });

  it('uses "showed someone a card" clauses on Hard', () => {
    const hard = new Notes(0, [6, 6, 6], [0, 1, 2, 6, 7, 8], 'hard');
    // Player 2 showed player 1 one of [3, 9, 15]; later we learn they lack 3 and 9.
    hard.showedOther(2, [3, 9, 15]);
    hard.passed(2, [3, 9, 16]);
    expect(hard.has[2][15]).toBe(1);
    const normal = new Notes(0, [6, 6, 6], [0, 1, 2, 6, 7, 8], 'normal');
    normal.showedOther(2, [3, 9, 15]);
    normal.passed(2, [3, 9, 16]);
    expect(normal.has[2][15]).toBe(-1);
  });

  it('solves a category once every other card is accounted for', () => {
    const n = new Notes(0, [6, 6, 6], [0, 1, 2, 6, 7, 8], 'easy');
    n.sawCard(1, 3);
    n.sawCard(2, 4);
    expect(n.candidates(0)).toEqual([5]);
    expect(n.solved()).toBeNull();
    expect(n.remaining()).toBe(1 * 6 * 6);
  });

  it('asks about cards that can still be secret and shows repeat cards first', () => {
    const rng = createRng(3).next;
    const n = new Notes(1, [6, 6, 6], [0, 1, 6, 7, 15, 16], 'normal');
    for (let i = 0; i < 30; i++) {
      const ask = chooseAsk(n, [0, 1, 6, 7, 15, 16], rng);
      expect(ask.map(categoryOf)).toEqual([0, 1, 2]);
      expect([0, 1].includes(ask[0])).toBe(false);
    }
    expect(chooseShow([3, 9], new Set([9]), 'hard', rng)).toBe(9);
  });

  it('lets the person choose a card when they hold two that were asked about', () => {
    const t = new Table([null, 'normal', 'normal'], createRng(5).next);
    t.deal.hands[0] = [0, 6, 15, 1, 7, 16];
    t.turn = 2;
    // Seat 2 asks; seat 0 (the person) is next and holds two matches.
    expect(t.ask(2, [0, 6, 20])).toBe('choose');
    expect(t.pending?.matches).toEqual([0, 6]);
    const entry = t.show(6);
    expect(entry).toMatchObject({ asker: 2, refuter: 0, shown: 6, passers: [] });
    expect(t.notes[2]!.has[0][6]).toBe(1);
    expect(t.pending).toBeNull();
  });

  it('puts a wrong accuser out and ends the case for the person', () => {
    const t = new Table([null, 'easy', 'easy'], createRng(8).next);
    const wrong: Triple = [...t.deal.solution];
    wrong[0] = (wrong[0] + 1) % 6;
    expect(t.accuse(0, wrong)).toBe(false);
    expect(t.out[0]).toBe(true);
    expect(t.over).toBe(true);
    const t2 = new Table([null, 'easy', 'easy'], createRng(8).next);
    expect(t2.accuse(1, t2.deal.solution)).toBe(true);
    expect(t2.winner).toBe(1);
    expect(sameTriple(t2.deal.solution, [...t2.deal.solution])).toBe(true);
  });

  for (const level of ['easy', 'normal', 'hard'] as BotLevel[]) {
    it(`computer detectives (${level}) only ever note true facts and solve the case`, () => {
      for (let seed = 1; seed <= 25; seed++) {
        const t = new Table([level, level, level, level], createRng(seed * 31).next);
        let turns = 0;
        while (!t.over && turns < 400) {
          const act = t.botAction();
          if (act.type === 'accuse') {
            expect(t.accuse(t.turn, act.triple)).toBe(true);
            break;
          }
          t.ask(t.turn, act.triple);
          t.nextTurn();
          turns++;
          // Soundness: every fact in every notebook is true.
          t.notes.forEach((n) => {
            for (let c = 0; c < CARD_COUNT; c++) {
              for (let o = 0; o < n!.owners; o++) {
                const truth = o === n!.envelope ? t.deal.solution.includes(c) : t.deal.hands[o].includes(c);
                if (n!.has[o][c] === 1) expect(truth).toBe(true);
                if (n!.has[o][c] === 0) expect(truth).toBe(false);
              }
            }
          });
        }
        expect(t.winner).not.toBeNull();
        expect(turns).toBeLessThan(level === 'easy' ? 400 : 120);
      }
    });
  }

  it('solves faster with sharper notes', () => {
    const average = (level: BotLevel) => {
      let total = 0;
      for (let seed = 1; seed <= 30; seed++) {
        const t = new Table([level, level, level, level], createRng(seed * 7).next);
        let turns = 0;
        while (t.winner === null && turns < 400) {
          const act = t.botAction();
          if (act.type === 'accuse') t.accuse(t.turn, act.triple);
          else {
            t.ask(t.turn, act.triple);
            t.nextTurn();
            turns++;
          }
        }
        total += turns;
      }
      return total / 30;
    };
    const easy = average('easy');
    const hard = average('hard');
    expect(hard).toBeLessThan(easy);
  });

  it('scores fewer questions higher', () => {
    expect(scoreFor(4, 'normal')).toBeGreaterThan(scoreFor(10, 'normal'));
    expect(scoreFor(30, 'normal')).toBe(150);
    expect(scoreFor(5, 'hard')).toBeGreaterThan(scoreFor(5, 'easy'));
  });
});
