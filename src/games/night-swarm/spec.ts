import { reportProgress } from '@/achievements/AchievementService';
import { DEFAULT_KEYS } from '../_shared/arcade/kit';
import type { ArcadeSpec } from '../_shared/arcade/kit';
import { render } from './draw';
import { H, W, create, update } from './engine';
import type { State } from './engine';

const ID = 'night-swarm';
const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export const spec: ArcadeSpec<State> = {
  width: W,
  height: H,
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Time', value: mmss(s.clock) },
    { label: 'Level', value: s.level },
    { label: 'Health', value: Math.ceil(s.hp) },
    { label: 'Kills', value: s.kills },
  ],
  result: (s) => ({
    won: s.won,
    lost: !s.won,
    score: s.score,
    title: s.won ? (s.bossKilled ? 'Dawn, and the Night Lord is beaten! ☀️' : 'You saw the sunrise! ☀️') : 'The swarm got you',
    message: s.won ? `You survived the night at level ${s.level}.` : `You lasted ${mmss(s.clock)} and reached level ${s.level}.`,
    details: [
      { label: 'Creatures beaten', value: String(s.kills) },
      { label: 'Level', value: String(s.level) },
      { label: 'Time', value: mmss(s.clock) },
    ],
  }),
  onEnd: (s) => {
    void reportProgress(`${ID}.minute`, Math.floor(s.clock));
    void reportProgress(`${ID}.kills`, s.kills);
    void reportProgress(`${ID}.level`, s.level);
    if (s.bossKilled) void reportProgress(`${ID}.boss`, 1);
    if (s.won) void reportProgress(`${ID}.dawn`, 1);
    if (s.won && s.difficulty === 'hard') void reportProgress(`${ID}.hard`, 1);
  },
  touch: { pad: 'none', buttons: [] },
  keys: { ...DEFAULT_KEYS, '1': 'action', '2': 'action2', '3': 'action3' },
  pointerStarts: true,
  startHint: 'Move with the arrow keys or WASD, or hold and drag. Your weapons fire by themselves. Survive until dawn!',
};
