import { createAccount } from './_fixtures/account';
import {
  openAppWithServiceWorker,
  READ_WAITING_WORKER,
  stubLowestSupportedVersion,
} from './_fixtures/service-worker';
import { expect, test } from './_fixtures/test-with-server';
import { publishNewServiceWorkerBuild } from './_fixtures/web-build';

test.use({ isWebBuildCopied: true });

test.describe('unsupported build message', () => {
  test('reloads into the new build', async ({ page, context, webDirectory }) => {
    await createAccount(page, 'old-build-reload@example.com');
    await stubLowestSupportedVersion(context, '9999.0.0');
    await openAppWithServiceWorker(page);
    await expect(page.getByRole('heading', { name: 'Run My Day needs an update' })).toBeVisible();
    await context.unrouteAll({ behavior: 'ignoreErrors' });

    await publishNewServiceWorkerBuild(webDirectory);
    const pageReloaded = page.waitForEvent('load');
    await page.getByRole('button', { name: 'Reload' }).click();
    await pageReloaded;

    await expect(page.getByRole('tablist', { name: 'Areas' })).toBeVisible();
    expect(await page.evaluate(READ_WAITING_WORKER)).toBe(false);
  });
});
