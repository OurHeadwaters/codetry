import path from 'path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const rawPort = process.env.PORT;
const port = rawPort ? Number(rawPort) : 4173;

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const basePath = process.env.BASE_PATH || '/';
const appBasePath = basePath.endsWith('/') ? basePath : `${basePath}/`;
// CODETRY Content Studio is the public mixer by default. VITE_PUBLIC_MIXER_MODE='0'
// is only used by unit tests that exercise the unbranded track-type filter labels.
const publicMixerBuild = process.env.VITE_PUBLIC_MIXER_MODE !== '0';

export default defineConfig({
  base: basePath,
  define: {
    'import.meta.env.VITE_PUBLIC_MIXER_MODE': JSON.stringify(publicMixerBuild ? '1' : ''),
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'pwa-192.png', 'pwa-512.png', 'font-licenses.txt'],
      manifest: {
        id: appBasePath,
        name: 'CODETRY Content Studio',
        short_name: 'CODETRY',
        description: 'An offline-first music/content studio. Your media stays on your device; remix, make, and export freely.',
        start_url: appBasePath,
        scope: appBasePath,
        display: 'standalone',
        orientation: 'any',
        background_color: '#f7f5ee',
        theme_color: '#213b35',
        icons: [
          { src: `${appBasePath}pwa-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: `${appBasePath}pwa-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        // Precache only the lightweight app shell + self-hosted fonts (~1 MB).
        // Default songs (~373 MB total) stream on demand with range support and are
        // runtime-cached as they play; ffmpeg-core (~32 MB wasm) is fetched and cached
        // only when the user actually runs a mix or export.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest,txt,woff2}'],
        // Doctrine reader pages (~264 static files) and its ZIP are served on demand,
        // never precached, so first-load install stays lightweight (~1 MB app shell).
        globIgnores: ['**/ffmpeg-core-*', '**/doctrine/**'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/doctrine(?:\/|$)/],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        runtimeCaching: [
          {
            urlPattern: ({ url }) =>
              url.origin === self.location.origin && /^\/doctrine(?:\/|$)/.test(url.pathname),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'codetry-doctrine',
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 800, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: ({ url }) => url.pathname.includes('/default-songs/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'codetry-default-songs',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
              rangeRequests: true,
            },
          },
          {
            urlPattern: ({ url }) => /\/assets\/ffmpeg-core-[^/]+\.(js|wasm)$/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'codetry-ffmpeg-engine',
              expiration: { maxEntries: 4, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  resolve: {
    alias: [
      { find: '@', replacement: path.resolve(import.meta.dirname, 'src') },
    ],
    dedupe: ['react', 'react-dom'],
  },
  optimizeDeps: {
    exclude: ['@ffmpeg/ffmpeg'],
  },
  root: path.resolve(import.meta.dirname),
  build: {
    outDir: path.resolve(import.meta.dirname, 'dist/public'),
    emptyOutDir: true,
  },
  server: {
    port,
    strictPort: true,
    host: '127.0.0.1',
    fs: {
      strict: true,
    },
  },
  preview: {
    port,
    strictPort: true,
    host: '127.0.0.1',
  },
});
