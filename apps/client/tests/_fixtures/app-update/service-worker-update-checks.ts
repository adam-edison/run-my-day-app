import { onTestFinished, vi } from 'vitest';

import { startServiceWorkerUpdateChecks } from '../../../src/app-update/api/service-worker-update-check.client.web';

export function startUpdateChecks(): string[] {
  const requestedUrls: string[] = [];
  const registration = { update: async () => undefined };
  const serviceWorker = { getRegistration: async () => registration };
  vi.stubGlobal('fetch', recordRequest.bind(undefined, requestedUrls));
  vi.stubGlobal('navigator', { onLine: true, serviceWorker });
  vi.stubGlobal('window', new EventTarget());
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  onTestFinished(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  startServiceWorkerUpdateChecks('/sw.js');
  return requestedUrls;
}

async function recordRequest(requestedUrls: string[], url: string): Promise<Response> {
  requestedUrls.push(url);
  return new Response('');
}
