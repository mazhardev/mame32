import { reportProgress } from '@/achievements/AchievementService';
import type { ArcadeSpec } from '../_shared/arcade/kit';
import { render } from './draw';
import { H, KINDS, W, create, standings, update, you } from './engine';
import type { State } from './engine';

export const ID = 'hungry-hole';
const ordinal = (n: number) => ['1st', '2nd', '3rd', '4th', '5th'][n - 1] ?? `${n}th`;

export const spec: ArcadeSpec<State> = {
  width: W,
  height: H,
  create: (difficulty, random) => create(difficulty, random),
  update,
  render,
  hud: (s) => [
    { label: 'Size', value: you(s).alive ? String(Math.round(you(s).r)) : '—' },
    { label: 'Place', value: `${ordinal(s.rank)} of ${s.holes.length}` },
    { label: 'Eaten', value: String(you(s).eaten) },
  ],
  result: (s) => {
    const me = you(s);
    const winner = standings(s)[0];
    return {
      won: s.won,
      lost: !s.won,
      score: s.score,
      title: s.won ? 'Biggest hole in town! 🕳️' : `You finished ${ordinal(s.rank)}`,
      message: s.won
        ? `You ended the round with a size of ${Math.round(me.r)}.`
        : `${winner.name} ended up bigger, with a size of ${Math.round(winner.r)}.`,
      details: [
        { label: 'Things eaten', value: String(me.eaten) },
        { label: 'Biggest bite', value: me.biggest ? KINDS[me.biggest].name : 'None' },
        { label: 'Holes swallowed', value: String(me.swallowed) },
      ],
    };
  },
  onEnd: (s, difficulty) => {
    const me = you(s);
    void reportProgress(`${ID}.eat`, me.eaten);
    if (me.biggest === 'tower') void reportProgress(`${ID}.tower`, 1);
    if (me.swallowed > 0) void reportProgress(`${ID}.swallow`, me.swallowed);
    if (s.won) void reportProgress(`${ID}.win`, 1);
    if (s.won && difficulty === 'hard') void reportProgress(`${ID}.hard`, 1);
  },
  touch: { pad: 'none' },
  pointerStarts: true,
  startHint:
    'Hold your finger or mouse where you want to go (or use the arrows / WASD). Anything smaller than your hole falls in and makes it bigger. Be the biggest hole when time runs out!',
};
