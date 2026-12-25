import { reportProgress } from '@/achievements/AchievementService';
import type { ArcadeSpec } from '../_shared/arcade/kit';
import { render } from './draw';
import { H, W, create, filledPercent, update } from './engine';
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
    { label: 'Lives', value: s.lives },
    { label: 'Area', value: `${Math.floor(filledPercent(s) * 100)}% / 75%` },
  ],
  result: (s) => ({
    score: s.score,
    title: s.cleared >= 5 ? 'Master wall builder!' : s.cleared ? 'Nicely boxed in!' : 'The balls broke through',
    details: [
      { label: 'Levels cleared', value: String(s.cleared) },
      { label: 'Walls built', value: String(s.walls) },
      { label: 'Best area', value: `${Math.floor(s.bestPercent * 100)}%` },
    ],
  }),
  onEnd: (s) => {
    if (s.cleared > 0) void reportProgress('wall-trap.first', 1);
    void reportProgress('wall-trap.five', s.cleared);
    void reportProgress('wall-trap.ten', s.cleared);
    void reportProgress('wall-trap.area', Math.floor(s.bestPercent * 100));
    if (s.difficulty === 'hard') void reportProgress('wall-trap.hard', s.cleared);
  },
  touch: { pad: 'none', buttons: [{ action: 'action2', label: '↔ ↕' }] },
  startHint: 'Click or tap an empty spot to build a wall both ways. Swipe or press X to switch between up-down and left-right. Box in 75% of the field.',
};
