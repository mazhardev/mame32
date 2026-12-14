import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { emptyInput, inputWith } from '../_shared/arcade/kit';
import { fakeCtx } from '../_shared/arcade/fakeCtx';
import { CONFIG, DAWN, ENEMIES, UPGRADES, choiceBox, choose, create, moveDir, rollChoices, spawn, spawnRate, update, xpNeeded } from './engine';
import type { State } from './engine';
import { botPlay } from './bot';
import { render } from './draw';
import { spec } from './spec';

const rng = (seed: string) => createRng(seed).next;
const dt = 1 / 30;

function run(s: State, seconds: number, input = emptyInput()) {
  for (let t = 0; t < seconds && !s.over; t += dt) {
    s.time += dt;
    update(s, dt, input);
    s.events.length = 0;
  }
}

/** A quiet night: no creatures come out on their own. */
function quiet(seed = 'quiet'): State {
  const s = create('normal', rng(seed));
  s.spawnT = 1e9;
  return s;
}

describe('night swarm', () => {
  it('starts with one bolt and walks with keys or pointer', () => {
    const s = create('normal', rng('start'));
    expect(s.levels.bolt).toBe(1);
    expect(s.hp).toBe(CONFIG.normal.playerHp);
    expect(moveDir(s, inputWith(['right']))).toEqual([1, 0]);
    const p = emptyInput();
    p.pointer.down = true;
    p.pointer.x = 240;
    p.pointer.y = 400;
    const [dx, dy] = moveDir(s, p);
    expect(dx).toBeCloseTo(0);
    expect(dy).toBeCloseTo(1);
  });

  it('bolts find and beat a creature, which drops a gem', () => {
    const s = quiet();
    spawn(s, 'bat');
    const e = s.enemies[0];
    e.x = 120;
    e.y = 0;
    run(s, 2);
    expect(s.kills).toBe(1);
    expect(s.gems.length + s.xp).toBeGreaterThan(0);
  });

  it('gems level you up and pause for a choice of three different upgrades', () => {
    const s = quiet();
    s.gems.push({ x: 5, y: 0, value: xpNeeded(1) });
    run(s, 0.2);
    expect(s.level).toBe(2);
    expect(s.choices).toHaveLength(3);
    expect(new Set(s.choices).size).toBe(3);
    const clock = s.clock;
    run(s, 1);
    expect(s.clock).toBe(clock);
    const pick = s.choices[1];
    const before = s.levels[pick];
    const tap = emptyInput();
    tap.pointer.pressed = true;
    tap.pointer.x = choiceBox(1).x + 20;
    tap.pointer.y = choiceBox(1).y + 20;
    update(s, dt, tap);
    expect(s.levels[pick]).toBe(before + 1);
    expect(s.choices).toHaveLength(0);
  });

  it('never offers maxed-out upgrades', () => {
    const s = quiet();
    for (const k of Object.keys(UPGRADES) as (keyof typeof UPGRADES)[]) s.levels[k] = UPGRADES[k].max;
    s.levels.speed = 0;
    expect(rollChoices(s)).toEqual(['speed']);
  });

  it('big heart raises and heals health', () => {
    const s = quiet();
    s.hp = 20;
    s.choices = ['heart', 'speed', 'magnet'];
    choose(s, 0);
    expect(s.maxHp).toBe(CONFIG.normal.playerHp + 25);
    expect(s.hp).toBe(60);
  });

  it('blades and nova hurt nearby creatures', () => {
    const s = quiet();
    s.levels.bolt = 0;
    s.levels.blades = 1;
    s.levels.nova = 1;
    s.novaT = 0.1;
    spawn(s, 'slime');
    s.enemies[0].x = 52;
    s.enemies[0].y = 0;
    const hp = s.enemies[0].hp;
    run(s, 0.4);
    expect(s.enemies.length === 0 || s.enemies[0].hp < hp).toBe(true);
  });

  it('creatures bite and enough bites end the run', () => {
    const s = quiet();
    s.levels.bolt = 0;
    for (let i = 0; i < 6; i++) {
      spawn(s, 'brute');
      s.enemies[i].x = 10;
      s.enemies[i].y = 0;
    }
    run(s, 20);
    expect(s.over).toBe(true);
    expect(s.won).toBe(false);
    expect(s.hp).toBe(0);
  });

  it('the swarm grows over the night and the Night Lord appears near dawn', () => {
    expect(spawnRate(CONFIG.normal, 200)).toBeGreaterThan(spawnRate(CONFIG.normal, 10) * 4);
    expect(spawnRate(CONFIG.hard, 60)).toBeGreaterThan(spawnRate(CONFIG.easy, 60));
    const s = create('easy', rng('boss'));
    s.clock = DAWN - 41;
    run(s, 2);
    expect(s.enemies.some((e) => e.kind === 'boss')).toBe(true);
    expect(ENEMIES.boss.hp).toBeGreaterThan(ENEMIES.brute.hp * 5);
  });

  it('a careful player sees the dawn on easy and normal', () => {
    for (const d of ['easy', 'normal'] as const) {
      const s = create(d, rng(`dawn${d}`));
      botPlay(s, DAWN + 40);
      expect(s.won, d).toBe(true);
      expect(s.level).toBeGreaterThan(5);
    }
  }, 30000);

  it('renders the night and the upgrade screen cleanly', () => {
    const s = create('hard', rng('draw'));
    botPlay(s, 20);
    const ctx = fakeCtx();
    render(ctx, s);
    s.choices = rollChoices(s);
    render(ctx, s);
    expect(ctx.calls).toBeGreaterThan(50);
    expect(ctx.bad).toEqual([]);
    expect(spec.hud(s)).toHaveLength(4);
  });
});
