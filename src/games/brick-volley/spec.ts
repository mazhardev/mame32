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
    { label: 'Level', value: s.turn },
    { label: 'Balls', value: s.ballCount + s.gained },
    { label: 'Bricks broken', value: s.broken },
  ],
  result: (s) => ({
    score: s.turn,
    scoreLabel: 'Level',
    title: s.turn >= 100 ? 'Unstoppable volley!' : s.turn >= 40 ? 'Great run!' : 'The bricks reached the floor',
    details: [
      { label: 'Level reached', value: String(s.turn) },
      { label: 'Balls collected', value: String(s.ballCount) },
      { label: 'Bricks broken', value: String(s.broken) },
    ],
  }),
  onEnd: (s) => {
    void reportProgress('brick-volley.ten', s.turn);
    void reportProgress('brick-volley.fifty', s.turn);
    void reportProgress('brick-volley.hundred', s.turn);
    void reportProgress('brick-volley.balls', s.ballCount);
    void reportProgress('brick-volley.broken', s.broken);
    if (s.difficulty === 'hard') void reportProgress('brick-volley.hard', s.turn);
  },
  touch: { pad: 'none' },
  startHint: 'Aim with the mouse or drag your finger above the floor, then click or lift to launch every ball. Break bricks before they reach the floor.',
};
