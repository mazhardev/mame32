import { emptyInput } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { CHARMS, scoreHand, subsets } from './cards';
import type { State } from './engine';

const SUBSETS = subsets(8);

/** The best cards to play now, by score. */
export function bestPlay(s: State) {
  let best = { idx: [] as number[], total: -1, scoring: [] as number[] };
  for (const set of SUBSETS) {
    if (set.some((i) => i >= s.hand.length)) continue;
    const cards = set.map((i) => s.hand[i]);
    const r = scoreHand(cards, s.charms, { lastHand: s.handsLeft === 1, discardsLeft: s.discardsLeft });
    if (r.total > best.total) best = { idx: set, total: r.total, scoring: r.scoring.map((c) => s.hand.indexOf(c)) };
  }
  return best;
}

const charmValue = (id: string) => ['spark', 'twins', 'stack', 'five', 'big', 'trio', 'echo', 'saver'].indexOf(id) + 1 || 9;

/** A careful player: picks charms, discards weak cards while it can, then plays its best hand. */
export function botInput(s: State): Input {
  const input = emptyInput();
  if (s.bannerT > 0 || s.played || s.over) return input;
  if (s.phase === 'pick') {
    const order = s.offers.map((id, k) => [charmValue(id), k]).sort((a, b) => a[0] - b[0]);
    s.cursor = order[0][1];
    input.pressed.add('action');
    return input;
  }
  const best = bestPlay(s);
  const need = s.target - s.tableScore;
  const want = s.handsLeft > 0 ? need / s.handsLeft : need;
  let choice = best.idx;
  let action: 'action' | 'action2' = 'action';
  if (best.total < want && s.discardsLeft > 0) {
    // Throw away the cards that don't score, lowest first.
    const keep = new Set(best.scoring);
    // Hold on to four of one suit: a flush is close.
    for (let suit = 0; suit < 4; suit++) {
      const same = s.hand.map((c, i) => (c.suit === suit ? i : -1)).filter((i) => i >= 0);
      if (same.length >= 4) same.forEach((i) => keep.add(i));
    }
    choice = s.hand
      .map((_, i) => i)
      .filter((i) => !keep.has(i))
      .sort((a, b) => s.hand[a].rank - s.hand[b].rank)
      .slice(0, 5);
    if (choice.length) action = 'action2';
    else choice = best.idx;
  }
  s.selected = choice.slice();
  input.pressed.add(action);
  return input;
}

export const charmNames = (ids: string[]) => ids.map((id) => CHARMS.find((c) => c.id === id)?.name ?? id);
