import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { FOODS, GROW_AT, HATCH_TAPS, MEDICINE_COST, applyAway, feed, isSick, medicine, mood, newPet, playBall, tapEgg, thought, tick, toggleSleep, validPet, wash } from './engine';
import type { Pet } from './engine';
import { game } from './definition';

const rand = () => 0.5;
const hatched = (): Pet => {
  const p = newPet(createRng('pet').next);
  for (let i = 0; i < HATCH_TAPS; i++) tapEgg(p);
  return p;
};

describe('pocket pet', () => {
  it('hatches after a few taps and does nothing as an egg', () => {
    const p = newPet(createRng('egg').next);
    expect(p.stage).toBe(0);
    tick(p, 600, 'normal', rand);
    expect(p.food).toBe(80);
    expect(feed(p, FOODS[0])).toBe('egg');
    for (let i = 1; i < HATCH_TAPS; i++) expect(tapEgg(p)).toBe(false);
    expect(tapEgg(p)).toBe(true);
    expect(p.stage).toBe(1);
  });

  it('needs drop over time, faster on hard', () => {
    const a = hatched();
    const b = hatched();
    tick(a, 60, 'easy', rand);
    tick(b, 60, 'hard', rand);
    expect(a.food).toBeLessThan(80);
    expect(b.food).toBeLessThan(a.food);
    expect(b.fun).toBeLessThan(a.fun);
  });

  it('sleep restores energy and the pet wakes up when rested', () => {
    const p = hatched();
    p.energy = 20;
    toggleSleep(p);
    expect(p.asleep).toBe(true);
    expect(feed(p, FOODS[0])).toBe('asleep');
    tick(p, 600, 'normal', rand);
    expect(p.energy).toBe(100);
    expect(p.asleep).toBe(false);
  });

  it('feeding costs coins and food is capped', () => {
    const p = hatched();
    p.food = 50;
    const coins = p.coins;
    expect(feed(p, FOODS[1])).toBe('ok');
    expect(p.food).toBe(90);
    expect(p.coins).toBe(coins - FOODS[1].cost);
    p.food = 99;
    expect(feed(p, FOODS[0])).toBe('full');
    p.food = 10;
    p.coins = 0;
    expect(feed(p, FOODS[0])).toBe('coins');
  });

  it('messes pile up, hurt health, and a wash clears them', () => {
    const p = hatched();
    tick(p, 1200, 'normal', () => 0.1);
    expect(p.poops).toBeGreaterThan(0);
    p.poops = 3;
    p.food = 15;
    const before = p.health;
    tick(p, 120, 'normal', rand);
    expect(p.health).toBeLessThan(before);
    expect(wash(p)).toBe('ok');
    expect(p.poops).toBe(0);
    expect(p.clean).toBe(100);
  });

  it('medicine cures an ill pet', () => {
    const p = hatched();
    p.health = 20;
    expect(isSick(p)).toBe(true);
    expect(thought(p)).toMatch(/poorly/);
    p.coins = MEDICINE_COST;
    expect(medicine(p)).toBe('ok');
    expect(p.health).toBe(60);
    expect(medicine(p)).toBe('coins');
  });

  it('good care grows the pet to an adult in twelve minutes', () => {
    const p = hatched();
    let grew = 0;
    for (let t = 0; t < 12 * 60 + 5; t++) {
      if (tick(p, 1, 'normal', rand)) grew++;
      // A caring owner keeps every need topped up.
      p.food = p.fun = p.energy = p.clean = 95;
      p.poops = 0;
    }
    expect(grew).toBe(3);
    expect(p.stage).toBe(4);
    expect(p.growth).toBeGreaterThanOrEqual(GROW_AT[4]);
    expect(p.coins).toBeGreaterThan(20);
  });

  it('a neglected pet stops growing; play ball needs energy', () => {
    const p = hatched();
    p.food = p.fun = p.clean = 10;
    tick(p, 120, 'normal', rand);
    expect(mood(p)).toBeLessThan(50);
    expect(p.growth).toBe(0);
    p.energy = 5;
    expect(playBall(p)).toBe('tired');
  });

  it('time away is capped and never drops needs below the floor', () => {
    const p = hatched();
    const away = applyAway(p, 30 * 24 * 3600, 'hard', rand, 8 * 3600);
    expect(away).toBe(8 * 3600);
    for (const n of ['food', 'fun', 'clean'] as const) expect(p[n]).toBeGreaterThanOrEqual(15);
    expect(p.health).toBeGreaterThanOrEqual(15);
  });

  it('rejects broken saves', () => {
    const p = hatched();
    expect(validPet({ ...p })).toBe(true);
    expect(validPet({ ...p, food: 140 })).toBe(false);
    expect(validPet({ ...p, name: '<img>' })).toBe(false);
    expect(validPet({ ...p, stage: 9 })).toBe(false);
    expect(validPet(null)).toBe(false);
    expect(game.achievements?.length).toBe(5);
  });
});
