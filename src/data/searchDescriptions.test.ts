import { describe, expect, it } from 'vitest';
import {
  filterGames,
  getGames,
  loadSearchDescriptions,
  searchDescriptionsLoaded,
} from './gameCatalog';

describe('search over long descriptions', () => {
  it('finds a game by a word only its long description has, once descriptions load', async () => {
    // "castling" appears in Chess's long description, not its title, short text or tags.
    const before = filterGames(getGames(), { query: 'castling' }).map((g) => g.id);
    expect(before).not.toContain('chess');
    await loadSearchDescriptions();
    expect(searchDescriptionsLoaded()).toBe(true);
    const after = filterGames(getGames(), { query: 'castling' }).map((g) => g.id);
    expect(after).toContain('chess');
  });
});
