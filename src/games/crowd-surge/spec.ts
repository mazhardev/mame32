import { reportProgress } from '@/achievements/AchievementService';
import { DEFAULT_KEYS } from '../_shared/arcade/kit';
import type { ArcadeSpec } from '../_shared/arcade/kit';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';
import type { State } from './engine';

const ID = 'crowd-surge';

export function makeSpec(start: () => number): ArcadeSpec<State> {
  return {
    width: W,
    height: H,
    create: (difficulty, random) => create(difficulty, random, start()),
    update,
    render,
    hud: (s) => [
      { label: 'Level', value: `${s.levelIndex + 1}/${LEVEL_COUNT}` },
      { label: 'Crowd', value: Math.max(0, Math.round(s.count)) },
      { label: 'Score', value: s.score.toLocaleString() },
    ],
    result: (s) => ({
      won: s.won,
      lost: !s.won,
      score: s.score,
      title: s.won ? 'Every fort is yours! 🏰' : s.cause || 'Run over',
      message: s.won ? `All ${LEVEL_COUNT} levels cleared.` : `You reached level ${s.levelIndex + 1}.`,
      details: [
        { label: 'Forts taken', value: String(s.cleared) },
        { label: 'Biggest crowd', value: String(s.peak) },
        { label: 'Perfect levels', value: String(s.flawless) },
      ],
    }),
    onEnd: (s) => {
      if (s.cleared > 0) void reportProgress(`${ID}.first`, 1);
      void reportProgress(`${ID}.crowd`, s.peak);
      void reportProgress(`${ID}.perfect`, s.flawless);
      void reportProgress(`${ID}.forts`, s.cleared);
      if (s.won) void reportProgress(`${ID}.champion`, 1);
      if (s.won && s.difficulty === 'hard') void reportProgress(`${ID}.hard`, 1);
    },
    touch: { pad: 'horizontal', buttons: [] },
    keys: DEFAULT_KEYS,
    pointerStarts: true,
    startHint: 'Steer with ← → or drag. Pass through the best gates, dodge the saws and take the fort!',
  };
}

export const START_POINTS = [0, 5, 10].map((index) => ({ index, label: `Level ${index + 1}` }));
export const describe = (reached: number) => `Level ${reached + 1} reached`;
