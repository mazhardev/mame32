import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'sand-slide',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Level',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Lines', value: `${s.lines}/${s.goal}` },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'Sand master! ⏳',
  details: (s) => [
    { label: 'Lines cleared', value: String(s.totalLines) },
    { label: 'Blocks dropped', value: String(s.pieceCount) },
  ],
  progress: (s) => ({ lines: s.totalLines, levels: s.cleared }),
  touch: {
    pad: 'none',
    buttons: [
      { action: 'up', label: '⟳ Turn' },
      { action: 'action2', label: '⇄ Swap' },
      { action: 'action', label: '⤓ Drop' },
    ],
  },
  startHint: 'Drag to move the block and let go to drop it. Blocks turn into sand. Join one colour from the left wall to the right wall to clear it.',
});
