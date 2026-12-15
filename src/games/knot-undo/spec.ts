import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'knot-undo',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Knot',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Crossings', value: String(s.crossings) },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'Every knot undone! 🪢',
  details: (s) => [{ label: 'Knots under 30 seconds', value: String(s.fastest) }],
  progress: (s) => ({ fast: s.fastest }),
  startHint: 'Drag the pins around until no two ropes cross each other.',
});
