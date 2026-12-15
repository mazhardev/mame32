import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'big-head-kick',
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
  winTitle: 'League champion! 🏆',
  winMessage: 'You beat all ten rivals.',
  details: (s) => [
    { label: 'Goals scored', value: String(s.totalGoals) },
    { label: 'Headers', value: String(s.headers) },
  ],
  progress: (s) => ({ goals: s.totalGoals }),
  touch: { pad: 'horizontal', buttons: [{ action: 'action2', label: 'Jump' }, { action: 'action', label: 'Kick' }] },
  startHint: 'Move with the arrows or A and D, jump with Up or W, kick with Space. Score more goals than your rival before the clock runs out.',
});
