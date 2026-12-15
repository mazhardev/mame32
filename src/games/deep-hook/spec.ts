import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'deep-hook',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Spot',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Coins', value: String(s.coins) },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'Master of the deep! 🎣',
  winMessage: 'You fished all ten spots, right down to the Abyss.',
  details: (s) => [
    { label: 'Fish caught', value: String(s.totalFish) },
    { label: 'Best cast', value: `${s.bestCast} coins` },
  ],
  progress: (s) => ({ fish: s.totalFish }),
  touch: { pad: 'horizontal', buttons: [{ action: 'action', label: 'Cast' }] },
  customKeys: ['1', '2', '3'],
  startHint: 'Cast your line and steer the hook left and right. On the way down, dodge the fish so the hook sinks deep. When it stops, reel up and steer into as many fish as you can. Sell your catch, buy upgrades with 1, 2 and 3, and land enough fish to move on.',
});
