import { fillSignIn } from './_fixtures/account';
import {
  createAccount,
  JOIN_SERVICE_WORKER_UPDATE,
  openAppWithServiceWorker,
  READ_WAITING_WORKER,
  stubLowestSupportedVersion,
  stubResponsesWithoutVersionHeader,
} from './_fixtures/service-worker';
import { expect, test } from './_fixtures/test-with-server';
import { publishNewServiceWorkerBuild, removeServiceWorkerBuild } from './_fixtures/web-build';

test.use({ isWebBuildCopied: true });

test.describe('unsupported build message', () => {
  test('replaces the app for an old build', async ({ page, context }) => {
    await createAccount(page, 'old-build@example.com');
    await stubLowestSupportedVersion(context, '9999.0.0');
    await openAppWithServiceWorker(page);

    await expect(page.getByRole('heading', { name: 'Run My Day needs an update' })).toBeVisible();
    await expect(page.getByText('Reload to get the new version.', { exact: false })).toBeVisible();
    await expect(page.getByRole('tablist', { name: 'Areas' })).toBeHidden();
  });

  test('shows the app without the version header', async ({ page, context }) => {
    await createAccount(page, 'no-version-header@example.com');
    await stubResponsesWithoutVersionHeader(context);
    await openAppWithServiceWorker(page);

    await expect(page.getByRole('tablist', { name: 'Areas' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Run My Day needs an update' })).toBeHidden();
  });

  test('replaces the response check error for an old build', async ({ page, context }) => {
    await createAccount(page, 'old-build-check-error@example.com');
    await context.route('**/rpc/health', route =>
      route.fulfill({
        json: { json: { status: 'ok', version: 7 } },
        headers: { 'x-lowest-supported-contract-version': '9999.0.0' },
      })
    );

    await page.goto('/settings');

    await expect(page.getByRole('heading', { name: 'Run My Day needs an update' })).toBeVisible();
    await expect(page.getByRole('tablist', { name: 'Areas' })).toBeHidden();
  });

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

  test.describe('with a signed-in user in system dark mode', () => {
    test('shows the message in dark colors', async ({ page, context }) => {
      await page.emulateMedia({ colorScheme: 'dark' });
      await createAccount(page, 'old-build-dark@example.com');

      await stubLowestSupportedVersion(context, '9999.0.0');
      await page.reload();

      await expect(page.getByRole('heading', { name: 'Run My Day needs an update' })).toBeVisible();
      const message = page.getByTestId('unsupported-build-message');
      await expect(message).toHaveCSS('background-color', 'rgb(34, 33, 30)');
    });
  });

  test.describe('without a signed-in user in system dark mode', () => {
    test('shows the message in dark colors', async ({ page, context }) => {
      await page.emulateMedia({ colorScheme: 'dark' });
      await stubLowestSupportedVersion(context, '9999.0.0', ['**/api/auth/sign-in/**']);
      await page.goto('/sign-in');

      await fillSignIn(page, {
        name: 'Ada',
        email: 'old-build-dark-user@example.com',
        password: 'a-long-test-password',
      });
      await page.getByRole('button', { name: 'Sign in' }).click();

      await expect(page.getByRole('heading', { name: 'Run My Day needs an update' })).toBeVisible();
      const message = page.getByTestId('unsupported-build-message');
      await expect(message).toHaveCSS('background-color', 'rgb(34, 33, 30)');
    });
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

  test('shows the message after a failed Reload', async ({ page, context, webDirectory }) => {
    await createAccount(page, 'old-build-failed-reload@example.com');
    await stubLowestSupportedVersion(context, '9999.0.0');
    await openAppWithServiceWorker(page);
    await expect(page.getByRole('heading', { name: 'Run My Day needs an update' })).toBeVisible();

    await removeServiceWorkerBuild(webDirectory);
    await page.evaluate('window.isPageKept = true');
    await page.getByRole('button', { name: 'Reload' }).click();

    expect(await page.evaluate(JOIN_SERVICE_WORKER_UPDATE)).toBe('failed');
    await expect(page.getByRole('heading', { name: 'Run My Day needs an update' })).toBeVisible();
    expect(await page.evaluate('window.isPageKept')).toBe(true);
  });
});
