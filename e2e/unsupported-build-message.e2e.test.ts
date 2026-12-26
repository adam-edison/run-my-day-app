import { createAccount, fillSignIn } from './_fixtures/account';
import {
  openAppWithServiceWorker,
  READ_WAITING_WORKER,
  stubLowestSupportedVersion,
} from './_fixtures/service-worker';
import { expect, test } from './_fixtures/test-with-server';
import { publishNewServiceWorkerBuild } from './_fixtures/web-build';

test.use({ isWebBuildCopied: true });

test.describe('unsupported build message', () => {
  test('replaces the sign-in screen after a sign-in response', async ({ page, context }) => {
    await stubLowestSupportedVersion(context, '9999.0.0', ['**/api/auth/sign-in/**']);
    await page.goto('/sign-in');

    await fillSignIn(page, {
      name: 'Ada',
      email: 'old-build-user@example.com',
      password: 'a-long-test-password',
    });
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByRole('heading', { name: 'Run My Day needs an update' })).toBeVisible();
    await expect(page.getByRole('form', { name: 'Sign in' })).toBeHidden();
  });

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
