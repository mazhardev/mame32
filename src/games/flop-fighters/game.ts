import type { DifficultySetting } from '@/types';
import type { World } from 'planck';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { BaseState, Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { ARENA_W, STEP, balance, grounded, jump, kick, makeRagdoll, makeWorld, punch, removeRagdoll, walk } from './physics';
import type { Hit, Ragdoll } from './physics';

/**
 * Flop Fighters: a floppy ragdoll brawl against the computer. Punch and
 * kick to knock the health out of the other fighter. First to win two
 * rounds takes the match.
 */

export const W = 480;
export const H = 320;
export const SCALE = W / ARENA_W;
export const MAX_HP = 100;
export const ROUND_TIME = 60;
export const WINS_NEEDED = 2;
export const PUNCH_CD = 0.42;
export const KICK_CD = 0.75;
/** Approach speed below which a touch does no harm. */
export const SOFT = 2.5;

export interface Bot {
  /** Seconds between decisions, and how hard it hits. */
  think: number;
  power: number;
  aggression: number;
  /** Damage taken by the bot is multiplied by this. */
  armour: number;
}

export const BOTS: Record<DifficultySetting, Bot> = {
  easy: { think: 0.55, power: 0.75, aggression: 0.45, armour: 1.25 },
  normal: { think: 0.38, power: 0.95, aggression: 0.65, armour: 1 },
  hard: { think: 0.26, power: 1, aggression: 0.8, armour: 0.9 },
};

export interface Fighter {
  doll: Ragdoll;
  hp: number;
  punchT: number;
  kickT: number;
  stun: number;
  wins: number;
  /** Seconds since the last swing, for the drawing. */
  swing: number;
}

export interface State extends BaseState {
  difficulty: DifficultySetting;
  bot: Bot;
  random: () => number;
  world: World;
  hits: Hit[];
  f: [Fighter, Fighter];
  round: number;
  roundClock: number;
  phase: 'fight' | 'ko' | 'between';
  phaseT: number;
  banner: string;
  /** The bot's current plan and the time until it thinks again. */
  plan: { move: number; attack: 'punch' | 'kick' | null; jump: boolean };
  thinkT: number;
  acc: number;
  sparks: Spark[];
  floats: { text: string; x: number; y: number; t: number }[];
  dealt: number;
  biggestHit: number;
  headHits: number;
  roundsWon: number;
  perfectRound: boolean;
  won: boolean;
}

function newRound(s: State) {
  if (s.world) for (const f of s.f) removeRagdoll(s.world, f.doll);
  const { world, hits } = makeWorld();
  s.world = world;
  s.hits = hits;
  const wins = s.f ? [s.f[0].wins, s.f[1].wins] : [0, 0];
  const make = (i: number): Fighter => ({
    doll: makeRagdoll(world, i, i === 0 ? 3.5 : ARENA_W - 3.5, i === 0 ? 1 : -1),
    hp: MAX_HP,
    punchT: 0,
    kickT: 0,
    stun: 0,
    wins: wins[i],
    swing: 9,
  });
  s.f = [make(0), make(1)];
  s.roundClock = ROUND_TIME;
  s.phase = 'between';
  s.phaseT = 1.2;
  s.banner = `Round ${s.round}`;
  s.thinkT = 0.8;
  s.plan = { move: 0, attack: null, jump: false };
}

export function create(difficulty: DifficultySetting, random: () => number): State {
  const s = {
    ...baseState(),
    difficulty,
    bot: BOTS[difficulty],
    random,
    round: 1,
    sparks: [],
    floats: [],
    acc: 0,
    dealt: 0,
    biggestHit: 0,
    headHits: 0,
    roundsWon: 0,
    perfectRound: false,
    won: false,
  } as unknown as State;
  newRound(s);
  return s;
}

export const torsoPos = (f: Fighter) => f.doll.bodies.torso.getPosition();
export const headPos = (f: Fighter) => f.doll.bodies.head.getPosition();
export const gap = (s: State) => Math.abs(torsoPos(s.f[1]).x - torsoPos(s.f[0]).x);

export function doPunch(s: State, i: number, power = 1): boolean {
  const me = s.f[i];
  if (me.punchT > 0 || me.stun > 0) return false;
  const foe = s.f[1 - i];
  const h = headPos(foe);
  punch(me.doll, h.x, h.y, power);
  me.punchT = PUNCH_CD;
  me.swing = 0;
  s.events.push('whoosh');
  return true;
}

export function doKick(s: State, i: number, power = 1): boolean {
  const me = s.f[i];
  if (me.kickT > 0 || me.stun > 0) return false;
  const t = torsoPos(s.f[1 - i]);
  kick(me.doll, t.x, t.y, power);
  me.kickT = KICK_CD;
  me.swing = 0;
  s.events.push('whoosh');
  return true;
}

function think(s: State) {
  const b = s.bot;
  const d = torsoPos(s.f[0]).x - torsoPos(s.f[1]).x;
  const dist = Math.abs(d);
  const toward = Math.sign(d);
  const r = s.random();
  let move = 0;
  if (dist > 1.4) move = r < b.aggression + 0.2 ? toward : 0;
  else if (dist < 0.8) move = r < 0.3 ? -toward : 0;
  let attack: 'punch' | 'kick' | null = null;
  if (dist < 1.9 && s.random() < b.aggression) attack = dist > 1.3 || s.random() < 0.3 ? 'kick' : 'punch';
  s.plan = { move, attack, jump: s.random() < 0.05 };
}

function applyHits(s: State) {
  const seen = new Set<string>();
  for (const h of s.hits) {
    const key = `${h.attacker}${h.by}${h.part}`;
    if (seen.has(key) || h.speed < SOFT) continue;
    seen.add(key);
    const att = s.f[h.attacker];
    const vic = s.f[h.victim];
    // Only a swing in progress counts, not bumping into each other.
    if (att.swing > 0.5) continue;
    let dmg = (h.speed - SOFT) * 1.5 * (h.part === 'head' ? 1.6 : 1);
    if (h.victim === 1) dmg *= s.bot.armour;
    else dmg *= s.bot.power;
    dmg = Math.round(clamp(dmg, 1, 18));
    vic.hp = Math.max(0, vic.hp - dmg);
    if (dmg >= 10) vic.stun = Math.max(vic.stun, 0.3 + dmg / 40);
    s.floats.push({ text: `-${dmg}`, x: h.x, y: h.y + 0.4, t: 0.9 });
    burst(s.sparks, h.x * SCALE, H - h.y * SCALE, h.part === 'head' ? '#facc15' : '#fb7185', 8, 140);
    s.events.push(dmg >= 10 ? 'explosion' : 'hit');
    if (h.attacker === 0) {
      s.dealt += dmg;
      s.score += dmg * 10;
      s.biggestHit = Math.max(s.biggestHit, dmg);
      if (h.part === 'head') s.headHits++;
    }
  }
  s.hits.length = 0;
}

function endRound(s: State, winner: number | null) {
  s.phase = 'ko';
  s.phaseT = 2;
  if (winner === null) {
    s.banner = 'Draw!';
    return;
  }
  s.f[winner].wins++;
  if (winner === 0) {
    s.roundsWon++;
    s.score += 500 + Math.round(s.f[0].hp) * 5;
    if (s.f[0].hp >= MAX_HP) s.perfectRound = true;
  }
  s.banner = s.f[1 - winner].hp <= 0 ? 'K.O.!' : 'Time!';
  s.events.push(winner === 0 ? 'levelComplete' : 'failure');
}

export function update(s: State, dt: number, input: Input) {
  if (s.over) return;
  updateSparks(s.sparks, dt, 400);
  for (const fl of s.floats) {
    fl.t -= dt;
    fl.y += 0.8 * dt;
  }
  s.floats = s.floats.filter((fl) => fl.t > 0);

  // Fixed physics steps, whatever the frame rate.
  s.acc = Math.min(0.1, s.acc + dt);
  const fighting = s.phase === 'fight';
  if (fighting) {
    const me = s.f[0];
    const dir = (input.held.has('right') ? 1 : 0) - (input.held.has('left') ? 1 : 0);
    if (input.pressed.has('action')) doPunch(s, 0);
    if (input.pressed.has('action2')) doKick(s, 0);
    if ((input.pressed.has('up') || input.pressed.has('action3')) && grounded(me.doll) && me.stun <= 0) {
      jump(me.doll);
      s.events.push('jump');
    }
    s.thinkT -= dt;
    if (s.thinkT <= 0) {
      s.thinkT = s.bot.think * (0.7 + s.random() * 0.6);
      think(s);
      if (s.plan.attack === 'punch') doPunch(s, 1, s.bot.power);
      else if (s.plan.attack === 'kick') doKick(s, 1, s.bot.power);
      if (s.plan.jump && grounded(s.f[1].doll)) jump(s.f[1].doll);
    }
    while (s.acc >= STEP) {
      s.acc -= STEP;
      for (const [i, f] of s.f.entries()) {
        const foeX = torsoPos(s.f[1 - i]).x;
        f.doll.facing = foeX >= torsoPos(f).x ? 1 : -1;
        balance(f.doll, f.stun);
        const move = i === 0 ? dir : s.plan.move;
        if (move && f.stun <= 0) walk(f.doll, move);
      }
      s.world.step(STEP);
      applyHits(s);
    }
  } else {
    while (s.acc >= STEP) {
      s.acc -= STEP;
      // Between rounds, fighters stand; after a knockout the loser flops.
      for (const f of s.f) balance(f.doll, s.phase === 'ko' && f.hp <= 0 ? 1 : 0);
      s.world.step(STEP);
      s.hits.length = 0;
    }
  }
  for (const f of s.f) {
    f.punchT = Math.max(0, f.punchT - dt);
    f.kickT = Math.max(0, f.kickT - dt);
    f.stun = Math.max(0, f.stun - dt);
    f.swing += dt;
  }

  if (s.phase === 'fight') {
    s.roundClock -= dt;
    const [a, b] = s.f;
    if (a.hp <= 0 || b.hp <= 0) endRound(s, a.hp <= 0 ? 1 : 0);
    else if (s.roundClock <= 0) endRound(s, a.hp === b.hp ? null : a.hp > b.hp ? 0 : 1);
    return;
  }
  s.phaseT -= dt;
  if (s.phaseT > 0) return;
  if (s.phase === 'between') {
    s.phase = 'fight';
    s.banner = '';
    return;
  }
  // After a round.
  if (s.f[0].wins >= WINS_NEEDED || s.f[1].wins >= WINS_NEEDED) {
    s.won = s.f[0].wins >= WINS_NEEDED;
    s.over = true;
    s.events.push(s.won ? 'success' : 'gameOver');
    return;
  }
  s.round++;
  newRound(s);
}
