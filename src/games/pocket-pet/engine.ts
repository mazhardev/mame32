/**
 * Pocket Pet: look after a little creature in the style of the classic
 * keychain virtual pets. Its needs drop over time; feed it, play with it,
 * wash it and put it to bed, and good care makes it grow up.
 * Time is counted in seconds of play. Time away counts at a reduced rate and
 * can never drop the needs below a floor: the pet only misses you.
 */
export type Level = 'easy' | 'normal' | 'hard';
export type Need = 'food' | 'fun' | 'energy' | 'clean' | 'health';
export const NEEDS: Need[] = ['food', 'fun', 'energy', 'clean', 'health'];
export const STAGES = ['Egg', 'Baby', 'Child', 'Teen', 'Adult'] as const;
/** Seconds of good care needed to reach each stage after hatching. */
export const GROW_AT = [0, 0, 120, 360, 720];
export const HATCH_TAPS = 5;
export const MAX_POOPS = 3;
export const PET_NAMES = ['Puff', 'Mochi', 'Bean', 'Pip', 'Nugget', 'Biscuit', 'Dumpling', 'Sprout', 'Pebble', 'Tofu'];
export const BODY_COLORS = ['#7dd3fc', '#f9a8d4', '#a7f3d0', '#fde68a', '#c4b5fd', '#fdba74'];

export interface Pet {
  v: 1;
  name: string;
  color: number;
  stage: number;
  hatchTaps: number;
  age: number;
  growth: number;
  food: number;
  fun: number;
  energy: number;
  clean: number;
  health: number;
  poops: number;
  poopTimer: number;
  allowance: number;
  asleep: boolean;
  coins: number;
  meals: number;
  savedAt: number;
}

/** Decay multiplier per difficulty. */
export const PACE: Record<Level, number> = { easy: 0.6, normal: 1, hard: 1.5 };
/** Points lost per minute while awake. */
const DECAY: Record<Exclude<Need, 'health'>, number> = { food: 3, fun: 2.5, energy: 2, clean: 1.5 };

export function newPet(rand: () => number): Pet {
  return {
    v: 1,
    name: PET_NAMES[Math.floor(rand() * PET_NAMES.length)],
    color: Math.floor(rand() * BODY_COLORS.length),
    stage: 0,
    hatchTaps: 0,
    age: 0,
    growth: 0,
    food: 80,
    fun: 80,
    energy: 90,
    clean: 100,
    health: 100,
    poops: 0,
    poopTimer: 0,
    allowance: 0,
    asleep: false,
    coins: 20,
    meals: 0,
    savedAt: 0,
  };
}

const clamp = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
export const mood = (p: Pet) => (p.food + p.fun + p.energy + p.clean + p.health) / 5;
export const isSick = (p: Pet) => p.health < 40;

/**
 * Advances the pet by `dt` seconds. `floor` stops needs from falling below a
 * value (used for time away). Returns true when the pet reached a new stage.
 */
export function tick(p: Pet, dt: number, level: Level, rand: () => number, floor = 0): boolean {
  if (p.stage === 0 || dt <= 0) return false;
  const m = (PACE[level] * dt) / 60;
  // Needs fall by `amount` but never below the floor (unless already there).
  const drop = (old: number, amount: number) => clamp(old - amount, Math.min(floor, old));
  if (p.asleep) {
    p.energy = clamp(p.energy + 8 * (dt / 60));
    p.food = drop(p.food, DECAY.food * 0.5 * m);
    p.fun = drop(p.fun, DECAY.fun * 0.3 * m);
    p.clean = drop(p.clean, DECAY.clean * 0.5 * m);
    if (p.energy >= 100) p.asleep = false;
  } else {
    p.food = drop(p.food, DECAY.food * m);
    p.fun = drop(p.fun, DECAY.fun * m);
    p.energy = drop(p.energy, DECAY.energy * m);
    p.clean = drop(p.clean, (DECAY.clean + 1.5 * p.poops) * m);
    p.poopTimer += dt;
    if (p.poopTimer >= 150 && p.poops < MAX_POOPS) {
      p.poopTimer = 0;
      if (rand() < 0.7) p.poops++;
    }
  }
  const neglected = p.food < 20 || p.fun < 20 || p.clean < 20 || p.poops >= 2 || (!p.asleep && p.energy < 10);
  const healthFloor = Math.max(5, floor);
  if (neglected) p.health = clamp(p.health - 3 * m, Math.min(healthFloor, p.health));
  else if (Math.min(p.food, p.fun, p.energy, p.clean) >= 50) p.health = clamp(p.health + 2 * (dt / 60));
  p.age += dt;
  if (mood(p) >= 50 && p.health >= 40) {
    p.growth += dt;
    p.allowance += dt;
    if (p.allowance >= 30) {
      p.allowance -= 30;
      p.coins += 1;
    }
  }
  let grew = false;
  while (p.stage < 4 && p.growth >= GROW_AT[p.stage + 1]) {
    p.stage++;
    grew = true;
  }
  return grew;
}

/** Taps on the egg; returns true when it hatches. */
export function tapEgg(p: Pet): boolean {
  if (p.stage !== 0) return false;
  p.hatchTaps++;
  if (p.hatchTaps >= HATCH_TAPS) {
    p.stage = 1;
    return true;
  }
  return false;
}

export interface Food {
  id: string;
  label: string;
  icon: string;
  cost: number;
  food: number;
  fun: number;
  health: number;
}
export const FOODS: Food[] = [
  { id: 'apple', label: 'Apple', icon: '🍎', cost: 2, food: 20, fun: 0, health: 3 },
  { id: 'noodles', label: 'Noodles', icon: '🍜', cost: 4, food: 40, fun: 2, health: 0 },
  { id: 'cake', label: 'Cake', icon: '🍰', cost: 5, food: 25, fun: 15, health: -4 },
];
export const MEDICINE_COST = 8;

export type ActionResult = 'ok' | 'asleep' | 'coins' | 'full' | 'tired' | 'healthy' | 'egg';

export function feed(p: Pet, food: Food): ActionResult {
  if (p.stage === 0) return 'egg';
  if (p.asleep) return 'asleep';
  if (p.food >= 95) return 'full';
  if (p.coins < food.cost) return 'coins';
  p.coins -= food.cost;
  p.food = clamp(p.food + food.food);
  p.fun = clamp(p.fun + food.fun);
  p.health = clamp(p.health + food.health);
  p.meals++;
  return 'ok';
}

export function playBall(p: Pet): ActionResult {
  if (p.stage === 0) return 'egg';
  if (p.asleep) return 'asleep';
  if (p.energy < 10) return 'tired';
  p.fun = clamp(p.fun + 12);
  p.energy = clamp(p.energy - 6);
  p.food = clamp(p.food - 2);
  return 'ok';
}

export function wash(p: Pet): ActionResult {
  if (p.stage === 0) return 'egg';
  if (p.asleep) return 'asleep';
  p.clean = 100;
  p.poops = 0;
  p.fun = clamp(p.fun - 3);
  return 'ok';
}

export function medicine(p: Pet): ActionResult {
  if (p.stage === 0) return 'egg';
  if (p.health >= 80) return 'healthy';
  if (p.coins < MEDICINE_COST) return 'coins';
  p.coins -= MEDICINE_COST;
  p.health = clamp(p.health + 40);
  return 'ok';
}

export function toggleSleep(p: Pet): ActionResult {
  if (p.stage === 0) return 'egg';
  p.asleep = !p.asleep;
  return 'ok';
}

/** Coins and fun from a round of the bubble mini-game. */
export function bubbleReward(p: Pet, popped: number) {
  p.coins += popped;
  p.fun = clamp(p.fun + Math.min(30, popped * 2));
  p.energy = clamp(p.energy - 8);
}

/** What the pet would say right now, most urgent first. */
export function thought(p: Pet): string {
  if (p.stage === 0) return 'Tap the egg to help it hatch!';
  if (p.asleep) return 'Zzz…';
  if (isSick(p)) return 'I feel poorly…';
  if (p.poops >= 2) return 'Eww, please clean up!';
  if (p.food < 30) return 'I’m so hungry!';
  if (p.energy < 20) return 'I’m sleepy…';
  if (p.clean < 30) return 'I need a bath!';
  if (p.fun < 30) return 'Play with me!';
  if (mood(p) > 85) return 'I love you!';
  return 'Hi there!';
}

/** Applies time away at a quarter of the normal rate, capped, never below a floor of 15. */
export function applyAway(p: Pet, seconds: number, level: Level, rand: () => number, cap = 4 * 3600): number {
  const away = Math.max(0, Math.min(cap, seconds));
  const steps = Math.ceil(away / 60);
  for (let i = 0; i < steps; i++) tick(p, Math.min(60, away - i * 60) * 0.25, level, rand, 15);
  return away;
}

const num = (v: unknown, lo: number, hi: number) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;

export function validPet(v: unknown): v is Pet {
  if (!v || typeof v !== 'object') return false;
  const p = v as Record<string, unknown>;
  return (
    p.v === 1 &&
    typeof p.name === 'string' &&
    PET_NAMES.includes(p.name) &&
    Number.isInteger(p.color) &&
    num(p.color, 0, BODY_COLORS.length - 1) &&
    Number.isInteger(p.stage) &&
    num(p.stage, 0, 4) &&
    num(p.hatchTaps, 0, 1000) &&
    num(p.age, 0, 1e9) &&
    num(p.growth, 0, 1e9) &&
    NEEDS.every((n) => num(p[n], 0, 100)) &&
    Number.isInteger(p.poops) &&
    num(p.poops, 0, MAX_POOPS) &&
    num(p.poopTimer, 0, 1e6) &&
    num(p.allowance, 0, 1e6) &&
    typeof p.asleep === 'boolean' &&
    num(p.coins, 0, 1e9) &&
    num(p.meals, 0, 1e9) &&
    num(p.savedAt, 0, 1e15)
  );
}
