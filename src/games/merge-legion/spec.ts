import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'merge-legion',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Wave',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Coins', value: String(s.coins) },
    { label: 'Lives', value: String(Math.max(0, s.hearts)) },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'The legion stands! ⚔️',
  details: (s) => [
    { label: 'Merges', value: String(s.merges) },
    { label: 'Best soldier', value: `Level ${s.topLevel}` },
  ],
  progress: (s) => ({ merges: s.merges, top: s.topLevel }),
  startHint: 'Recruit swords and archers, tap two matching soldiers to merge them into a stronger one, then press Fight.',
});
