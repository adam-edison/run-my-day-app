import { fillNewAccount } from './_fixtures/account';
import { historyRow } from './_fixtures/history';
import { expect, test } from './_fixtures/test-with-server';

test.describe('History', () => {
  test('renames a task, opens History under Progress, and finds the rename and the add', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'history@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByLabel('Task title').fill('Pay rent');
    await page.getByLabel('Task title').press('Enter');
    await page.getByRole('link', { name: 'Pay rent', exact: true }).click();

    const title = page.getByRole('form', { name: 'Edit task' }).getByLabel('Title');
    await title.fill('Pay December rent');

    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.getByRole('button', { name: 'Back' }).click();
    await page
      .getByRole('tablist', { name: 'Areas' })
      .getByRole('tab', { name: 'Progress' })
      .click();

    await expect(page.getByLabel('Search history')).toBeVisible();
    const rename = historyRow(page, { title: 'Pay December rent', change: 'Edited' });
    const add = historyRow(page, { title: 'Pay rent', change: 'Added' });

    await expect(rename).toBeVisible();
    await expect(add).toBeVisible();
  });
});
