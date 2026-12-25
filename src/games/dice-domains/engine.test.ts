import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { MAX_DICE, SETUP, WIN_P, attack, canAttack, chooseAttack, endTurn, generateMap, largestGroup, newGame, winnerOf } from './engine';
import type { DDState, Level, MapData } from './engine';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;

function connected(map: MapData): boolean {
  const seen = new Set([0]);
  const q = [0];
  for (let k = 0; k < q.length; k++)
    for (const j of map.territories[q[k]].adj)
      if (!seen.has(j)) {
        seen.add(j);
        q.push(j);
      }
  return seen.size === map.territories.length;
}

describe('dice domains', () => {
  it.each(['easy', 'normal', 'hard'] as Level[])('draws a connected %s map with the right number of territories', (level) => {
    for (let i = 0; i < 5; i++) {
      const map = generateMap(level, rng(`${level}${i}`));
      expect(map.territories.length).toBe(SETUP[level].territories);
      expect(connected(map)).toBe(true);
      for (const t of map.territories) {
        expect(t.cells.length).toBeGreaterThanOrEqual(1);
        expect(map.cell[t.center]).toBe(t.id);
        // Adjacency is symmetric.
        for (const j of t.adj) expect(map.territories[j].adj).toContain(t.id);
      }
    }
  });

  it('deals every player the same number of dice', () => {
    const map = generateMap('normal', rng('deal'));
    const s = newGame(map, 5, rng('deal2'));
    const totals = [0, 1, 2, 3, 4].map((p) => s.dice.reduce((sum, d, i) => sum + (s.owner[i] === p ? d : 0), 0));
    expect(new Set(totals).size).toBe(1);
    expect(s.dice.every((d) => d >= 1 && d <= MAX_DICE)).toBe(true);
  });

  it('knows the odds of a battle', () => {
    expect(WIN_P[1][1]).toBeCloseTo(15 / 36, 6);
    expect(WIN_P[8][1]).toBeGreaterThan(0.999);
    expect(WIN_P[8][8]).toBeLessThan(0.5);
    expect(WIN_P[3][2]).toBeGreaterThan(0.75);
  });

  it('resolves attacks: winners move in, losers fall back to one die', () => {
    const map = generateMap('easy', rng('battle'));
    const a = map.territories[0];
    const b = a.adj[0];
    const owner = map.territories.map(() => 1);
    owner[a.id] = 0;
    const base: DDState = { owner, dice: map.territories.map(() => 1), stock: [0, 0, 0, 0], players: 4, turn: 0 };
    base.dice[a.id] = 8;
    base.dice[b] = 1;
    expect(canAttack(map, base, a.id, b)).toBe(true);
    expect(canAttack(map, { ...base, dice: base.dice.map((d, i) => (i === a.id ? 1 : d)) }, a.id, b)).toBe(false);
    const win = attack(map, base, a.id, b, () => 0.99);
    expect(win.battle.won).toBe(true);
    expect(win.state.owner[b]).toBe(0);
    expect(win.state.dice[b]).toBe(7);
    expect(win.state.dice[a.id]).toBe(1);
    const loss = attack(map, { ...base, dice: base.dice.map((d, i) => (i === b ? 8 : d)) }, a.id, b, (() => {
      let k = 0;
      return () => (k++ < 8 ? 0 : 0.99);
    })());
    expect(loss.battle.won).toBe(false);
    expect(loss.state.owner[b]).toBe(1);
    expect(loss.state.dice[a.id]).toBe(1);
  });

  it('hands out dice for the largest connected group', () => {
    const map = generateMap('easy', rng('reinforce'));
    const s = newGame(map, 4, rng('r2'));
    const group = largestGroup(map, s, 0);
    const before = s.dice.reduce((sum, d, i) => sum + (s.owner[i] === 0 ? d : 0), 0);
    const { state, added } = endTurn(map, s, rng('r3'));
    const after = state.dice.reduce((sum, d, i) => sum + (state.owner[i] === 0 ? d : 0), 0);
    expect(added + state.stock[0]).toBe(group);
    expect(after - before).toBe(added);
    expect(state.turn).toBe(1);
  });

  it('computer players attack legally and a game reaches a winner', () => {
    for (const level of ['easy', 'normal', 'hard'] as Level[]) {
      const r = rng(`game-${level}`);
      const map = generateMap(level, r);
      let s = newGame(map, SETUP[level].players, r);
      let steps = 0;
      while (winnerOf(s) === null && steps < 20000) {
        const move = chooseAttack(map, s, level, r);
        if (move) {
          expect(canAttack(map, s, move[0], move[1])).toBe(true);
          s = attack(map, s, move[0], move[1], r).state;
        } else s = endTurn(map, s, r).state;
        steps++;
      }
      expect(winnerOf(s)).not.toBeNull();
    }
  });

  it('defines five achievements', () => {
    expect(game.achievements?.length).toBe(5);
  });
});
