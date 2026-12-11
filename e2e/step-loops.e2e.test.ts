import { fillNewAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.describe('step loops', () => {
  test('loops a step 3 times, sees the task estimate tripled, and finds the loops after reloading', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'loops@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Push-ups');

    await page.getByLabel('Task title').press('Enter');

    await page.getByRole('link', { name: 'Push-ups', exact: true }).click();

    await expect(page.getByText('1 step · 5 min')).toBeVisible();

    await page.getByRole('button', { name: 'Change the loop count of Push-ups, 1 loop' }).click();
    await page.keyboard.type('3');

    await expect(page.getByLabel('Loops', { exact: true })).toHaveValue('3');

    await page.keyboard.press('Enter');

    await expect(page.getByText('1 step · 15 min')).toBeVisible();

    await page.getByRole('button', { name: 'Save', exact: true }).click();

    const task = page.getByRole('listitem').filter({ hasText: 'Push-ups' });

    await expect(task).toContainText('15 min');

    await page.reload();
    await task.getByRole('link', { name: 'Push-ups', exact: true }).click();

    await expect(
      page.getByRole('button', { name: 'Change the loop count of Push-ups, 3 loops' })
    ).toBeVisible();
    await expect(page.getByText('1 step · 15 min')).toBeVisible();
  });
});
