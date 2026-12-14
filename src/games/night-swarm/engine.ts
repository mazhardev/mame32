import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { BaseState, Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';

/**
 * Night Swarm: walk, and your weapons fire on their own. Collect the gems
 * the creatures drop, level up, pick an upgrade and survive until dawn.
 */

export const W = 480;
export const H = 480;
export const DAWN = 240;
export const PR = 11;
export const MAX_ENEMIES = 170;

export type EnemyKind = 'bat' | 'slime' | 'brute' | 'wisp' | 'boss';

export const ENEMIES: Record<EnemyKind, { hp: number; speed: number; r: number; dmg: number; gem: number; color: string }> = {
  bat: { hp: 6, speed: 78, r: 9, dmg: 6, gem: 1, color: '#a78bfa' },
  slime: { hp: 14, speed: 50, r: 12, dmg: 8, gem: 2, color: '#4ade80' },
  wisp: { hp: 10, speed: 105, r: 8, dmg: 6, gem: 2, color: '#67e8f9' },
  brute: { hp: 55, speed: 38, r: 18, dmg: 14, gem: 6, color: '#f97316' },
  boss: { hp: 700, speed: 44, r: 34, dmg: 25, gem: 40, color: '#e11d48' },
};

export interface Config {
  spawn: number;
  hp: number;
  playerHp: number;
}

export const CONFIG: Record<DifficultySetting, Config> = {
  easy: { spawn: 0.7, hp: 0.8, playerHp: 140 },
  normal: { spawn: 1, hp: 1, playerHp: 100 },
  hard: { spawn: 1.35, hp: 1.3, playerHp: 90 },
};

export type UpgradeId = 'bolt' | 'blades' | 'nova' | 'speed' | 'magnet' | 'heart' | 'might' | 'haste';

export const UPGRADES: Record<UpgradeId, { name: string; icon: string; desc: (lvl: number) => string; max: number }> = {
  bolt: { name: 'Star Bolt', icon: '✴️', desc: (l) => (l === 0 ? 'Fires at the nearest creature.' : `One more bolt per volley (${l + 1}).`), max: 6 },
  blades: { name: 'Moon Blades', icon: '🌙', desc: (l) => (l === 0 ? 'Two blades circle around you.' : `${l + 2} blades, a little faster.`), max: 5 },
  nova: { name: 'Sun Nova', icon: '☀️', desc: (l) => (l === 0 ? 'A burst of light hits everything close.' : 'Bigger, stronger, more often.'), max: 5 },
  speed: { name: 'Swift Boots', icon: '👟', desc: () => 'Walk 12% faster.', max: 4 },
  magnet: { name: 'Gem Magnet', icon: '🧲', desc: () => 'Pull gems from further away.', max: 4 },
  heart: { name: 'Big Heart', icon: '❤️', desc: () => '+25 max health and heal 40.', max: 5 },
  might: { name: 'Might', icon: '💪', desc: () => 'All weapons deal 20% more damage.', max: 5 },
  haste: { name: 'Haste', icon: '⏩', desc: () => 'All weapons fire 12% more often.', max: 4 },
};

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  hitT: number;
}

export interface Bolt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  pierce: number;
}

export interface Gem {
  x: number;
  y: number;
  value: number;
}

export interface State extends BaseState {
  difficulty: DifficultySetting;
  cfg: Config;
  random: () => number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  facing: number;
  hurtT: number;
  enemies: Enemy[];
  bolts: Bolt[];
  gems: Gem[];
  sparks: Spark[];
  nextId: number;
  levels: Record<UpgradeId, number>;
  xp: number;
  level: number;
  /** Three choices while picking an upgrade, else empty. */
  choices: UpgradeId[];
  boltT: number;
  novaT: number;
  /** Shown briefly after a nova goes off. */
  novaFx: number;
  bladeAngle: number;
  spawnT: number;
  kills: number;
  bossSpawned: boolean;
  bossKilled: boolean;
  won: boolean;
  /** Seconds survived (time stops while picking an upgrade). */
  clock: number;
}

export function create(difficulty: DifficultySetting, random: () => number): State {
  const cfg = CONFIG[difficulty];
  const levels = { bolt: 1, blades: 0, nova: 0, speed: 0, magnet: 0, heart: 0, might: 0, haste: 0 };
  return {
    ...baseState(),
    difficulty,
    cfg,
    random,
    x: 0,
    y: 0,
    hp: cfg.playerHp,
    maxHp: cfg.playerHp,
    facing: 0,
    hurtT: 0,
    enemies: [],
    bolts: [],
    gems: [],
    sparks: [],
    nextId: 1,
    levels,
    xp: 0,
    level: 1,
    choices: [],
    boltT: 0.5,
    novaT: 3,
    novaFx: 0,
    bladeAngle: 0,
    spawnT: 0.5,
    kills: 0,
    bossSpawned: false,
    bossKilled: false,
    won: false,
    clock: 0,
  };
}

export const xpNeeded = (level: number) => 3 + level * 2 + Math.floor(level * level * 0.2);
export const speedOf = (s: State) => 120 * (1 + 0.12 * s.levels.speed);
export const magnetOf = (s: State) => 60 + 30 * s.levels.magnet;
export const might = (s: State) => 1 + 0.2 * s.levels.might;
export const haste = (s: State) => 1 / (1 + 0.12 * s.levels.haste);
export const bladeCount = (s: State) => (s.levels.blades ? s.levels.blades + 1 : 0);
export const bladeRadius = 52;
export const novaRadius = (s: State) => 70 + 14 * s.levels.nova;

/** Which creatures come out at a given time. */
export function spawnTable(t: number): [EnemyKind, number][] {
  if (t < 30) return [['bat', 1]];
  if (t < 70) return [['bat', 2], ['slime', 1]];
  if (t < 120) return [['bat', 2], ['slime', 2], ['wisp', 1], ['brute', 0.3]];
  return [['bat', 2], ['slime', 2], ['wisp', 2], ['brute', 1]];
}

/** Creatures per second at a given time. */
export const spawnRate = (cfg: Config, t: number) => cfg.spawn * (1.1 + t / 30 + (t / 90) ** 2);

function pick(table: [EnemyKind, number][], random: () => number): EnemyKind {
  const total = table.reduce((a, [, w]) => a + w, 0);
  let r = random() * total;
  for (const [k, w] of table) {
    r -= w;
    if (r <= 0) return k;
  }
  return table[0][0];
}

export function spawn(s: State, kind: EnemyKind) {
  const a = s.random() * Math.PI * 2;
  const d = Math.hypot(W, H) / 2 + 30;
  const t = ENEMIES[kind];
  // Creatures toughen up as the night goes on.
  const hp = t.hp * s.cfg.hp * (kind === 'boss' ? 1 : 1 + s.clock / 150);
  s.enemies.push({ id: s.nextId++, kind, x: s.x + Math.cos(a) * d, y: s.y + Math.sin(a) * d, hp, maxHp: hp, hitT: 0 });
}

function hurtEnemy(s: State, e: Enemy, dmg: number) {
  e.hp -= dmg;
  e.hitT = 0.1;
  if (e.hp > 0) return;
  const t = ENEMIES[e.kind];
  s.kills++;
  s.score += t.gem * 10;
  s.gems.push({ x: e.x, y: e.y, value: t.gem });
  burst(s.sparks, e.x, e.y, t.color, e.kind === 'boss' ? 40 : 6, e.kind === 'boss' ? 260 : 110);
  if (e.kind === 'boss') {
    s.bossKilled = true;
    s.score += 2000;
    s.events.push('explosion');
  } else s.events.push('pop');
}

function nearest(s: State, skip: Set<number>): Enemy | null {
  let best: Enemy | null = null;
  let bd = Infinity;
  for (const e of s.enemies) {
    if (e.hp <= 0 || skip.has(e.id)) continue;
    const d = (e.x - s.x) ** 2 + (e.y - s.y) ** 2;
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  return best && bd < 420 * 420 ? best : null;
}

/** Offers three different upgrades that are not maxed out. */
export function rollChoices(s: State): UpgradeId[] {
  const open = (Object.keys(UPGRADES) as UpgradeId[]).filter((k) => s.levels[k] < UPGRADES[k].max);
  const out: UpgradeId[] = [];
  while (out.length < 3 && open.length) out.push(open.splice(Math.floor(s.random() * open.length), 1)[0]);
  return out;
}

export function choose(s: State, i: number) {
  const id = s.choices[i];
  if (!id) return;
  s.levels[id]++;
  if (id === 'heart') {
    s.maxHp += 25;
    s.hp = Math.min(s.maxHp, s.hp + 40);
  }
  s.choices = [];
  s.events.push('powerup');
}

export const choiceBox = (i: number) => ({ x: 30, y: 120 + i * 96, w: W - 60, h: 84 });

function gainXp(s: State, v: number) {
  s.xp += v;
  if (s.xp >= xpNeeded(s.level)) {
    s.xp -= xpNeeded(s.level);
    s.level++;
    s.choices = rollChoices(s);
    if (s.choices.length === 0) s.hp = Math.min(s.maxHp, s.hp + 30);
    s.events.push('levelComplete');
  }
}

export function moveDir(_s: State, input: Input): [number, number] {
  let dx = (input.held.has('right') ? 1 : 0) - (input.held.has('left') ? 1 : 0);
  let dy = (input.held.has('down') ? 1 : 0) - (input.held.has('up') ? 1 : 0);
  if (!dx && !dy && input.pointer.down) {
    // Steer toward the finger or mouse, measured from the hero on screen.
    const px = input.pointer.x - W / 2;
    const py = input.pointer.y - H / 2;
    const d = Math.hypot(px, py);
    if (d > 12) {
      dx = px / d;
      dy = py / d;
    }
  }
  const len = Math.hypot(dx, dy);
  return len ? [dx / len, dy / len] : [0, 0];
}

export function update(s: State, dt: number, input: Input) {
  if (s.over) return;
  updateSparks(s.sparks, dt, 300);

  if (s.choices.length) {
    const keys = ['action', 'action2', 'action3'] as const;
    keys.forEach((k, i) => input.pressed.has(k) && choose(s, i));
    if (s.choices.length && input.pointer.pressed)
      for (let i = 0; i < s.choices.length; i++) {
        const b = choiceBox(i);
        const p = input.pointer;
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) choose(s, i);
      }
    return;
  }

  s.clock += dt;
  const [dx, dy] = moveDir(s, input);
  if (dx || dy) s.facing = Math.atan2(dy, dx);
  s.x += dx * speedOf(s) * dt;
  s.y += dy * speedOf(s) * dt;
  s.hurtT = Math.max(0, s.hurtT - dt);
  s.novaFx = Math.max(0, s.novaFx - dt);

  // Spawning.
  if (s.clock < DAWN) {
    s.spawnT -= dt;
    while (s.spawnT <= 0) {
      s.spawnT += 1 / spawnRate(s.cfg, s.clock);
      if (s.enemies.length < MAX_ENEMIES) spawn(s, pick(spawnTable(s.clock), s.random));
    }
    if (!s.bossSpawned && s.clock >= DAWN - 40) {
      s.bossSpawned = true;
      spawn(s, 'boss');
      s.events.push('achievement');
    }
  }

  // Weapons.
  const dmg = might(s);
  s.boltT -= dt;
  if (s.levels.bolt && s.boltT <= 0) {
    s.boltT = 0.9 * haste(s);
    const used = new Set<number>();
    for (let i = 0; i < s.levels.bolt; i++) {
      const e = nearest(s, used);
      if (!e) break;
      used.add(e.id);
      const a = Math.atan2(e.y - s.y, e.x - s.x);
      s.bolts.push({ x: s.x, y: s.y, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, life: 1.2, pierce: 1 });
    }
    if (used.size) s.events.push('shoot');
  }
  for (const b of s.bolts) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    for (const e of s.enemies) {
      if (b.life <= 0 || e.hp <= 0) continue;
      const r = ENEMIES[e.kind].r + 4;
      if ((e.x - b.x) ** 2 + (e.y - b.y) ** 2 < r * r) {
        hurtEnemy(s, e, 10 * dmg);
        b.pierce--;
        if (b.pierce < 0) b.life = 0;
      }
    }
  }
  s.bolts = s.bolts.filter((b) => b.life > 0);

  const blades = bladeCount(s);
  if (blades) {
    s.bladeAngle += dt * (2.6 + 0.25 * s.levels.blades);
    for (let i = 0; i < blades; i++) {
      const a = s.bladeAngle + (i * Math.PI * 2) / blades;
      const bx = s.x + Math.cos(a) * bladeRadius;
      const by = s.y + Math.sin(a) * bladeRadius;
      for (const e of s.enemies) {
        if (e.hp <= 0 || e.hitT > 0) continue;
        const r = ENEMIES[e.kind].r + 10;
        if ((e.x - bx) ** 2 + (e.y - by) ** 2 < r * r) hurtEnemy(s, e, 8 * dmg);
      }
    }
  }

  if (s.levels.nova) {
    s.novaT -= dt;
    if (s.novaT <= 0) {
      s.novaT = (4 - 0.35 * s.levels.nova) * haste(s);
      s.novaFx = 0.35;
      const r = novaRadius(s);
      for (const e of s.enemies) if (e.hp > 0 && (e.x - s.x) ** 2 + (e.y - s.y) ** 2 < (r + ENEMIES[e.kind].r) ** 2) hurtEnemy(s, e, (16 + 6 * s.levels.nova) * dmg);
      s.events.push('whoosh');
    }
  }
  s.enemies = s.enemies.filter((e) => e.hp > 0);

  // Creatures walk at you and bite.
  for (const e of s.enemies) {
    const t = ENEMIES[e.kind];
    e.hitT = Math.max(0, e.hitT - dt);
    const ax = s.x - e.x;
    const ay = s.y - e.y;
    const d = Math.hypot(ax, ay) || 1;
    // Knocked back a touch while hit.
    const sp = e.hitT > 0 ? -t.speed * 0.4 : t.speed;
    e.x += (ax / d) * sp * dt;
    e.y += (ay / d) * sp * dt;
    if (d < t.r + PR && s.hurtT <= 0) {
      s.hp -= t.dmg;
      s.hurtT = 0.5;
      s.events.push('hit');
    }
    // Creatures left far behind come back around.
    if (d > 700 && e.kind !== 'boss') {
      const a = s.random() * Math.PI * 2;
      e.x = s.x + Math.cos(a) * 380;
      e.y = s.y + Math.sin(a) * 380;
    }
  }

  // Gems drift to you inside the magnet range.
  const mag = magnetOf(s);
  for (const g of s.gems) {
    const ax = s.x - g.x;
    const ay = s.y - g.y;
    const d = Math.hypot(ax, ay);
    if (d < mag) {
      const pull = clamp(420 - d * 2, 160, 420) * dt;
      g.x += (ax / (d || 1)) * Math.min(pull, d);
      g.y += (ay / (d || 1)) * Math.min(pull, d);
    }
    if (d < PR + 6) {
      g.value = -g.value;
      s.events.push('coin');
    }
  }
  for (const g of s.gems) if (g.value < 0) gainXp(s, -g.value);
  s.gems = s.gems.filter((g) => g.value > 0 && Math.abs(g.x - s.x) < 900 && Math.abs(g.y - s.y) < 900);

  if (s.hp <= 0) {
    s.hp = 0;
    s.over = true;
    s.events.push('gameOver');
    return;
  }
  if (s.clock >= DAWN && (s.bossKilled || !s.enemies.some((e) => e.kind === 'boss'))) {
    s.won = true;
    s.over = true;
    s.score += Math.round(s.hp) * 5;
    s.events.push('levelComplete');
  } else if (s.clock >= DAWN + 30) {
    // The boss flees at sunrise even if it is still standing.
    s.won = true;
    s.over = true;
    s.events.push('levelComplete');
  }
}
