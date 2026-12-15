import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'patang-fight',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Roof',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Kites', value: String(Math.max(0, s.hearts)) },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'King of the sky! 🪁',
  winMessage: 'You cut every rival kite over the city.',
  details: (s) => [
    { label: 'Kites cut', value: String(s.totalCuts) },
    { label: 'Perfect saws', value: String(s.perfects) },
  ],
  progress: (s) => ({ cuts: s.totalCuts }),
  touch: { pad: 'none', buttons: [{ action: 'action', label: 'Saw' }] },
  startHint: 'Drag in the sky (or use the arrows) to fly your kite. When your string crosses a rival string, a pecha starts: tap Space or the Saw button while the marker is in the green to cut their kite.',
});
