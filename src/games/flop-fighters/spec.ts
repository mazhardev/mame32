import { reportProgress } from '@/achievements/AchievementService';
import { DEFAULT_KEYS } from '../_shared/arcade/kit';
import type { ArcadeSpec } from '../_shared/arcade/kit';
import { render } from './draw';
import { H, W, create, update } from './game';
import type { State } from './game';

const ID = 'flop-fighters';

export const spec: ArcadeSpec<State> = {
  width: W,
  height: H,
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Round', value: s.round },
    { label: 'You', value: Math.ceil(s.f[0].hp) },
    { label: 'Bot', value: Math.ceil(s.f[1].hp) },
    { label: 'Score', value: s.score },
  ],
  result: (s) => ({
    won: s.won,
    lost: !s.won,
    score: s.score,
    title: s.won ? 'Floppy champion! 🏆' : 'Knocked flat!',
    message: s.won
      ? `You won the match ${s.f[0].wins} to ${s.f[1].wins}.`
      : `The bot won ${s.f[1].wins} to ${s.f[0].wins}. Shake it off and go again!`,
    details: [
      { label: 'Damage dealt', value: String(s.dealt) },
      { label: 'Biggest hit', value: String(s.biggestHit) },
      { label: 'Head hits', value: String(s.headHits) },
    ],
  }),
  onEnd: (s) => {
    void reportProgress(`${ID}.round`, s.roundsWon > 0 ? 1 : 0);
    void reportProgress(`${ID}.big`, s.biggestHit);
    void reportProgress(`${ID}.heads`, s.headHits);
    if (s.won) void reportProgress(`${ID}.match`, 1);
    if (s.perfectRound) void reportProgress(`${ID}.perfect`, 1);
    if (s.won && s.difficulty === 'hard') void reportProgress(`${ID}.hard`, 1);
  },
  touch: {
    pad: 'horizontal',
    buttons: [
      { action: 'up', label: '⤒' },
      { action: 'action2', label: '🦵' },
      { action: 'action', label: '👊' },
    ],
  },
  keys: { ...DEFAULT_KEYS, z: 'action', Z: 'action', j: 'action', J: 'action', k: 'action2', K: 'action2', X: 'action2' },
  startHint: '← → walk, ↑ jump, Space or Z punch, X kick. Knock the bot out in two rounds!',
};
