import { resolve } from 'node:path';

import { generateSW } from 'workbox-build';

const webBuildFolder = resolve(import.meta.dirname, 'dist');
const LARGEST_CACHED_FILE_BYTES = 5 * 1024 * 1024;

const { warnings } = await generateSW({
  globDirectory: webBuildFolder,
  globPatterns: ['**/*.{js,css,html,wasm}'],
  swDest: resolve(webBuildFolder, 'sw.js'),
  maximumFileSizeToCacheInBytes: LARGEST_CACHED_FILE_BYTES,
  cleanupOutdatedCaches: true,
  navigateFallback: 'index.html',
  navigateFallbackDenylist: [/^\/api(\/|$)/, /^\/rpc(\/|$)/],
});

if (warnings.length > 0) {
  throw new Error(
    `The service worker would leave files out of the offline copy:\n${warnings.join('\n')}`
  );
}
