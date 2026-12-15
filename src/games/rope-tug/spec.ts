import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'rope-tug',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Match',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Hearts', value: s.mode === 'duo' ? '2P' : String(Math.max(0, s.hearts)) },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'Tug champions! 🏆',
  winMessage: 'You pulled all ten teams over the line.',
  details: (s) => [
    { label: 'Rounds won', value: String(s.roundsWon) },
    { label: 'Heaves caught', value: String(s.heaves) },
  ],
  progress: (s) => ({ heaves: s.heaves }),
  touch: { pad: 'none', buttons: [{ action: 'action', label: 'Blue' }, { action: 'action2', label: 'Red' }] },
  customKeys: ['a', 'l', '1', '2'],
  startHint: 'Tap your button as fast as you can to pull the rope. When HEAVE! flashes, one quick tap gives a huge pull. Drag the flag past your white line to win the round. Pick 1 for the computer or 2 for a friend on the same device.',
});
