import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { gameSummaryPlugin } from './src/build/gameSummary';
import path from 'node:path';
import { shellFiles, shouldPrecache } from './src/build/pwaShell';
import type { BundleItem } from './src/build/pwaShell';

/**
 * Files of the app shell, filled in once Rollup has built the bundle. The
 * service worker precaches only these (plus files at the site root); each
 * game's files are cached the first time it is opened. See src/build/pwaShell.ts.
 */
const shell = new Set<string>();

const captureShell: Plugin = {
  name: 'gamesplayland:pwa-shell',
  apply: 'build',
  generateBundle(_options, bundle) {
    const items: Record<string, BundleItem> = {};
    for (const [file, out] of Object.entries(bundle)) {
      items[file] =
        out.type === 'chunk'
          ? {
              type: 'chunk',
              fileName: out.fileName,
              isEntry: out.isEntry,
              facadeModuleId: out.facadeModuleId,
              imports: out.imports,
              dynamicImports: out.dynamicImports,
              importedCss: [...(out.viteMetadata?.importedCss ?? [])],
            }
          : { type: 'asset', fileName: out.fileName };
    }
    shell.clear();
    for (const file of shellFiles(items)) shell.add(file);
  },
};

export default defineConfig({
  // Served from the domain root (gamesplayland.online) with real paths.
  base: '/',
  plugins: [
    gameSummaryPlugin(path.resolve(__dirname, 'src/games')),
    react(),
    captureShell,
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'GamesPlayLand – Free Online Games',
        short_name: 'GamesPlayLand',
        description: 'Classic, puzzle, arcade, strategy and casual games that run directly in your browser.',
        theme_color: '#6366f1',
        background_color: '#0b0d14',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        scope: '/',
        id: '/',
        categories: ['games', 'entertainment'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Share images are for crawlers and link previews, not offline play.
        globIgnores: ['og/**', 'og-image.png'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        // Install with the app shell only, not every game's code.
        manifestTransforms: [
          (entries) => {
            if (!shell.size) {
              return { manifest: entries, warnings: ['pwa-shell: no shell captured, precaching every file'] };
            }
            return { manifest: entries.filter((e) => shouldPrecache(e.url, shell)), warnings: [] };
          },
        ],
        // A game's files (and anything else under /assets/) are cached when first
        // loaded. File names carry a content hash, so a cached copy never goes stale.
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/assets/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'game-assets',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 90 },
            },
          },
        ],
        navigateFallback: '/index.html',
        // Let robots.txt, sitemap.xml, llms.txt etc. load as files, not as the app.
        navigateFallbackDenylist: [/\.[a-z0-9]+$/i],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules')) {
            if (id.includes('react-router')) return 'router';
            if (id.includes('react')) return 'react';
            // The physics engine is only for Slingshot Siege: keep it out of the shared bundle.
            if (id.includes('/node_modules/planck/')) return 'planck';
            return 'vendor';
          }
          return undefined;
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    css: false,
  },
} as never);
