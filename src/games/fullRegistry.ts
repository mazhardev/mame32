import type { GameDefinition } from '@/types';

/**
 * Every game's full definition, loaded eagerly. Only for build scripts
 * (prerender, share images) and tests: importing this from the app would put
 * every game's long text back into the main bundle. The app uses
 * GAME_REGISTRY and loadGameDetails() from ./registry instead.
 */
const modules = import.meta.glob<Record<string, unknown>>('./*/definition.ts', { eager: true });

const isAvailable = (value: unknown): value is GameDefinition =>
  typeof value === 'object' &&
  value !== null &&
  'id' in value &&
  'title' in value &&
  (value as GameDefinition).status === 'available';

export const FULL_GAME_REGISTRY: GameDefinition[] = Object.values(modules)
  .map((mod) => Object.values(mod).find(isAvailable))
  .filter((def): def is GameDefinition => Boolean(def))
  .sort((a, b) => a.title.localeCompare(b.title));

const byId = new Map(FULL_GAME_REGISTRY.map((g) => [g.id, g]));

export function getFullGame(id: string): GameDefinition | undefined {
  return byId.get(id);
}
