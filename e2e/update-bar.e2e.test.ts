import { createAccount } from './_fixtures/account';
import {
  openSignedInAppWithServiceWorker,
  READ_WAITING_WORKER,
  waitForUpdateBar,
} from './_fixtures/service-worker';
import { expect, test } from './_fixtures/test-with-server';

test.use({ isWebBuildCopied: true });

test.describe('update bar', () => {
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
});
