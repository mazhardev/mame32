import { COST, MAX_LEVEL, SLOTS, buy, moveUnit, sell } from './engine';
import type { Kind, State } from './engine';

const worth = (s: State, kind: Kind) => s.slots.reduce((a, u) => a + (u && u.kind === kind ? 2 ** (u.lvl - 1) : 0), 0);

function mergeOne(s: State) {
  for (let lvl = MAX_LEVEL - 1; lvl >= 1; lvl--) {
    for (const kind of ['sword', 'bow'] as Kind[]) {
      const ks = s.slots.map((u, k) => (u && u.kind === kind && u.lvl === lvl ? k : -1)).filter((k) => k >= 0);
      if (ks.length >= 2) {
        moveUnit(s, ks[1], ks[0]);
        return true;
      }
    }
  }
  return false;
}

/** A simple commander: buy while coins last, merge every pair, keep swords in front. */
export function prepare(s: State) {
  for (let guard = 0; guard < 400; guard++) {
    if (mergeOne(s)) continue;
    if (s.coins < COST) break;
    const want: Kind = worth(s, 'sword') <= worth(s, 'bow') * 1.4 ? 'sword' : 'bow';
    if (buy(s, want) || buy(s, want === 'sword' ? 'bow' : 'sword')) continue;
    // Full board with no level 1 to join: sell the weakest soldier so a recruit can take its place.
    let low = -1;
    s.slots.forEach((u, k) => {
      if (u && (low < 0 || u.lvl < s.slots[low]!.lvl)) low = k;
    });
    if (low < 0 || s.slots[low]!.lvl > 2) break;
    const kind = s.slots[low]!.kind;
    sell(s, low);
    buy(s, kind);
  }
  for (let k = 0; k < SLOTS / 2; k++) {
    if (s.slots[k]?.kind !== 'sword') {
      const back = s.slots.findIndex((u, j) => j >= SLOTS / 2 && u?.kind === 'sword');
      if (back >= 0) moveUnit(s, back, k);
    }
  }
}
