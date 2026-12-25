/**
 * Shut the Box, the old pub dice game. Tiles 1..N start open; each roll of the
 * dice lets you shut any set of open tiles adding up to the roll. When no set
 * fits, the round ends and the open tiles count against you.
 */
export type Level = 'easy' | 'normal' | 'hard';
export const TILES: Record<Level, number> = { easy: 9, normal: 9, hard: 12 };

export const total = (n: number) => (n * (n + 1)) / 2;
export const openSum = (open: boolean[]) => open.reduce((s, o, i) => s + (o ? i + 1 : 0), 0);

/** One die may be rolled once every tile from 7 up is shut. */
export const canRollOne = (open: boolean[]) => open.every((o, i) => !o || i + 1 < 7);

/** Every set of open tiles (as tile numbers) that adds up to `target`. */
export function combos(open: boolean[], target: number): number[][] {
  const out: number[][] = [];
  const nums = open.map((o, i) => (o ? i + 1 : 0)).filter(Boolean);
  const walk = (start: number, left: number, cur: number[]) => {
    if (left === 0) {
      out.push(cur.slice());
      return;
    }
    for (let k = start; k < nums.length && nums[k] <= left; k++) {
      cur.push(nums[k]);
      walk(k + 1, left - nums[k], cur);
      cur.pop();
    }
  };
  walk(0, target, []);
  return out;
}

export const canMove = (open: boolean[], roll: number) => combos(open, roll).length > 0;

export function shut(open: boolean[], tiles: number[]): boolean[] {
  const next = open.slice();
  for (const t of tiles) next[t - 1] = false;
  return next;
}

/** Ways to roll each sum with two dice and with one die. */
const TWO = (() => {
  const p = new Array(13).fill(0);
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) p[a + b] += 1 / 36;
  return p as number[];
})();
const ONE = [0, 1, 1, 1, 1, 1, 1].map((v) => v / 6);

const toMask = (open: boolean[]) => open.reduce((m, o, i) => (o ? m | (1 << i) : m), 0);
const fromMask = (mask: number, n: number) => Array.from({ length: n }, (_, i) => (mask & (1 << i)) !== 0);

/**
 * Expected open total at the end of the round with best play, from a position
 * before the roll. Memoised per tile count; 12 tiles is only 4096 positions.
 */
const memo = new Map<number, Map<number, number>>();
export function expected(open: boolean[]): number {
  const n = open.length;
  let table = memo.get(n);
  if (!table) memo.set(n, (table = new Map()));
  const t = table;
  const solve = (mask: number): number => {
    const hit = t.get(mask);
    if (hit !== undefined) return hit;
    const o = fromMask(mask, n);
    const left = openSum(o);
    let best = Infinity;
    if (left === 0) best = 0;
    else {
      const options = canRollOne(o) ? [TWO, ONE] : [TWO];
      for (const dist of options) {
        let e = 0;
        dist.forEach((p, roll) => {
          if (!p) return;
          const cs = combos(o, roll);
          if (!cs.length) e += p * left;
          else e += p * Math.min(...cs.map((c) => solve(mask & ~c.reduce((m, x) => m | (1 << (x - 1)), 0))));
        });
        best = Math.min(best, e);
      }
    }
    t.set(mask, best);
    return best;
  };
  return solve(toMask(open));
}

/** Whether rolling one die beats rolling two from here (best play). */
export function preferOneDie(open: boolean[]): boolean {
  if (!canRollOne(open) || openSum(open) === 0) return false;
  const left = openSum(open);
  const value = (dist: number[]) =>
    dist.reduce((e, p, roll) => {
      if (!p) return e;
      const cs = combos(open, roll);
      return e + p * (cs.length ? Math.min(...cs.map((c) => expected(shut(open, c)))) : left);
    }, 0);
  return value(ONE) < value(TWO);
}

/** The computer's pick of tiles for a roll, or null when nothing fits. */
export function chooseTiles(open: boolean[], roll: number, level: Level, rand: () => number): number[] | null {
  const cs = combos(open, roll);
  if (!cs.length) return null;
  if (level === 'easy') return cs[Math.floor(rand() * cs.length)];
  if (level === 'normal') {
    // A common rule of thumb: shut the fewest, highest tiles.
    return cs.slice().sort((a, b) => a.length - b.length || Math.max(...b) - Math.max(...a))[0];
  }
  let best = cs[0];
  let bestE = Infinity;
  for (const c of cs) {
    const e = expected(shut(open, c));
    if (e < bestE - 1e-9) {
      bestE = e;
      best = c;
    }
  }
  return best;
}

/** Score for the round: the tiles you shut, plus 50 for shutting them all. */
export const roundScore = (open: boolean[]) => total(open.length) - openSum(open) + (openSum(open) === 0 ? 50 : 0);

export function rollDice(count: 1 | 2, rand: () => number): number[] {
  return Array.from({ length: count }, () => 1 + Math.floor(rand() * 6));
}
