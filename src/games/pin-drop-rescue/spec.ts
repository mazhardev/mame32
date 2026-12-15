import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'pin-drop-rescue',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Level',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Pins pulled', value: `${s.pulled.filter(Boolean).length}/${s.pulled.length}` },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'Treasure rescued! 💰',
  details: (s) => [
    { label: 'Gold saved', value: String(s.goldSaved) },
    { label: 'Lava cooled', value: String(s.cooled) },
  ],
  progress: (s) => ({ gold: s.goldSaved, cooled: s.cooled }),
  startHint: 'Tap a pin to pull it out. Get the gold down to the explorer, and keep the lava away from them. Water turns lava into stone.',
});
