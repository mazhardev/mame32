import { reportProgress } from '@/achievements/AchievementService';
import type { ArcadeSpec } from '../_shared/arcade/kit';
import { render } from './draw';
import { H, W, create, rankOf, totalMass, update } from './engine';
import type { State } from './engine';

export const spec: ArcadeSpec<State> = {
  width: W,
  height: H,
  create: (d, random) => create(d, random),
  update,
  render,
  hud: (s) => [
    { label: 'Mass', value: Math.floor(totalMass(s, 0)) },
    { label: 'Rank', value: `#${rankOf(s)}` },
    { label: 'Eaten', value: s.eaten },
  ],
  result: (s) => ({
    won: s.won,
    lost: !s.won,
    score: s.score,
    title: s.won ? 'Biggest blob in the dish! 🫧' : totalMass(s, 0) > 0 ? `Time up: you finished #${rankOf(s)}` : 'Gobbled up!',
    details: [
      { label: 'Biggest mass', value: String(Math.floor(s.peak)) },
      { label: 'Blobs eaten', value: String(s.eaten) },
      { label: 'Best rank', value: `#${s.bestRank}` },
    ],
  }),
  onEnd: (s) => {
    void reportProgress('blob-feast.mass', Math.floor(s.peak));
    void reportProgress('blob-feast.big', Math.floor(s.peak));
    void reportProgress('blob-feast.eat', s.eaten);
    if (s.won) void reportProgress('blob-feast.win', 1);
    if (s.won && s.difficulty === 'hard') void reportProgress('blob-feast.hard', 1);
  },
  touch: { pad: 'none', buttons: [{ action: 'action', label: 'Split' }] },
  startHint: 'Your blob follows the mouse or your finger. Eat dots to grow, swallow smaller blobs and run from bigger ones. Space or Split halves you to catch prey.',
};
