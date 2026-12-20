import { createAccount, fillSignIn } from './_fixtures/account';
import { readServerTasks } from './_fixtures/offline';
import { openSignedInAppWithServiceWorker } from './_fixtures/service-worker';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('offline changes through an expired session', () => {
  test('keeps working on the device after the session expired, and sends every change after signing in again', async ({
    page,
    context,
  }) => {
    const field = page.getByLabel('Task title');
    const editorTitle = page.getByRole('form', { name: 'Edit task' }).getByLabel('Title');
    await createAccount(page, 'offline-expiry@example.com');
    await field.fill('Call the bank');
    await field.press('Enter');
    await expect
      .poll(async () => (await readServerTasks(page)).map(task => task.title))
      .toEqual(['Call the bank']);
    await openSignedInAppWithServiceWorker(page);
    await page.reload();
    await expect(page.getByRole('link', { name: 'Call the bank', exact: true })).toBeVisible();

    await context.setOffline(true);
    await context.clearCookies();
    await page.getByRole('link', { name: 'Call the bank', exact: true }).click();
    await editorTitle.fill('Call the bank today');
    await page.getByRole('button', { name: 'Back' }).click();
    await field.fill('Pay rent');
    await field.press('Enter');

    await expect(
      page.getByRole('link', { name: 'Call the bank today', exact: true })
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'Pay rent', exact: true })).toBeVisible();

    await context.setOffline(false);

    await expect(page).toHaveURL('/sign-in');

    await fillSignIn(page, {
      name: 'Ada',
      email: 'offline-expiry@example.com',
      password: 'a-long-test-password',
    });
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(
      page.getByRole('link', { name: 'Call the bank today', exact: true })
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'Pay rent', exact: true })).toBeVisible();
    await expect
      .poll(async () => (await readServerTasks(page)).map(task => task.title), { timeout: 15_000 })
      .toEqual(['Call the bank today', 'Pay rent']);
  });
});
