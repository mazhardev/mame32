import { reportProgress } from '@/achievements/AchievementService';
import type { ArcadeSpec } from '../_shared/arcade/kit';
import { render } from './draw';
import { H, LEVELS, W, create, update } from './engine';
import type { State } from './engine';

export const spec: ArcadeSpec<State> = {
  width: W,
  height: H,
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Score', value: s.score },
    { label: 'Level', value: `${s.level + 1}/${LEVELS.length}` },
    { label: 'Lives', value: s.lives },
    { label: 'Time', value: Math.ceil(s.timeLeft) },
  ],
  result: (s) => ({
    won: s.won,
    lost: !s.won,
    score: s.score,
    title: s.won ? 'Every bubble popped!' : `Popped on level ${s.level + 1}`,
    details: [
      { label: 'Levels cleared', value: `${s.cleared} of ${LEVELS.length}` },
      { label: 'Bubbles popped', value: String(s.popped) },
    ],
  }),
  onEnd: (s) => {
    if (s.cleared > 0) void reportProgress('split-pop.first', 1);
    void reportProgress('split-pop.six', s.cleared);
    if (s.won) void reportProgress('split-pop.all', 1);
    void reportProgress('split-pop.popped', s.popped);
    if (s.difficulty === 'hard') void reportProgress('split-pop.hard', s.cleared);
  },
  touch: { pad: 'horizontal', buttons: [{ action: 'action', label: 'Fire' }] },
  startHint: 'Move with the arrow keys or the pad and fire your rope with Space. Big bubbles split in two; pop them all without getting hit.',
};
