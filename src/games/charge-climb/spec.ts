import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'charge-climb',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Tower',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Jumps', value: String(s.jumps) },
    { label: 'Falls', value: String(s.falls) },
  ],
  winTitle: 'Every crown is yours! 👑',
  details: (s) => [
    { label: 'Jumps', value: String(s.jumps) },
    { label: 'Falls', value: String(s.falls) },
  ],
  progress: (s) => ({ falls: s.falls }),
  touch: { pad: 'horizontal', buttons: [{ action: 'action', label: 'Charge' }] },
  startHint: 'Hold to charge a jump and let go to leap. Hold on the left or right of the cube to jump that way. No steering in the air!',
});
