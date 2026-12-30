import { loadGameDetails } from '@/games/registry';
import type { GameDetails, GameSummary } from '@/types';

const resolved = new Map<string, GameDetails>();
const pending = new Map<string, Promise<void>>();

/** Shown if the details can't load (offline before the page was ever opened). */
function fallbackDetails(game: GameSummary): GameDetails {
  return {
    fullDescription: game.shortDescription,
    controls: {},
    instructions: { objective: game.shortDescription, howToPlay: [] },
  };
}

function carriedDetails(game: GameSummary): GameDetails | undefined {
  // Planned catalog entries are not split, so they carry their text with them.
  const full = game as Partial<GameDetails>;
  return full.instructions && full.controls && full.fullDescription !== undefined
    ? {
        fullDescription: full.fullDescription,
        controls: full.controls,
        instructions: full.instructions,
      }
    : undefined;
}

/** Starts loading a game's details early, e.g. while its page's code loads. */
export function preloadGameDetails(gameId: string): void {
  if (resolved.has(gameId) || pending.has(gameId)) return;
  void loadGameDetails(gameId).catch(() => undefined);
}

/**
 * The long description, controls and instructions of a game. Suspends (the
 * nearest <Suspense> shows its fallback) until they have loaded, so the page
 * renders once, complete, without a layout jump.
 */
export function readGameDetails(game: GameSummary): GameDetails {
  const carried = carriedDetails(game);
  if (carried) return carried;
  const hit = resolved.get(game.id);
  if (hit) return hit;
  let wait = pending.get(game.id);
  if (!wait) {
    wait = loadGameDetails(game.id)
      .then(
        (details) => {
          resolved.set(game.id, details ?? fallbackDetails(game));
        },
        () => {
          resolved.set(game.id, fallbackDetails(game));
        },
      )
      .finally(() => pending.delete(game.id));
    pending.set(game.id, wait);
  }
  throw wait;
}
