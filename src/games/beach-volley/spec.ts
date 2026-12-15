import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'beach-volley',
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
  winTitle: 'Beach champion! 🏐',
  winMessage: 'You beat all ten rivals on the sand.',
  details: (s) => [{ label: 'Spikes', value: String(s.spikes) }],
  progress: (s) => ({ spike: s.spikes }),
  touch: { pad: 'horizontal', buttons: [{ action: 'action2', label: 'Jump' }, { action: 'action', label: 'Spike' }] },
  startHint: 'Move under the ball and it bounces off you. Hold Right for a long pass, Left for a short one. Jump near the net and hold Space to spike.',
});
