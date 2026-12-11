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

  test('renames a task and removes it from the list after confirming deletion', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-editor@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page.getByText('No tasks yet.')).toBeVisible();

    await page.getByLabel('Title (required)').fill('Pay rent');

    await page.getByRole('button', { name: 'Add task' }).click();

    await page.getByRole('link', { name: 'Pay rent', exact: true }).click();

    const title = page.getByRole('form', { name: 'Edit task' }).getByLabel('Title (required)');

    await expect(title).toHaveValue('Pay rent');

    await title.fill('Pay December rent');

    await page.getByRole('button', { name: 'Save', exact: true }).click();

    const renamed = page.getByRole('link', { name: 'Pay December rent', exact: true });

    await expect(renamed).toBeVisible();
    await expect(page.getByRole('link', { name: 'Pay rent', exact: true })).toHaveCount(0);

    await renamed.click();

    await page.getByRole('button', { name: 'Delete task' }).click();

    await expect(page.getByText('Delete this task?')).toBeVisible();

    await page.getByRole('button', { name: 'Delete', exact: true }).click();

    await expect(page.getByText('No tasks yet.')).toBeVisible();
    await expect(renamed).toHaveCount(0);
  });
});
