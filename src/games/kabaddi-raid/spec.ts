import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'kabaddi-raid',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Match',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Hearts', value: String(Math.max(0, s.hearts)) },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'Raid master! 🏆',
  winMessage: 'You won all ten kabaddi matches.',
  details: (s) => [
    { label: 'Defenders touched', value: String(s.totalTouches) },
    { label: 'Super raids', value: String(s.superRaids) },
  ],
  progress: (s) => ({ super: s.superRaids }),
  touch: { pad: 'dpad', buttons: [{ action: 'action', label: 'Dodge' }] },
  startHint: 'Move with the arrows or drag. Run over the middle line, touch defenders and get back to your half before your breath runs out. Space dodges a lunge.',
});
