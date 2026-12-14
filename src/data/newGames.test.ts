import { describe, expect, it } from 'vitest';
import { GAME_REGISTRY } from '@/games/registry';
import { NEWEST_GAME_IDS, getNewGames } from './gameCatalog';

describe('new games', () => {
  it('lists real, playable games, newest first and without repeats', () => {
    const ids = new Set(GAME_REGISTRY.map((g) => g.id));
    for (const id of NEWEST_GAME_IDS) expect(ids.has(id)).toBe(true);
    expect(new Set(NEWEST_GAME_IDS).size).toBe(NEWEST_GAME_IDS.length);
    expect(getNewGames(3).map((g) => g.id)).toEqual(NEWEST_GAME_IDS.slice(0, 3));
  });
});
