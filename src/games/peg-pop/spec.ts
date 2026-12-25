import { reportProgress } from '@/achievements/AchievementService';
import type { ArcadeSpec } from '../_shared/arcade/kit';
import { render } from './draw';
import { H, LEVELS, W, create, orangeLeft, update } from './engine';
import type { State } from './engine';

export const spec: ArcadeSpec<State> = {
  width: W,
  height: H,
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Score', value: s.score.toLocaleString() },
    { label: 'Balls', value: s.balls },
    { label: 'Orange', value: orangeLeft(s) },
    { label: 'Level', value: `${s.level + 1}/${LEVELS}` },
  ],
  result: (s) => ({
    won: s.won,
    lost: !s.won,
    score: s.score,
    title: s.won ? 'Every peg popped!' : `Out of balls on level ${s.level + 1}`,
    details: [
      { label: 'Levels cleared', value: `${s.cleared} of ${LEVELS}` },
      { label: 'Best shot', value: s.bestShot.toLocaleString() },
      { label: 'Bucket catches', value: String(s.bucketCatches) },
    ],
  }),
  onEnd: (s) => {
    if (s.cleared > 0) void reportProgress('peg-pop.first', 1);
    void reportProgress('peg-pop.five', s.cleared);
    if (s.won) void reportProgress('peg-pop.all', 1);
    void reportProgress('peg-pop.shot', s.bestShot);
    void reportProgress('peg-pop.bucket', s.bucketCatches);
    if (s.difficulty === 'hard') void reportProgress('peg-pop.hard', s.cleared);
  },
  touch: { pad: 'none' },
  pointerStarts: true,
  startHint: 'Aim with the mouse or drag your finger, then click or lift to fire. Clear every orange peg before your balls run out.',
};
