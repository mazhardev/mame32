import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, remaining, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'shelf-sort',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Level',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Goods', value: String(remaining(s.shelves)) },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'Every shelf sorted! 🛒',
  details: (s) => [
    { label: 'Sets of three', value: String(s.sets) },
    { label: 'Best combo', value: String(s.bestCombo) },
  ],
  progress: (s) => ({ sets: s.sets, combo: s.bestCombo, fast: s.fast }),
  startHint: 'Tap an item, then tap a shelf with a gap to move it. Three of the same on a shelf clear away. Sort everything before time runs out!',
});
