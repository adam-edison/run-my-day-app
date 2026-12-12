import { fillNewAccount } from './_fixtures/account';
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

    await page.getByRole('button', { name: 'Back to tasks' }).click();
    await page
      .getByRole('tablist', { name: 'Areas' })
      .getByRole('tab', { name: 'Progress' })
      .click();

    await expect(page.getByRole('heading', { name: 'History' })).toBeVisible();
    const rename = page.getByRole('listitem').filter({ hasText: 'Renamed from Pay rent' });
    const add = page.getByRole('listitem').filter({ hasText: 'Added' });

    await expect(rename).toContainText('Pay December rent');
    await expect(add).toContainText('Pay rent');
  });
});
