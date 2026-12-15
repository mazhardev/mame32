import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'car-ball',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Match',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Hearts', value: String(Math.max(0, s.hearts)) },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'Car Ball champion! 🏆',
  winMessage: 'Your little car beat all ten rivals.',
  details: (s) => [
    { label: 'Goals scored', value: String(s.totalGoals) },
    { label: 'Boost goals', value: String(s.boostGoals) },
  ],
  progress: (s) => ({ boost: s.boostGoals }),
  touch: { pad: 'horizontal', buttons: [{ action: 'action2', label: 'Drive' }, { action: 'action', label: 'Boost' }] },
  startHint: 'Up or W drives, Left and Right steer, Space boosts. Bump the ball into the goal on the right before the clock runs out.',
});
