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
  hud: (s) =>
    s.mode === 'duo'
      ? [
          { label: 'Player 1', value: s.wins[0] ?? 0 },
          { label: 'Player 2', value: s.wins[1] ?? 0 },
          { label: 'Round', value: s.round },
        ]
      : [
          { label: 'Score', value: s.score },
          { label: 'You', value: s.wins[0] ?? 0 },
          { label: 'Computer', value: s.wins[1] ?? 0 },
        ],
  result: (s) => {
    if (s.mode === 'duo') {
      const w = s.matchWinner ?? 0;
      return {
        title: `Player ${w + 1} wins the match!`,
        details: [
          { label: 'Player 1', value: `${s.wins[0]} rounds` },
          { label: 'Player 2', value: `${s.wins[1]} rounds` },
        ],
      };
    }
    const won = s.matchWinner === 0;
    return {
      won,
      lost: !won,
      score: s.score + (won ? 300 : 0),
      title: won ? 'You rule the grid!' : 'Out-ridden this time',
      details: [
        { label: 'Rounds won', value: `${s.wins[0]} of ${s.round}` },
        { label: 'Cells ridden', value: String(s.survived) },
      ],
    };
  },
  onEnd: (s) => {
    if (s.mode !== 'cpu') return;
    if (s.wins[0] > 0) void reportProgress('light-trails.round', 1);
    if (s.matchWinner === 0) {
      void reportProgress('light-trails.match', 1);
      if (s.difficulty === 'hard') void reportProgress('light-trails.hard', 1);
      if (s.wins[1] === 0) void reportProgress('light-trails.flawless', 1);
    }
    void reportProgress('light-trails.distance', s.survived);
  },
  touch: { pad: 'dpad' },
  customKeys: ['w', 'a', 's', 'd', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', '1', '2'],
  startHint: 'Steer your light bike with the arrow keys, WASD or the pad. Never hit a wall or a trail, and make your rivals crash first.',
};
