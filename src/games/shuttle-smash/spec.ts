import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'shuttle-smash',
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
  winTitle: 'Shuttle champion! 🏸',
  winMessage: 'You beat all ten rivals on the court.',
  details: (s) => [
    { label: 'Smashes', value: String(s.smashes) },
    { label: 'Longest rally', value: String(s.longest) },
  ],
  progress: (s) => ({ smash: s.smashes }),
  touch: { pad: 'horizontal', buttons: [{ action: 'action2', label: 'Jump' }, { action: 'action', label: 'Hit' }] },
  startHint: 'Move with Left and Right, jump with Up, hit with Space. Hit high clears deep, hold Right for a drop shot near the net, and jump to smash a high shuttle.',
});
