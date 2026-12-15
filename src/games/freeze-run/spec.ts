import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'freeze-run',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Field',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Hearts', value: String(Math.max(0, s.hearts)) },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'All the cheese is yours! 🧀',
  details: (s) => [{ label: 'Close calls', value: String(s.closeCalls) }],
  progress: (s) => ({ brave: s.closeCalls }),
  touch: { pad: 'none', buttons: [{ action: 'action2', label: 'Tiptoe' }] },
  startHint: 'Hold anywhere (or Space) to run toward the cheese. When the owl starts to turn, let go and freeze. Move while it looks and you are caught.',
});
