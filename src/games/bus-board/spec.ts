import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'bus-board',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Level',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Bench', value: `${s.bench.length}/${s.benchSize}` },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'Everyone got home! 🚌',
  details: (s) => [
    { label: 'Buses filled', value: String(s.busesFilled) },
    { label: 'Calm levels', value: String(s.calm) },
  ],
  progress: (s) => ({ buses: s.busesFilled, levels: s.cleared, calm: s.calm }),
  startHint: 'Tap a passenger who can walk out to the road. They board the bus if it is their colour, or wait on the bench. Don\'t fill the bench!',
});
