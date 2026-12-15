import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'bolt-out',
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
  winTitle: 'Every board unscrewed! 🔩',
  details: (s) => [
    { label: 'Bolts taken', value: String(s.moves) },
    { label: 'Tidy levels', value: String(s.tidy) },
  ],
  progress: (s) => ({ levels: s.cleared, tidy: s.tidy, bolts: s.moves }),
  startHint: 'Tap a bolt that nothing covers. It goes to the box of its colour, or to the spare tray. Don\'t let the tray fill up!',
});
