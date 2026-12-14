import { incrementProgress, reportProgress } from '@/achievements/AchievementService';
import { DEFAULT_KEYS } from '../_shared/arcade/kit';
import type { ArcadeSpec } from '../_shared/arcade/kit';
import { render } from './draw';
import { create, update } from './game';
import type { State } from './game';
import { LEVEL_COUNT, PER_WORLD, VIEW_H, VIEW_W, WORLD_NAMES } from './levels';

const ID = 'trap-trek';

export const levelLabel = (i: number) => `${Math.floor(i / PER_WORLD) + 1}-${(i % PER_WORLD) + 1}`;

export function makeSpec(start: () => number): ArcadeSpec<State> {
  return {
    width: VIEW_W,
    height: VIEW_H,
    create: (difficulty, random) => create(difficulty, random, start()),
    update,
    render,
    hud: (s) => [
      { label: 'Room', value: levelLabel(s.levelIndex) },
      { label: 'Deaths', value: s.deaths },
      { label: 'Lives', value: Number.isFinite(s.lives) ? s.lives : '∞' },
      { label: 'Score', value: s.score.toLocaleString() },
    ],
    result: (s) => ({
      won: s.won,
      lost: !s.won,
      score: s.score,
      title: s.won ? 'You out-tricked every room! 🏆' : 'Out of lives',
      message: s.won
        ? `All ${LEVEL_COUNT} rooms cleared with ${s.deaths} ${s.deaths === 1 ? 'death' : 'deaths'}.`
        : `You reached room ${levelLabel(s.levelIndex)}, ${s.level.name}.`,
      details: [
        { label: 'Rooms cleared', value: String(s.cleared) },
        { label: 'Deaths', value: String(s.deaths) },
        { label: 'First-try rooms', value: String(s.flawlessRooms) },
      ],
    }),
    onEnd: (s) => {
      if (s.cleared > 0) void reportProgress(`${ID}.first`, 1);
      if (s.deaths > 0) void incrementProgress(`${ID}.deaths`, s.deaths);
      void reportProgress(`${ID}.firsttry`, s.flawlessRooms);
      if (s.reached >= PER_WORLD) void reportProgress(`${ID}.cellar`, 1);
      if (s.won) void reportProgress(`${ID}.champion`, 1);
      if (s.won && s.difficulty === 'hard') void reportProgress(`${ID}.hard`, 1);
    },
    touch: {
      pad: 'horizontal',
      buttons: [{ action: 'action', label: '⤒' }],
    },
    keys: { ...DEFAULT_KEYS, z: 'action', Z: 'action' },
    startHint: '← → move · Space, ↑ or Z jump. Every room hides a trick. Expect the unexpected.',
  };
}

export const START_POINTS = WORLD_NAMES.map((name, w) => ({ index: w * PER_WORLD, label: name }));
export const describe = (reached: number) => `Room ${levelLabel(reached)} reached`;
