import { describe, expect, it } from 'vitest';
import { isGameModule, shellFiles, shouldPrecache } from './pwaShell';
import type { BundleItem } from './pwaShell';

const chunk = (fileName: string, extra: Partial<BundleItem> = {}): [string, BundleItem] => [
  fileName,
  { type: 'chunk', fileName, ...extra },
];

const bundle: Record<string, BundleItem> = Object.fromEntries([
  chunk('assets/index.js', {
    isEntry: true,
    facadeModuleId: '/repo/src/main.tsx',
    imports: ['assets/react.js'],
    dynamicImports: ['assets/HomePage.js', 'assets/GameDetailPage.js', 'assets/SnakeGame.js', 'assets/ChessGame.js'],
    importedCss: ['assets/index.css'],
  }),
  chunk('assets/react.js'),
  chunk('assets/HomePage.js', { facadeModuleId: '/repo/src/pages/HomePage.tsx', dynamicImports: ['assets/PopularTopics.js'] }),
  chunk('assets/PopularTopics.js', { facadeModuleId: '/repo/src/components/PopularTopics.tsx' }),
  chunk('assets/GameDetailPage.js', {
    facadeModuleId: '/repo/src/pages/GameDetailPage.tsx',
    imports: ['assets/GameShell.js'],
    importedCss: ['assets/GameDetailPage.css'],
  }),
  chunk('assets/GameShell.js'),
  chunk('assets/SnakeGame.js', { facadeModuleId: '/repo/src/games/snake/SnakeGame.tsx', imports: ['assets/arcade.js'] }),
  chunk('assets/arcade.js'),
  chunk('assets/ChessGame.js', { facadeModuleId: 'C:\\repo\\src\\games\\chess\\ChessGame.tsx' }),
  ['assets/ai.worker.js', { type: 'asset', fileName: 'assets/ai.worker.js' }],
]);

describe('service worker shell', () => {
  it('keeps the entry, its imports, lazy pages and their CSS', () => {
    const shell = shellFiles(bundle);
    for (const f of [
      'assets/index.js',
      'assets/index.css',
      'assets/react.js',
      'assets/HomePage.js',
      'assets/PopularTopics.js',
      'assets/GameDetailPage.js',
      'assets/GameDetailPage.css',
      'assets/GameShell.js',
    ]) {
      expect(shell.has(f), f).toBe(true);
    }
  });

  it('leaves out games and what only games use', () => {
    const shell = shellFiles(bundle);
    for (const f of ['assets/SnakeGame.js', 'assets/arcade.js', 'assets/ChessGame.js', 'assets/ai.worker.js']) {
      expect(shell.has(f), f).toBe(false);
    }
  });

  it('recognises game modules on any platform', () => {
    expect(isGameModule('/repo/src/games/_shared/cards/table.tsx')).toBe(true);
    expect(isGameModule('C:\\repo\\src\\games\\durak\\DurakGame.tsx')).toBe(true);
    expect(isGameModule('/repo/src/pages/HomePage.tsx')).toBe(false);
  });

  it('precaches root files and the shell, not other assets', () => {
    const shell = shellFiles(bundle);
    expect(shouldPrecache('index.html', shell)).toBe(true);
    expect(shouldPrecache('icon-192.png', shell)).toBe(true);
    expect(shouldPrecache('assets/index.js', shell)).toBe(true);
    expect(shouldPrecache('/assets/HomePage.js', shell)).toBe(true);
    expect(shouldPrecache('assets/SnakeGame.js', shell)).toBe(false);
  });
});
