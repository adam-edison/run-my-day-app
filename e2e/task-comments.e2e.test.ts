import { fillNewAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.describe('task comments', () => {
  test('adds two comments, edits one, deletes the other, and finds the result after reloading', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'comments@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Fix sink');

    await page.getByLabel('Task title').press('Enter');

    await page.getByRole('link', { name: 'Fix sink', exact: true }).click();

    await expect(page.getByText('No comments yet.')).toBeVisible();

    await page.getByLabel('New comment').fill('Called the plumber');
    await page.getByRole('button', { name: 'Add comment' }).click();

    await expect(page.getByLabel('New comment')).toHaveValue('');

    await page.getByLabel('New comment').fill('Wrong number');
    await page.getByRole('button', { name: 'Add comment' }).click();

    const comments = page.getByLabel('Comments', { exact: true });

    await expect(comments.getByRole('listitem')).toHaveText([/Wrong number/, /Called the plumber/]);

    await page.getByRole('button', { name: 'Edit comment “Called the plumber”' }).click();
    await page.getByLabel('Edit comment', { exact: true }).fill('Plumber comes Friday');
    await page.getByRole('button', { name: 'Save comment' }).click();

    await expect(comments.getByRole('listitem')).toHaveText([
      /Wrong number/,
      /Plumber comes Friday/,
    ]);

    await page.getByRole('button', { name: 'Delete comment “Wrong number”' }).click();

    await expect(page.getByText('Delete this comment?')).toBeVisible();

    await page.getByRole('button', { name: 'Delete', exact: true }).click();

    await expect(comments.getByRole('listitem')).toHaveText([/Plumber comes Friday/]);

    await page.reload();

    await expect(comments.getByRole('listitem')).toHaveText([/Plumber comes Friday/]);
  });
});
