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
    { label: 'Length', value: s.length },
    { label: 'Distance', value: `${Math.floor(s.distance / 50)} m` },
  ],
  result: (s) => ({
    score: s.score,
    title: s.score >= 300 ? 'Mighty snake!' : s.score >= 100 ? 'Great smashing!' : 'Out of balls',
    details: [
      { label: 'Blocks smashed', value: String(s.smashed) },
      { label: 'Longest snake', value: String(s.maxLength) },
      { label: 'Biggest block', value: String(s.bigSmash) },
      { label: 'Distance', value: `${Math.floor(s.distance / 50)} m` },
    ],
  }),
  onEnd: (s) => {
    void reportProgress('number-snake.fifty', s.score);
    void reportProgress('number-snake.three-hundred', s.score);
    void reportProgress('number-snake.long', s.maxLength);
    void reportProgress('number-snake.big', s.bigSmash);
    if (s.difficulty === 'hard') void reportProgress('number-snake.hard', s.score);
  },
  touch: { pad: 'horizontal' },
  startHint: 'Steer with the mouse, your finger or the arrow keys. Smash blocks with a smaller number than your length and grab yellow balls to grow.',
};
