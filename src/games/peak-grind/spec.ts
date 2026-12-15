import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'peak-grind',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Stage',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Falls', value: String(s.falls) },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'You reached the summit! 🏔️',
  details: (s) => [
    { label: 'Falls', value: String(s.falls) },
    { label: 'Longest fall', value: `${Math.round(s.bigFall / 10)} m` },
  ],
  progress: (s) => ({ falls: s.falls }),
  startHint: 'Hold and move to swing your pick. When it hooks rock, pull to haul yourself up. Fling, grab and climb to the flag.',
});
