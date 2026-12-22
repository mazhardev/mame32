import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, tilesLeft, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'pair-link',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Level',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Tiles', value: tilesLeft(s.board) },
    { label: 'Time', value: Math.ceil(s.timeLeft) },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'Every board cleared! 🔗',
  details: (s) => [
    { label: 'Pairs linked', value: String(s.pairs) },
    { label: 'Best combo', value: String(s.bestCombo) },
  ],
  progress: (s) => ({ pairs: s.pairs, combo: s.bestCombo }),
  touch: { pad: 'none', buttons: [{ action: 'action', label: 'Hint' }, { action: 'action2', label: 'Shuffle' }] },
  startHint: 'Tap two matching tiles that can be joined by a line with no more than two turns. The line can run round the outside of the board. Clear every tile before time runs out.',
});
