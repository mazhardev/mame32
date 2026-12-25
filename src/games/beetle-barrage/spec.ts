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
    { label: 'Wave', value: s.wave + 1 },
    { label: 'Lives', value: Math.max(0, s.lives) },
  ],
  result: (s) => ({
    score: s.score,
    title: s.wave >= 5 ? 'Garden defender!' : 'The beetles got through',
    details: [
      { label: 'Waves cleared', value: String(s.wave) },
      { label: 'Segments hit', value: String(s.kills) },
      { label: 'Spiders caught', value: String(s.spiders) },
    ],
  }),
  onEnd: (s) => {
    if (s.wave > 0) void reportProgress('beetle-barrage.wave', 1);
    void reportProgress('beetle-barrage.five', s.wave);
    void reportProgress('beetle-barrage.score', s.score);
    void reportProgress('beetle-barrage.spiders', s.spiders);
    if (s.difficulty === 'hard') void reportProgress('beetle-barrage.hard', s.wave);
  },
  touch: { pad: 'none' },
  startHint: 'Move with the arrow keys and hold Space to fire, or drag your finger anywhere to move and fire. Shoot the beetle chain before it reaches you.',
};
