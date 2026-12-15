import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'dig-and-build',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Night',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Lives', value: String(Math.max(0, s.hearts)) },
    { label: 'Gold', value: String(s.ore) },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'You survived the seven nights! 🌅',
  details: (s) => [
    { label: 'Blocks dug', value: String(s.dug) },
    { label: 'Blocks built', value: String(s.placed) },
    { label: 'Gold found', value: String(s.ore) },
  ],
  progress: (s) => ({ ore: s.ore, built: s.placed, safe: s.noHit }),
  touch: { pad: 'horizontal', buttons: [{ action: 'action', label: 'Jump' }, { action: 'action2', label: 'Block' }] },
  startHint: 'Tap a block near you to dig it, tap an empty spot to build. Make a safe shelter before night falls.',
});
