import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'line-logic',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Level',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Ink left', value: `${Math.max(0, Math.round(100 - (s.inkUsed / Math.max(1, s.inkMax)) * 100))}%` },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'Every ball in its cup! 🏆',
  details: (s) => [{ label: 'Solved first try', value: String(s.firstTry) }],
  progress: (s) => ({ first_try: s.firstTry }),
  startHint: 'Draw ramps with your finger, then press Drop. The ball rolls on what you drew. Get it into the cup.',
});
