import type { DifficultySetting } from '@/types';

export const CATEGORIES = [
  { id: 'ones', name: 'Ones', hint: 'Add up the 1s' },
  { id: 'twos', name: 'Twos', hint: 'Add up the 2s' },
  { id: 'threes', name: 'Threes', hint: 'Add up the 3s' },
  { id: 'fours', name: 'Fours', hint: 'Add up the 4s' },
  { id: 'fives', name: 'Fives', hint: 'Add up the 5s' },
  { id: 'sixes', name: 'Sixes', hint: 'Add up the 6s' },
  { id: 'three', name: 'Three of a kind', hint: 'Sum of all dice' },
  { id: 'four', name: 'Four of a kind', hint: 'Sum of all dice' },
  { id: 'full', name: 'Full house', hint: '25 points' },
  { id: 'small', name: 'Small straight', hint: '30 points' },
  { id: 'large', name: 'Large straight', hint: '40 points' },
  { id: 'yacht', name: 'Yacht', hint: '50 points' },
  { id: 'chance', name: 'Chance', hint: 'Sum of all dice' },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]['id'];
export const UPPER_BONUS_AT = 63;
export const UPPER_BONUS = 35;
export const EXTRA_YACHT = 100;

/** Scores by category; null while the box is still empty. */
export type Card = Record<CategoryId, number | null> & { extra: number };

export function emptyCard(): Card {
  const c = { extra: 0 } as Card;
  for (const k of CATEGORIES) c[k.id] = null;
  return c;
}

const counts = (dice: number[]) => {
  const c = [0, 0, 0, 0, 0, 0, 0];
  for (const d of dice) c[d]++;
  return c;
};
const sum = (dice: number[]) => dice.reduce((a, b) => a + b, 0);

function hasRun(c: number[], len: number): boolean {
  let run = 0;
  for (let f = 1; f <= 6; f++) {
    run = c[f] ? run + 1 : 0;
    if (run >= len) return true;
  }
  return false;
}

/** What these five dice would score in a category. */
export function scoreFor(cat: CategoryId, dice: number[]): number {
  const c = counts(dice);
  const most = Math.max(...c);
  switch (cat) {
    case 'ones':
    case 'twos':
    case 'threes':
    case 'fours':
    case 'fives':
    case 'sixes': {
      const face = CATEGORIES.findIndex((k) => k.id === cat) + 1;
      return c[face] * face;
    }
    case 'three':
      return most >= 3 ? sum(dice) : 0;
    case 'four':
      return most >= 4 ? sum(dice) : 0;
    case 'full':
      return (c.includes(3) && c.includes(2)) || most === 5 ? 25 : 0;
    case 'small':
      return hasRun(c, 4) ? 30 : 0;
    case 'large':
      return hasRun(c, 5) ? 40 : 0;
    case 'yacht':
      return most === 5 ? 50 : 0;
    case 'chance':
      return sum(dice);
  }
}

const UPPER: CategoryId[] = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'];

export function upperTotal(card: Card): number {
  return UPPER.reduce((n, k) => n + (card[k] ?? 0), 0);
}

export function total(card: Card): number {
  const up = upperTotal(card);
  let n = up + (up >= UPPER_BONUS_AT ? UPPER_BONUS : 0) + card.extra;
  for (const k of CATEGORIES) if (!UPPER.includes(k.id)) n += card[k.id] ?? 0;
  return n;
}

export const openCategories = (card: Card) => CATEGORIES.filter((k) => card[k.id] === null).map((k) => k.id);
export const cardFull = (card: Card) => openCategories(card).length === 0;

/** Fills a category; a second Yacht after scoring 50 earns the extra bonus. */
export function fill(card: Card, cat: CategoryId, dice: number[]): Card {
  if (card[cat] !== null) return card;
  const next = { ...card };
  const isYacht = Math.max(...counts(dice)) === 5;
  if (isYacht && card.yacht === 50) next.extra += EXTRA_YACHT;
  next[cat] = scoreFor(cat, dice);
  return next;
}

export function roll(dice: number[], held: boolean[], random: () => number): number[] {
  return dice.map((d, i) => (held[i] ? d : 1 + Math.floor(random() * 6)));
}

/* ------------------------------------------------------------ computer */

/** Average score each box earns in decent play, so the computer can tell a good fill from a waste. */
const PAR: Record<CategoryId, number> = {
  ones: 2,
  twos: 5,
  threes: 8.5,
  fours: 12,
  fives: 15,
  sixes: 18,
  three: 18,
  four: 10,
  full: 18,
  small: 22,
  large: 18,
  yacht: 14,
  chance: 22,
};

/** How good it is to put these dice in this box now. */
export function fillValue(card: Card, cat: CategoryId, dice: number[]): number {
  let v = scoreFor(cat, dice) - PAR[cat];
  const face = UPPER.indexOf(cat) + 1;
  if (face) {
    // Upper boxes: three of a face keeps the bonus on track.
    const need = face * 3;
    const got = scoreFor(cat, dice);
    v += (got - need) * 0.6;
    const up = upperTotal(card);
    if (up < UPPER_BONUS_AT && up + got >= UPPER_BONUS_AT) v += UPPER_BONUS;
  }
  if (cat === 'yacht' && scoreFor('yacht', dice) === 0) v -= 6;
  if (cat === 'chance') v -= 4;
  return v;
}

export function bestFill(card: Card, dice: number[]): CategoryId {
  let best: CategoryId = openCategories(card)[0];
  let bestV = -Infinity;
  for (const cat of openCategories(card)) {
    const v = fillValue(card, cat, dice);
    if (v > bestV) {
      bestV = v;
      best = cat;
    }
  }
  return best;
}

const bestFillValue = (card: Card, dice: number[]) => Math.max(...openCategories(card).map((c) => fillValue(card, c, dice)));

/**
 * Which dice to keep before the next roll. Every one of the 32 keep sets is
 * tried with sampled rolls of the rest; more samples make a stronger player.
 */
export function chooseHolds(card: Card, dice: number[], rollsLeft: number, difficulty: DifficultySetting, random: () => number): boolean[] {
  const samples = difficulty === 'hard' ? 90 : difficulty === 'normal' ? 30 : 6;
  const look = rollsLeft >= 2 && difficulty === 'hard' ? 1.08 : 1;
  let best: boolean[] = dice.map(() => true);
  let bestV = bestFillValue(card, dice);
  const tried = new Set<string>();
  for (let mask = 0; mask < 32; mask++) {
    const held = dice.map((_, i) => !!(mask & (1 << i)));
    const key = dice
      .filter((_, i) => held[i])
      .sort()
      .join('');
    if (tried.has(key) || mask === 31) continue;
    tried.add(key);
    let v = 0;
    for (let k = 0; k < samples; k++) v += bestFillValue(card, roll(dice, held, random));
    v = (v / samples) * look;
    if (v > bestV) {
      bestV = v;
      best = held;
    }
  }
  if (difficulty === 'easy' && random() < 0.3) return dice.map((d) => d === Math.max(...dice));
  return best;
}

export function scoreForRun(myTotal: number, theirTotal: number | null): number {
  return myTotal + (theirTotal !== null && myTotal > theirTotal ? 100 : 0);
}
