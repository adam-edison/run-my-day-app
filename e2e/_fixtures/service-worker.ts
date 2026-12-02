import { appendFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { Page } from '@playwright/test';

export async function openAppWithServiceWorker(page: Page): Promise<void> {
  await page.goto('/');
  await page.evaluate('navigator.serviceWorker.ready.then(() => true)');
}

export async function addNewWebBuild(webFolder: string): Promise<void> {
  const serviceWorkerPath = join(webFolder, 'sw.js');
  await appendFile(serviceWorkerPath, '\n// new build');
}

export async function updateFromBar(page: Page): Promise<void> {
  const pageReloaded = page.waitForEvent('load');
  await page.getByRole('button', { name: 'Update' }).click();
  await pageReloaded;
}

export async function sendWindowFocus(page: Page): Promise<void> {
  await page.evaluate("window.dispatchEvent(new Event('focus'))");
}
