import { createAccount } from './_fixtures/account';
import {
  openSignedInAppWithServiceWorker,
  READ_WAITING_WORKER,
  subscribeRequestUrls,
  waitForUpdateBar,
} from './_fixtures/service-worker';
import { expect, test } from './_fixtures/test-with-server';
import { publishNewServiceWorkerBuild } from './_fixtures/web-build';

test.use({ isWebBuildCopied: true });

test.describe('update bar', () => {
  test('shows the update bar after a window focus', async ({ page, webDirectory }) => {
    await createAccount(page, 'update-focus@example.com');
    await openSignedInAppWithServiceWorker(page);

    await publishNewServiceWorkerBuild(webDirectory);
    await page.evaluate("window.dispatchEvent(new Event('focus'))");

    await expect(page.getByTestId('update-bar')).toHaveText(
      'A new version of Run My Day is ready. Click Here to Update'
    );
  });

  test('reloads a tab opened without a worker', async ({ page, webDirectory }) => {
    await createAccount(page, 'update-reload@example.com');
    await openSignedInAppWithServiceWorker(page);
    await waitForUpdateBar(page, webDirectory);

    const pageReloaded = page.waitForEvent('load');
    await page.getByRole('button', { name: 'Click Here to Update' }).click();
    await pageReloaded;

    await expect(page.getByRole('tablist', { name: 'Areas' })).toBeVisible();
    await expect(page.getByText('A new version of Run My Day is ready.')).toBeHidden();
    expect(await page.evaluate(READ_WAITING_WORKER)).toBe(false);
  });

  test('does not request sw.js while offline', async ({ page, context }) => {
    await page.clock.install();
    await createAccount(page, 'update-offline@example.com');
    await openSignedInAppWithServiceWorker(page);

    const requestUrls = subscribeRequestUrls(page);
    await context.setOffline(true);
    await page.evaluate("window.dispatchEvent(new Event('focus'))");
    await page.clock.runFor(60_000);

    await page.evaluate('new Promise(resolve => setTimeout(resolve, 0))');
    expect(requestUrls).not.toContainEqual(expect.stringMatching(/\/sw\.js$/));
  });

  test('shows the update bar after a minute', async ({ page, webDirectory }) => {
    await page.clock.install();
    await createAccount(page, 'update-minute@example.com');
    await openSignedInAppWithServiceWorker(page);

    await publishNewServiceWorkerBuild(webDirectory);
    await page.clock.runFor(60_000);

    await expect(page.getByTestId('update-bar')).toHaveText(
      'A new version of Run My Day is ready. Click Here to Update'
    );
  });
});
