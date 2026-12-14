import { reportProgress } from '@/achievements/AchievementService';
import type { ArcadeSpec } from '../_shared/arcade/kit';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';
import type { State } from './engine';

const ID = 'brain-twist';

export function makeSpec(start: () => number): ArcadeSpec<State> {
  return {
    width: W,
    height: H,
    create: (difficulty, random) => create(difficulty, random, start()),
    update,
    render,
    hud: (s) => [
      { label: 'Puzzle', value: `${s.levelIndex + 1}/${LEVEL_COUNT}` },
      { label: 'Solved', value: s.solved },
      { label: 'Score', value: s.score },
    ],
    result: (s) => ({
      won: s.won,
      lost: !s.won,
      score: s.score,
      title: s.won ? 'Big brain! 🧠' : 'Out of mistakes',
      message: s.won ? `All ${LEVEL_COUNT} puzzles solved with ${s.hintsUsed} ${s.hintsUsed === 1 ? 'hint' : 'hints'}.` : `You reached puzzle ${s.levelIndex + 1}.`,
      details: [
        { label: 'Solved', value: String(s.solved) },
        { label: 'First try', value: String(s.firstTry) },
        { label: 'Hints used', value: String(s.hintsUsed) },
      ],
    }),
    onEnd: (s) => {
      if (s.solved > 0) void reportProgress(`${ID}.first`, 1);
      void reportProgress(`${ID}.firsttry`, s.firstTry);
      void reportProgress(`${ID}.solved`, s.solved);
      if (s.won) void reportProgress(`${ID}.all`, 1);
      if (s.won && s.hintsUsed === 0) void reportProgress(`${ID}.nohints`, 1);
    },
    touch: { pad: 'none', buttons: [] },
    keys: { h: 'action2', H: 'action2' },
    pointerStarts: true,
    startHint: 'Tap and drag anything, even the words of the question. Nothing is quite what it seems.',
  };
}

export const START_POINTS = [0, 7, 14].map((index) => ({ index, label: `Puzzle ${index + 1}` }));
export const describe = (reached: number) => `Puzzle ${reached + 1} reached`;
