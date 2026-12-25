/**
 * Build-time helper for vite.config.ts: decides which built files the service
 * worker downloads when it installs.
 *
 * Precaching every file meant a first visit pulled the code of every game
 * (several megabytes) in the background, on mobile data too. Now the worker
 * installs only the app shell: the entry chunk and everything it loads,
 * including lazily loaded pages, but not the lazily loaded games. A game's
 * files are cached at runtime the first time it is opened, so games a player
 * has opened keep working offline.
 */

/** The parts of a Rollup output chunk or asset that the shell needs. */
export interface BundleItem {
  type: 'chunk' | 'asset';
  fileName: string;
  isEntry?: boolean;
  facadeModuleId?: string | null;
  imports?: readonly string[];
  dynamicImports?: readonly string[];
  importedCss?: readonly string[];
}

/** True for a module inside a game folder (src/games/…), shared game kits included. */
export function isGameModule(moduleId: string): boolean {
  return moduleId.replace(/\\/g, '/').includes('/src/games/');
}

/**
 * File names of the app shell: entry chunks, their static and lazy imports
 * and the CSS those chunks use, stopping at lazy imports of game modules.
 */
export function shellFiles(
  bundle: Record<string, BundleItem>,
  isGame: (moduleId: string) => boolean = isGameModule,
): Set<string> {
  const keep = new Set<string>();
  const visit = (fileName: string) => {
    const item = bundle[fileName];
    if (!item || item.type !== 'chunk' || keep.has(fileName)) return;
    keep.add(fileName);
    for (const css of item.importedCss ?? []) keep.add(css);
    for (const f of item.imports ?? []) visit(f);
    for (const f of item.dynamicImports ?? []) {
      const target = bundle[f];
      if (target?.facadeModuleId && isGame(target.facadeModuleId)) continue;
      visit(f);
    }
  };
  for (const item of Object.values(bundle)) {
    if (item.type === 'chunk' && item.isEntry) visit(item.fileName);
  }
  return keep;
}

/**
 * Whether the service worker should precache a built file: files at the site
 * root (index.html, icons, the web manifest) and the shell under assets/.
 */
export function shouldPrecache(url: string, shell: ReadonlySet<string>): boolean {
  const path = url.replace(/^\//, '');
  return path.startsWith('assets/') ? shell.has(path) : true;
}
