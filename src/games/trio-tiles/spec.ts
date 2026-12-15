import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'trio-tiles',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Level',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Tray', value: `${s.tray.length}/${s.traySize}` },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'Every stack cleared! 🀄',
  details: (s) => [
    { label: 'Trios matched', value: String(s.trios) },
    { label: 'Levels without undo', value: String(s.perfect) },
  ],
  progress: (s) => ({ trios: s.trios, levels: s.cleared, perfect: s.perfect }),
  startHint: 'Tap a tile that nothing covers to move it to the tray. Three of a kind in the tray disappear. Don\'t let the tray fill up!',
});
