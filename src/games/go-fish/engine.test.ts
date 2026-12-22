import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import type { Card, Suit } from '../_shared/cards/deck';
import { ask, chooseAsk, collectBooks, deal, isOver, totalBooks, winners } from './engine';
import type { GFState } from './engine';
import { game } from './definition';

const c = (rank: number, suit: Suit): Card => ({ id: `${suit}-${rank}`, rank, suit, faceUp: true });
const empty = (): GFState => ({ hands: [[], [], [], []], pond: [], books: [[], [], [], []], turn: 0, known: [0, 1, 2, 3].map(() => new Array(14).fill(false)) });

describe('go fish', () => {
  it('deals five cards each and keeps the rest as the pond', () => {
    const s = deal(4, createRng('d').next);
    expect(s.hands.map((h) => h.length + 0).reduce((a, b) => a + b, 0) + s.pond.length + totalBooks(s) * 4).toBe(52);
  });

  it('hands over every card of the rank and lets the asker go again', () => {
    const s = empty();
    s.hands[0] = [c(7, 'spades'), c(2, 'clubs')];
    s.hands[1] = [c(7, 'hearts'), c(7, 'clubs'), c(9, 'clubs')];
    s.pond = [c(3, 'clubs')];
    const r = ask(s, 0, 1, 7);
    expect(r.got).toBe(2);
    expect(r.again).toBe(true);
    expect(r.state.turn).toBe(0);
    expect(r.state.hands[0].filter((x) => x.rank === 7)).toHaveLength(3);
    expect(r.state.known[0][7]).toBe(true);
  });

  it('sends the asker fishing and passes the turn unless the catch matches', () => {
    const s = empty();
    s.hands[0] = [c(7, 'spades')];
    s.hands[1] = [c(9, 'clubs')];
    s.hands[2] = [c(4, 'clubs')];
    s.pond = [c(3, 'clubs'), c(7, 'hearts')];
    const miss = ask(s, 0, 1, 7);
    expect(miss.drew?.rank).toBe(3);
    expect(miss.again).toBe(false);
    expect(miss.state.turn).toBe(1);
    const t = { ...s, pond: [c(7, 'hearts')] };
    const lucky = ask(t, 0, 1, 7);
    expect(lucky.lucky).toBe(true);
    expect(lucky.again).toBe(true);
  });

  it('lays down books of four', () => {
    const s = empty();
    s.hands[0] = [c(5, 'spades'), c(5, 'hearts'), c(5, 'clubs'), c(5, 'diamonds'), c(2, 'clubs')];
    expect(collectBooks(s, 0)).toEqual([5]);
    expect(s.hands[0]).toHaveLength(1);
    expect(s.books[0]).toEqual([5]);
  });

  it('the computer asks for ranks it holds, and remembers who asked', () => {
    const s = empty();
    s.hands[1] = [c(8, 'spades'), c(3, 'clubs')];
    s.hands[0] = [c(8, 'hearts')];
    s.hands[2] = [c(1, 'clubs')];
    s.known[0][8] = true;
    const q = chooseAsk(s, 1, 'hard', createRng('m').next);
    expect(q).toEqual({ target: 0, rank: 8 });
    for (let k = 0; k < 20; k++) expect([8, 3]).toContain(chooseAsk(s, 1, 'easy', createRng(`e${k}`).next).rank);
  });

  it('computer games finish with all thirteen books', () => {
    const random = createRng('full').next;
    for (let g = 0; g < 10; g++) {
      let s = deal(4, random);
      let steps = 0;
      while (!isOver(s) && steps++ < 2000) {
        const q = chooseAsk(s, s.turn, (['easy', 'normal', 'hard'] as const)[g % 3], random);
        expect(s.hands[s.turn].some((x) => x.rank === q.rank)).toBe(true);
        s = ask(s, s.turn, q.target, q.rank).state;
      }
      expect(isOver(s)).toBe(true);
      expect(winners(s).length).toBeGreaterThan(0);
    }
  });

  it('has a full definition', () => {
    expect(game.achievements).toHaveLength(5);
  });
});
