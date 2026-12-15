import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, place, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'wobble-race',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Round',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Place', value: String(place(s)) },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'Champion of the wobble! 🏅',
  winMessage: 'You came through all six rounds and won the final.',
  details: (s) => [
    { label: 'Rounds won', value: String(s.wins) },
    { label: 'Falls', value: String(s.falls) },
  ],
  progress: (s) => ({ wins: s.wins }),
  touch: { pad: 'dpad', buttons: [{ action: 'action', label: 'Dash' }] },
  startHint: 'Race to the finish past spinning bars, sliding blocks and holes. Finish high enough to go through to the next round. Space or the Dash button gives a short burst.',
});
