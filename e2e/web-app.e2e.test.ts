import rootPackage from '../package.json' with { type: 'json' };
import { openAppWithServiceWorker } from './_fixtures/service-worker';
import { expect, test } from './_fixtures/test-with-server';

test('shows the version of the server', async ({ page }) => {
  await page.goto('/');
  const message = page.getByText(`The server is running version ${rootPackage.version}`);
  await expect(message).toBeVisible();
});

test('opens with no network connection', async ({ page, context }) => {
  await openAppWithServiceWorker(page);
  await context.setOffline(true);
  await page.reload();
  const message = page.getByText('The server cannot be reached');
  await expect(message).toBeVisible();
});

test('opens an API page from the server', async ({ page }) => {
  await openAppWithServiceWorker(page);
  await page.reload();
  const response = await page.goto('/api/health');
  const healthReport = await response?.json();
  expect(healthReport).toStrictEqual({ status: 'ok', version: rootPackage.version });
});
