import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, KEYS, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'beat-tiles',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Song',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Combo', value: String(s.combo) },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'Every song played! 🎵',
  details: (s) => [
    { label: 'Best combo', value: String(s.bestCombo) },
    { label: 'Perfect taps', value: String(s.perfects) },
  ],
  progress: (s) => ({ combo: s.bestCombo }),
  keys: { ArrowLeft: 'left', ArrowDown: 'down', ArrowUp: 'up', ArrowRight: 'right' },
  customKeys: KEYS,
  startHint: 'Tap each glowing tile as it reaches the white line, and the song plays note by note. Do not tap empty lanes. Keys: D F J K.',
});
