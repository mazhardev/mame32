import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'crash-derby',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Arena',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Hearts', value: String(Math.max(0, s.hearts)) },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'Last car standing! 🏆',
  winMessage: 'You won the derby in all ten arenas.',
  details: (s) => [{ label: 'Knockouts', value: String(s.knockouts) }],
  progress: (s) => ({ knockouts: s.knockouts }),
  touch: { pad: 'dpad', buttons: [{ action: 'action', label: 'Ram' }] },
  startHint: 'Drive with the arrows or WASD, or hold a finger where you want to go. Hit rivals in the side with your front bumper, which is armoured. Press Space to ram. Grab wrenches to repair. Be the last car still running.',
});
