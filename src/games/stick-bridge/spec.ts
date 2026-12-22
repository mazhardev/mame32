import { reportProgress } from '@/achievements/AchievementService';
import type { ArcadeSpec } from '../_shared/arcade/kit';
import { render } from './draw';
import { H, W, create, update } from './engine';
import type { State } from './engine';

export const spec: ArcadeSpec<State> = {
  width: W,
  height: H,
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Score', value: s.score },
    { label: 'Gaps', value: s.crossed },
    { label: 'Perfect streak', value: s.streak },
  ],
  result: (s) => ({
    score: s.score,
    title: s.score >= 40 ? 'Master bridge builder!' : s.score >= 15 ? 'Great walk!' : 'Splash! The stick missed.',
    details: [
      { label: 'Gaps crossed', value: String(s.crossed) },
      { label: 'Perfect sticks', value: String(s.perfects) },
      { label: 'Best perfect streak', value: String(s.bestStreak) },
    ],
  }),
  onEnd: (s) => {
    if (s.crossed > 0) void reportProgress('stick-bridge.first', 1);
    void reportProgress('stick-bridge.ten', s.score);
    void reportProgress('stick-bridge.forty', s.score);
    void reportProgress('stick-bridge.perfect', s.bestStreak);
    if (s.difficulty === 'hard') void reportProgress('stick-bridge.hard', s.score);
  },
  touch: { pad: 'none' },
  startHint: 'Press and hold to grow the stick, then let go so it falls across the gap. Land on the red mark for bonus points.',
};
