import { reportProgress } from '@/achievements/AchievementService';
import type { ArcadeSpec } from '../_shared/arcade/kit';
import { render } from './draw';
import { H, W, create, metres, update } from './engine';
import type { State } from './engine';

const ID = 'rope-rush';

export const spec: ArcadeSpec<State> = {
  width: W,
  height: H,
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Distance', value: `${metres(s)} m` },
    { label: 'Stars', value: s.starCount },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  result: (s) => ({
    won: false,
    lost: true,
    score: s.score,
    title: 'Splash!',
    message: `You swung ${metres(s)} metres and caught ${s.starCount} ${s.starCount === 1 ? 'star' : 'stars'}.`,
    details: [
      { label: 'Distance', value: `${metres(s)} m` },
      { label: 'Swings', value: String(s.swings) },
      { label: 'Longest flight', value: `${Math.floor(s.longFlight / 20)} m` },
    ],
  }),
  onEnd: (s) => {
    const m = metres(s);
    if (m >= 100) void reportProgress(`${ID}.hundred`, 1);
    void reportProgress(`${ID}.distance`, m);
    void reportProgress(`${ID}.stars`, s.starCount);
    void reportProgress(`${ID}.flight`, Math.floor(s.longFlight / 20));
    if (s.difficulty === 'hard') void reportProgress(`${ID}.hard`, m);
  },
  touch: { pad: 'none', buttons: [] },
  pointerStarts: true,
  startHint: 'Hold Space, ↑ or the screen to grab the nearest hook. Let go to fly. Don’t touch the river!',
};
