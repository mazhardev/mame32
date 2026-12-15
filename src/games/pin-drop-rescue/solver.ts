import { needFor, parse, pullPin, settle } from './engine';
import type { DifficultySetting } from '@/types';
import { LEVELS } from './levels';

/** Plays pins in order, waiting a set time after each; 'win', 'lose' or 'open'. */
export function tryOrder(index: number, order: number[], d: DifficultySetting, wait: number) {
  const b = parse(LEVELS[index].map);
  const need = needFor(b, d);
  let v: 'win' | 'lose' | 'open' = 'open';
  for (const pin of order) {
    pullPin(b, pin);
    v = settle(b, need, wait);
    if (v !== 'open') break;
  }
  return v;
}

/**
 * Finds a pin order that rescues the gold whether the player waits a short or a long time
 * between pulls. Also counts orders that end badly.
 */
export function solveLevel(index: number, d: DifficultySetting = 'normal') {
  const pins = parse(LEVELS[index].map).pins;
  let tried = 0;
  let losers = 0;
  let winner: number[] | null = null;
  const walk = (order: number[]) => {
    for (let id = 0; id < pins && !winner; id++) {
      if (order.includes(id)) continue;
      const next = [...order, id];
      tried++;
      const slow = tryOrder(index, next, d, 640);
      if (slow === 'lose') {
        losers++;
        continue;
      }
      if (slow === 'win') {
        if (tryOrder(index, next, d, 300) === 'win') winner = next;
        continue;
      }
      walk(next);
    }
  };
  walk([]);
  return { winner: winner as number[] | null, tried, losers };
}
