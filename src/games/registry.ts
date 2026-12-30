import type { GameDefinition, GameDetails, GameSummary } from '@/types';

/**
 * Every implemented game lives in src/games/<id>/ and exports its
 * GameDefinition from definition.ts. They are discovered automatically:
 * adding a game never requires editing this file.
 *
 * The main bundle holds only each game's summary: definition.ts loaded with
 * `?summary`, which drops the long description, controls and instructions
 * (src/build/gameSummary.ts). Those load with the game's page, from the full
 * definition, which is a small chunk of its own. Game code is lazy-loaded too.
 */
const summaryModules = import.meta.glob<Record<string, unknown>>('./*/definition.ts', {
  eager: true,
  query: '?summary',
});
const fullModules = import.meta.glob<Record<string, unknown>>('./*/definition.ts');

function isDefinition(value: unknown): value is GameDefinition {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    'title' in value &&
    'status' in value &&
    (value as GameDefinition).status === 'available'
  );
}

const folderOf = (path: string) => path.split('/')[1];

const loaders = new Map<string, () => Promise<Record<string, unknown>>>();
for (const [path, load] of Object.entries(fullModules)) loaders.set(folderOf(path), load);

export const GAME_REGISTRY: GameSummary[] = Object.entries(summaryModules)
  .map(([path, mod]) => {
    const def = Object.values(mod).find(isDefinition);
    if (!def) throw new Error(`${path} does not export an available GameDefinition`);
    if (def.id !== folderOf(path)) throw new Error(`${path} exports game id "${def.id}"`);
    return def as GameSummary;
  })
  .sort((a, b) => a.title.localeCompare(b.title));

const detailsCache = new Map<string, Promise<GameDetails | undefined>>();

/** The long description, controls and instructions of a registered game. */
export function loadGameDetails(id: string): Promise<GameDetails | undefined> {
  let pending = detailsCache.get(id);
  if (!pending) {
    const load = loaders.get(id);
    pending = load
      ? load().then((mod) => {
          const def = Object.values(mod).find(isDefinition);
          return (
            def && {
              fullDescription: def.fullDescription,
              controls: def.controls,
              instructions: def.instructions,
            }
          );
        })
      : Promise.resolve(undefined);
    // A failed chunk load (offline, new deploy) can be tried again.
    pending.catch(() => detailsCache.delete(id));
    detailsCache.set(id, pending);
  }
  return pending;
}
