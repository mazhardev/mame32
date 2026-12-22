import type { DifficultySetting } from '@/types';

export const TARGET = 5000;

/**
 * Points for a set of dice that are all set aside together, or 0 if any die
 * in it does not score. Six dice also count straights, three pairs, two
 * triplets and four of a kind with a pair.
 */
export function scoreSet(dice: number[]): number {
  if (!dice.length) return 0;
  const c = [0, 0, 0, 0, 0, 0, 0];
  for (const d of dice) c[d]++;
  let special = 0;
  if (dice.length === 6) {
    const kinds = c.slice(1).filter(Boolean);
    if (kinds.length === 6) special = 1500;
    else if (kinds.length === 3 && kinds.every((k) => k === 2)) special = 1500;
    else if (kinds.length === 2 && kinds.every((k) => k === 3)) special = 2500;
    else if (kinds.length === 2 && kinds.includes(4) && kinds.includes(2)) special = 1500;
  }
  let pts = 0;
  for (let f = 1; f <= 6; f++) {
    let k = c[f];
    if (k >= 3) {
      pts += k === 3 ? (f === 1 ? 1000 : f * 100) : k === 4 ? 1000 : k === 5 ? 2000 : 3000;
      k = 0;
    }
    if (f === 1) pts += k * 100;
    else if (f === 5) pts += k * 50;
    else if (k > 0) return special;
  }
  return Math.max(pts, special);
}

/** Every index subset of the rolled dice that scores in full. */
export function scoringSelections(dice: number[], free: boolean[]): { pick: boolean[]; points: number; used: number }[] {
  const idx = dice.map((_, i) => i).filter((i) => free[i]);
  const out: { pick: boolean[]; points: number; used: number }[] = [];
  const seen = new Set<string>();
  for (let mask = 1; mask < 1 << idx.length; mask++) {
    const pick = dice.map(() => false);
    idx.forEach((i, k) => {
      if (mask & (1 << k)) pick[i] = true;
    });
    const chosen = dice.filter((_, i) => pick[i]);
    const key = chosen.slice().sort().join('');
    if (seen.has(key)) continue;
    seen.add(key);
    const points = scoreSet(chosen);
    if (points > 0) out.push({ pick, points, used: chosen.length });
  }
  return out;
}

export const isFarkle = (dice: number[], free: boolean[]) => scoringSelections(dice, free).length === 0;

export function rollFree(dice: number[], free: boolean[], random: () => number): number[] {
  return dice.map((d, i) => (free[i] ? 1 + Math.floor(random() * 6) : d));
}

/** Chance that a roll of n dice scores something. */
export const SURVIVE = [0, 1 / 3, 5 / 9, 0.722, 0.843, 0.923, 0.977];
/** Rough average points a scoring roll of n dice adds. */
const GAIN = [0, 100, 110, 160, 230, 330, 480];

export interface Decision {
  pick: boolean[];
  bank: boolean;
}

/**
 * The computer's choice after a scoring roll: which dice to set aside and
 * whether to bank. Easy grabs the most points and banks at a whim; Normal
 * banks at sensible totals; Hard compares the bank with the expected value
 * of rolling on and plays to catch up when behind at the end.
 */
export function decide(
  dice: number[],
  free: boolean[],
  turnTotal: number,
  me: number,
  them: number,
  difficulty: DifficultySetting,
  random: () => number,
): Decision {
  const options = scoringSelections(dice, free);
  const freeCount = free.filter(Boolean).length;
  let best: Decision = { pick: options[0].pick, bank: true };
  let bestV = -Infinity;
  for (const o of options) {
    const total = turnTotal + o.points;
    const left = freeCount - o.used === 0 ? 6 : freeCount - o.used;
    const bankV = me + total >= TARGET ? 1e6 : total;
    let contV: number;
    let threshold: number;
    if (difficulty === 'easy') {
      threshold = 300 + Math.floor(random() * 4) * 100;
      contV = total < threshold ? total + 1 : 0;
    } else if (difficulty === 'normal') {
      threshold = [0, 250, 300, 400, 550, 1000, 2000][left];
      contV = total < threshold ? total + 1 : 0;
    } else {
      contV = SURVIVE[left] * (total + GAIN[left]);
      // Far behind near the end: keep going for a chance to catch up.
      if (them >= TARGET * 0.8 && me + total < them) contV += 200;
    }
    const v = Math.max(bankV, contV) + (difficulty === 'easy' ? o.points : 0);
    if (v > bestV) {
      bestV = v;
      best = { pick: o.pick, bank: bankV >= contV };
    }
  }
  return best;
}
