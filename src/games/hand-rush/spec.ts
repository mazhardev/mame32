import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'hand-rush',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Table',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Hands', value: String(s.handsLeft ?? 0) },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'You beat every table! 🃏',
  details: (s) => [
    { label: 'Best hand', value: s.best ? `${s.bestKind}, ${s.best.toLocaleString()}` : 'None' },
    { label: 'Hand types played', value: String(s.kinds.size) },
  ],
  progress: (s) => ({ big: s.best, kinds: s.kinds.size, levels: s.cleared }),
  startHint: 'Pick cards, then play a poker hand. Chips times mult is your score. Beat each table\'s target before your hands run out.',
});
