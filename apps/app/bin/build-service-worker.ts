import { resolve } from 'node:path';

import { generateSW } from 'workbox-build';

const WEB_BUILD_FOLDER = resolve(__dirname, '../dist');
const SERVICE_WORKER_PATH = resolve(WEB_BUILD_FOLDER, 'sw.js');

async function buildServiceWorker(): Promise<void> {
  await generateSW({
    globDirectory: WEB_BUILD_FOLDER,
    globPatterns: ['**/*.{html,js,css,json,png,ico,ttf}'],
    swDest: SERVICE_WORKER_PATH,
    skipWaiting: false,
    navigateFallback: '/index.html',
    navigateFallbackDenylist: [/^\/api\//, /^\/rpc\//],
  });
}

void buildServiceWorker();
