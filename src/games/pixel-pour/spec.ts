import { reportProgress } from '@/achievements/AchievementService';
import type { ArcadeSpec } from '../_shared/arcade/kit';
import { render } from './draw';
import { H, LEVEL_COUNT, N, W, create, update } from './engine';
import type { State } from './engine';
import { PICTURES } from './pictures';

const ID = 'pixel-pour';

export function makeSpec(start: () => number): ArcadeSpec<State> {
  return {
    width: W,
    height: H,
    create: (difficulty, random) => create(difficulty, random, start()),
    update,
    render,
    hud: (s) => [
      { label: 'Picture', value: `${s.levelIndex + 1}/${LEVEL_COUNT}` },
      { label: 'Painted', value: `${Math.round(((N * N - s.left) / (N * N)) * 100)}%` },
      { label: 'Tray', value: `${s.tray.filter(Boolean).length}/${s.cfg.slots}` },
      { label: 'Score', value: s.score.toLocaleString() },
    ],
    result: (s) => ({
      won: s.won,
      lost: !s.won,
      score: s.score,
      title: s.won ? 'Gallery complete! 🎨' : s.cause || 'Run over',
      message: s.won
        ? `All ${LEVEL_COUNT} pictures painted.`
        : `You were painting picture ${s.levelIndex + 1}, ${PICTURES[s.levelIndex].name}.`,
      details: [
        { label: 'Pictures painted', value: String(s.cleared) },
        { label: 'Pixels painted', value: String(s.totalShots) },
        { label: 'Tidy pictures', value: String(s.tidy) },
      ],
    }),
    onEnd: (s) => {
      if (s.cleared > 0) void reportProgress(`${ID}.first`, 1);
      void reportProgress(`${ID}.pictures`, s.cleared);
      void reportProgress(`${ID}.tidy`, s.tidy);
      if (s.won) void reportProgress(`${ID}.gallery`, 1);
      if (s.won && s.difficulty === 'hard') void reportProgress(`${ID}.hard`, 1);
    },
    touch: { pad: 'none', buttons: [] },
    keys: { '1': 'action', '2': 'action2', '3': 'action3', '4': 'action4' },
    pointerStarts: true,
    startHint: 'Tap a lane to send its front cup onto the belt. Cups paint matching pixels they face. Keep the tray from overflowing!',
  };
}

export const START_POINTS = [0, 4, 8].map((index) => ({ index, label: `Picture ${index + 1}` }));
export const describe = (reached: number) => `Picture ${reached + 1} reached`;
