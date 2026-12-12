import { fillNewAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.describe('step groups', () => {
  test('groups two steps, loops the group 3 times, and finds the group after reloading', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'groups@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Circuit');

    await page.getByLabel('Task title').press('Enter');

    await page.getByRole('link', { name: 'Circuit', exact: true }).click();
    await page.getByRole('button', { name: 'Add step' }).click();

    await expect(page.getByText('2 steps · 10 min')).toBeVisible();

    await page.getByRole('checkbox', { name: 'Select Circuit' }).click();
    await page.getByRole('checkbox', { name: 'Select Step 2' }).click();
    await page.getByRole('button', { name: 'Group 2 steps' }).click();
    await page.getByLabel('Group 1', { exact: true }).fill('Round');
    await page.getByRole('button', { name: 'Change the loop count of Round, 1 loop' }).click();
    await page.keyboard.type('3');
    await page.keyboard.press('Enter');

    await expect(page.getByText('2 steps · 30 min')).toBeVisible();

    await page.getByRole('button', { name: 'Save', exact: true }).click();

    const task = page.getByRole('listitem').filter({ hasText: 'Circuit' });

    await expect(task).toContainText('30 min');

    await page.reload();
    await task.getByRole('link', { name: 'Circuit', exact: true }).click();

    await expect(page.getByLabel('Group 1', { exact: true })).toHaveValue('Round');
    await expect(
      page.getByRole('button', { name: 'Change the loop count of Round, 3 loops' })
    ).toBeVisible();
    await expect(page.getByText('2 steps · 30 min')).toBeVisible();
  });
});
