import { typeDueDate } from './_fixtures/due';
import { createAccount } from './_fixtures/account';
import { openSignedInAppWithServiceWorker } from './_fixtures/service-worker';
import { readServerTasks } from './_fixtures/offline';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('offline tasks', () => {
  test('edits a task offline after a reload and finds the edit on the server once back online', async ({
    page,
    context,
  }) => {
    await createAccount(page, 'offline-edit@example.com');
    await page.getByLabel('Task title').fill('Call the bank');
    await page.getByLabel('Task title').press('Enter');
    await expect(page.getByRole('link', { name: 'Call the bank', exact: true })).toBeVisible();
    await openSignedInAppWithServiceWorker(page);
    await page.reload();
    await expect(page.getByRole('link', { name: 'Call the bank', exact: true })).toBeVisible();

    await context.setOffline(true);
    await page.reload();

    await expect(page.getByRole('link', { name: 'Call the bank', exact: true })).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'Offline' })).toBeVisible();

    await page.getByRole('link', { name: 'Call the bank', exact: true }).click();
    const title = page.getByRole('form', { name: 'Edit task' }).getByLabel('Title');
    await title.fill('Call the bank about the card');
    await typeDueDate(page, '2099-01-15');
    await expect(
      page.getByText('Saved on this device. Your changes will be sent when the app is back online.')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Back' }).click();

    const row = page.getByRole('listitem').filter({ hasText: 'Call the bank about the card' });
    await expect(row).toContainText('Jan 15 2099');

    await context.setOffline(false);

    await expect(page.getByRole('status').filter({ hasText: 'Offline' })).toBeHidden();
    await expect(() => readServerTasks(page)).toPass();
    await expect
      .poll(async () => (await readServerTasks(page)).map(({ title, due }) => ({ title, due })))
      .toEqual([
        {
          title: 'Call the bank about the card',
          due: { date: '2099-01-15', time: null, isOptional: false },
        },
      ]);
  });
});
