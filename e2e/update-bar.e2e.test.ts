import {
  addNewWebBuild,
  openAppWithServiceWorker,
  sendWindowFocus,
} from './_fixtures/service-worker';
import { expect, test } from './_fixtures/test-with-server';

test('shows no update bar on the first visit', async ({ page }) => {
  await openAppWithServiceWorker(page);
  await sendWindowFocus(page);
  const updateBar = page.getByRole('status');
  await expect(updateBar).toBeHidden();
});

test('shows the update bar for a new build', async ({ page, webFolder }) => {
  await openAppWithServiceWorker(page);
  await addNewWebBuild(webFolder);
  await sendWindowFocus(page);
  const updateBar = page.getByRole('status');
  await expect(updateBar).toContainText('A new version is ready');
});

test('shows the update bar after a minute', async ({ page, webFolder }) => {
  await page.clock.install();
  await openAppWithServiceWorker(page);
  await addNewWebBuild(webFolder);
  await page.clock.runFor(60_000);
  const updateBar = page.getByRole('status');
  await expect(updateBar).toContainText('A new version is ready');
});

test('loads the new build on a first visit', async ({ page, webFolder }) => {
  await openAppWithServiceWorker(page);
  await addNewWebBuild(webFolder);
  await sendWindowFocus(page);
  const pageReloaded = page.waitForEvent('load');
  await page.getByRole('button', { name: 'Update' }).click();
  await pageReloaded;
  const updateBar = page.getByRole('status');
  await expect(updateBar).toBeHidden();
});

test('loads the new build on a later visit', async ({ page, webFolder }) => {
  await openAppWithServiceWorker(page);
  await page.reload();
  await addNewWebBuild(webFolder);
  await sendWindowFocus(page);
  const pageReloaded = page.waitForEvent('load');
  await page.getByRole('button', { name: 'Update' }).click();
  await pageReloaded;
  const updateBar = page.getByRole('status');
  await expect(updateBar).toBeHidden();
});
