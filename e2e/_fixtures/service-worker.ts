import { type BrowserContext, expect, type Page, type Route } from '@playwright/test';

import { fillNewAccount } from './account';
import { publishNewServiceWorkerBuild } from './web-build';

const SERVICE_WORKER_WAIT_MILLISECONDS = 30_000;
const SERVICE_WORKER_READY = 'navigator.serviceWorker.ready.then(() => true)';
const LOWEST_SUPPORTED_VERSION_HEADER = 'x-lowest-supported-contract-version';
const SERVER_PATHS = ['**/api/**', '**/rpc/**'];

export const READ_WAITING_WORKER =
  'navigator.serviceWorker.getRegistration()' +
  '.then(registration => registration.waiting !== null)';

export const JOIN_SERVICE_WORKER_UPDATE =
  'navigator.serviceWorker.getRegistration()' +
  ".then(registration => registration.update().then(() => 'updated', () => 'failed'))";

export async function createAccount(page: Page, email: string): Promise<void> {
  await page.goto('/create-account');
  await fillNewAccount(page, { name: 'Ada', email, password: 'a-long-test-password' });
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('tablist', { name: 'Areas' })).toBeVisible();
}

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

export async function stubResponsesWithoutVersionHeader(context: BrowserContext): Promise<void> {
  for (const serverPath of SERVER_PATHS) {
    await context.route(serverPath, answerWithoutVersion);
  }
}

export function subscribeRequestUrls(page: Page): string[] {
  const requestUrls: string[] = [];
  page.on('request', request => requestUrls.push(request.url()));
  return requestUrls;
}

async function answerWithVersion(route: Route, version: string): Promise<void> {
  const response = await route.fetch();
  const headers = { ...response.headers(), [LOWEST_SUPPORTED_VERSION_HEADER]: version };
  await route.fulfill({ response, headers });
}

async function answerWithoutVersion(route: Route): Promise<void> {
  const response = await route.fetch();
  const headers = response.headers();
  delete headers[LOWEST_SUPPORTED_VERSION_HEADER];
  await route.fulfill({ response, headers });
}
