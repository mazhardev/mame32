import { reportProgress } from '@/achievements/AchievementService';
import { DEFAULT_KEYS } from '../_shared/arcade/kit';
import type { ArcadeSpec } from '../_shared/arcade/kit';
import { render } from './draw';
import { H, STAGE_COUNT, W, create, update } from './engine';
import type { State } from './engine';

const ID = 'smash-lab';

export function makeSpec(start: () => number): ArcadeSpec<State> {
  return {
    width: W,
    height: H,
    create: (difficulty, random) => create(difficulty, random, start()),
    update,
    render,
    hud: (s) => [
      { label: 'Stage', value: `${s.stageIndex + 1}/${STAGE_COUNT}` },
      { label: 'Bombs', value: s.bombs },
      { label: 'Meteors', value: s.meteorsLeft },
      { label: 'Score', value: s.score.toLocaleString() },
    ],
    result: (s) => ({
      won: s.won,
      lost: !s.won,
      score: s.score,
      title: s.won ? 'Every stage flattened! 💥' : s.cause || 'Out of tools',
      message: s.won ? `You smashed all ${STAGE_COUNT} stages.` : `You reached stage ${s.stageIndex + 1}.`,
      details: [
        { label: 'Stages cleared', value: String(s.cleared) },
        { label: 'Pieces broken', value: String(s.totalBroken) },
        { label: 'Boom crates set off', value: String(s.crates) },
      ],
    }),
    onEnd: (s) => {
      if (s.cleared > 0) void reportProgress(`${ID}.first`, 1);
      void reportProgress(`${ID}.stages`, s.cleared);
      void reportProgress(`${ID}.broken`, s.totalBroken);
      void reportProgress(`${ID}.wipe`, s.perfect);
      if (s.won) void reportProgress(`${ID}.all`, 1);
      if (s.won && s.difficulty === 'hard') void reportProgress(`${ID}.hard`, 1);
    },
    touch: { pad: 'none', buttons: [{ action: 'action2', label: '🔁' }] },
    keys: DEFAULT_KEYS,
    pointerStarts: true,
    startHint: 'Tap or click to drop a bomb there. X or 🔁 switches to meteors. Knock down enough of each stage to move on!',
  };
}

export const START_POINTS = [0, 4, 8].map((index) => ({ index, label: `Stage ${index + 1}` }));
export const describe = (reached: number) => `Stage ${reached + 1} reached`;
