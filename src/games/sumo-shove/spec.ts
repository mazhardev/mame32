import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'sumo-shove',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Bout',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Hearts', value: s.mode === 'duo' ? '2P' : String(Math.max(0, s.hearts)) },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'Grand champion! 🏆',
  winMessage: 'You pushed all ten rivals out of the ring.',
  details: (s) => [{ label: 'Rounds won', value: String(s.pushOuts) }],
  progress: (s) => ({ rounds: s.pushOuts }),
  touch: { pad: 'none', buttons: [{ action: 'action', label: 'Blue' }, { action: 'action2', label: 'Red' }] },
  customKeys: ['a', 'l', '1', '2'],
  startHint: 'Your wrestler turns on the spot. Press your one button to shove the way the arrow points. Push the other wrestler out of the ring. Pick 1 for the computer or 2 for a friend on the same device.',
});
