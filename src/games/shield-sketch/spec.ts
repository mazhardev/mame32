import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'shield-sketch',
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
  winTitle: 'Every puppy is safe! 🐶',
  details: (s) => [
    { label: 'Bee bounces', value: String(s.bounces) },
    { label: 'Thrifty shields', value: String(s.thrifty) },
  ],
  progress: (s) => ({ bounces: s.bounces, thrifty: s.thrifty }),
  startHint: 'Draw one line to wall the puppy off. When you lift your finger the bees fly out. Keep them away until the timer runs out.',
});
