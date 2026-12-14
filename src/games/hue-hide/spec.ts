import { reportProgress } from '@/achievements/AchievementService';
import { DEFAULT_KEYS } from '../_shared/arcade/kit';
import type { ArcadeSpec } from '../_shared/arcade/kit';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';
import type { State } from './engine';

const ID = 'hue-hide';

export function makeSpec(start: () => number): ArcadeSpec<State> {
  return {
    width: W,
    height: H,
    create: (difficulty, random) => create(difficulty, random, start()),
    update,
    render,
    hud: (s) => [
      { label: 'Room', value: `${s.levelIndex + 1}/${LEVEL_COUNT}` },
      { label: 'Time', value: Math.max(0, Math.ceil(s.clock)) },
      { label: 'Lives', value: s.lives },
      { label: 'Score', value: Math.floor(s.score).toLocaleString() },
    ],
    result: (s) => ({
      won: s.won,
      lost: !s.won,
      score: Math.floor(s.score),
      title: s.won ? 'Nobody found you! 🎨' : 'Found!',
      message: s.won ? `You stayed hidden in all ${LEVEL_COUNT} rooms.` : `You reached room ${s.levelIndex + 1}.`,
      details: [
        { label: 'Rooms cleared', value: String(s.cleared) },
        { label: 'Rooms without a close call', value: String(s.ghostLevels) },
        { label: 'Friends still hidden', value: String(s.botsSaved) },
      ],
    }),
    onEnd: (s) => {
      if (s.cleared > 0) void reportProgress(`${ID}.first`, 1);
      void reportProgress(`${ID}.rooms`, s.cleared);
      void reportProgress(`${ID}.ghost`, s.ghostLevels);
      void reportProgress(`${ID}.blends`, s.blends);
      if (s.won) void reportProgress(`${ID}.all`, 1);
      if (s.won && s.difficulty === 'hard') void reportProgress(`${ID}.hard`, 1);
    },
    touch: { pad: 'dpad', buttons: [{ action: 'action', label: '🎨' }] },
    keys: DEFAULT_KEYS,
    pointerStarts: true,
    startHint: 'Move with the arrows or drag. Press Space or 🎨 to take the colour of the floor. Stay out of the torches!',
  };
}

export const START_POINTS = [0, 4, 8].map((index) => ({ index, label: `Room ${index + 1}` }));
export const describe = (reached: number) => `Room ${reached + 1} reached`;
