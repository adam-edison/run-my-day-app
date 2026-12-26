import { type BrowserContext, expect, type Page, type Route } from '@playwright/test';

import { publishNewServiceWorkerBuild } from './web-build';

const SERVICE_WORKER_WAIT_MILLISECONDS = 30_000;
const SERVICE_WORKER_READY = 'navigator.serviceWorker.ready.then(() => true)';
const LOWEST_SUPPORTED_VERSION_HEADER = 'x-lowest-supported-contract-version';
const SERVER_PATHS = ['**/api/**', '**/rpc/**'];

export const READ_WAITING_WORKER =
  'navigator.serviceWorker.getRegistration()' +
  '.then(registration => registration.waiting !== null)';

export async function openAppWithServiceWorker(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(SERVICE_WORKER_READY, undefined, {
    timeout: SERVICE_WORKER_WAIT_MILLISECONDS,
  });
}

export async function openSignedInAppWithServiceWorker(page: Page): Promise<void> {
  await openAppWithServiceWorker(page);
  await expect(page.getByRole('tablist', { name: 'Areas' })).toBeVisible();
}

export async function waitForUpdateBar(page: Page, webDirectory: string): Promise<void> {
  await publishNewServiceWorkerBuild(webDirectory);
  await page.evaluate("window.dispatchEvent(new Event('focus'))");
  await expect(page.getByRole('button', { name: 'Click Here to Update' })).toBeVisible();
}

export async function stubLowestSupportedVersion(
  context: BrowserContext,
  version: string,
  serverPaths = SERVER_PATHS
): Promise<void> {
  for (const serverPath of serverPaths) {
    await context.route(serverPath, route => answerWithVersion(route, version));
  }
}

async function answerWithVersion(route: Route, version: string): Promise<void> {
  const response = await route.fetch();
  const headers = { ...response.headers(), [LOWEST_SUPPORTED_VERSION_HEADER]: version };
  await route.fulfill({ response, headers });
}
