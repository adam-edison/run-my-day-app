import { fillNewAccount, fillSignIn } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.describe('task list', () => {
  test('adds a task after signing back in and sees it after reloading', async ({ page }) => {
    const account = { name: 'Ada', email: 'tasks@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByRole('button', { name: 'Sign out' }).click();
    await fillSignIn(page, account);

    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(page.getByText('No tasks yet.')).toBeVisible();

    await page.getByLabel('Title (required)').fill('Call the dentist');

    await page.getByRole('button', { name: 'Add task' }).click();

    const task = page.getByRole('listitem').filter({ hasText: 'Call the dentist' });
    await expect(task).toBeVisible();

    await page.reload();

    await expect(task).toBeVisible();
  });
});
