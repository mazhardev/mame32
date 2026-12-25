import { reportProgress } from '@/achievements/AchievementService';
import type { ArcadeSpec } from '../_shared/arcade/kit';
import { render } from './draw';
import { H, TUNING, W, create, germCount, update } from './engine';
import type { State } from './engine';

export const spec: ArcadeSpec<State> = {
  width: W,
  height: H,
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Score', value: s.score },
    { label: 'Level', value: s.level + 1 },
    { label: 'Germs', value: germCount(s) },
  ],
  result: (s) => ({
    score: s.score,
    title: s.cleared >= 3 ? 'Super doctor!' : s.cleared ? 'Bottles cleaned!' : 'The bottle filled up',
    details: [
      { label: 'Bottles cleaned', value: String(s.cleared) },
      { label: 'Germs busted', value: String(s.germsKilled) },
      { label: 'Best combo', value: `×${s.bestCombo}` },
      { label: 'Level reached', value: String(s.level + 1) },
    ],
  }),
  onEnd: (s) => {
    if (s.cleared > 0) void reportProgress('germ-buster.first', 1);
    void reportProgress('germ-buster.five', s.cleared);
    void reportProgress('germ-buster.germs', s.germsKilled);
    void reportProgress('germ-buster.combo', s.bestCombo);
    if (s.difficulty === 'hard') void reportProgress('germ-buster.hard', s.level + 1 - TUNING.hard.start);
  },
  touch: { pad: 'dpad', buttons: [{ action: 'action', label: '↻' }, { action: 'action2', label: '↺' }] },
  startHint: 'Move capsules with the arrow keys, turn them with Up or Space (X turns the other way) and hold Down to drop faster. Line up four of a colour to bust germs.',
};
