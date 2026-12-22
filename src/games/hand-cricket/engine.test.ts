import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { BALLS, Reader, WICKETS, cpuBat, cpuBowl, current, newMatch, playBall, tossWinner } from './engine';
import { game } from './definition';

describe('hand cricket', () => {
  it('scores the batter’s number and gives a wicket on a match', () => {
    let m = newMatch(0);
    let r = playBall(m, 4, 2);
    expect(r.runs).toBe(4);
    m = r.match;
    r = playBall(m, 3, 3);
    expect(r.out).toBe(true);
    expect(current(r.match)).toMatchObject({ runs: 4, wickets: 1, balls: 2 });
  });

  it('ends the innings after three wickets and sets a target', () => {
    let m = newMatch(1);
    m = playBall(m, 6, 1).match;
    for (let k = 0; k < WICKETS; k++) m = playBall(m, 2, 2).match;
    expect(m.innings).toHaveLength(2);
    expect(m.target).toBe(7);
    expect(current(m).batter).toBe(0);
  });

  it('ends the innings after three overs', () => {
    let m = newMatch(0);
    for (let k = 0; k < BALLS; k++) m = playBall(m, 1, 2).match;
    expect(m.target).toBe(BALLS + 1);
  });

  it('the chasing side wins as soon as it passes the target', () => {
    let m = newMatch(1);
    m = playBall(m, 5, 1).match;
    for (let k = 0; k < WICKETS; k++) m = playBall(m, 2, 2).match;
    m = playBall(m, 4, 1).match;
    expect(m.over).toBe(false);
    m = playBall(m, 2, 1).match;
    expect(m.over).toBe(true);
    expect(m.winner).toBe(0);
  });

  it('a level score is a tie', () => {
    let m = newMatch(1);
    m = playBall(m, 5, 1).match;
    for (let k = 0; k < WICKETS; k++) m = playBall(m, 2, 2).match;
    m = playBall(m, 5, 1).match;
    for (let k = 0; k < WICKETS; k++) m = playBall(m, 3, 3).match;
    expect(m.over).toBe(true);
    expect(m.winner).toBe(2);
  });

  it('decides the toss by odd or even', () => {
    expect(tossWinner(true, 2, 3)).toBe(true);
    expect(tossWinner(false, 2, 3)).toBe(false);
  });

  it('a reading bowler catches a player who always shows the same number', () => {
    const random = createRng('read').next;
    const reader = new Reader();
    for (let k = 0; k < 10; k++) reader.see(6);
    let hits = 0;
    for (let k = 0; k < 200; k++) if (cpuBowl(reader, 'hard', random) === 6) hits++;
    expect(hits).toBeGreaterThan(120);
    let avoid = 0;
    for (let k = 0; k < 200; k++) if (cpuBat(reader, 'hard', random, null) !== 6) avoid++;
    expect(avoid).toBeGreaterThan(150);
  });

  it('has a full definition', () => {
    expect(game.achievements).toHaveLength(5);
  });
});
