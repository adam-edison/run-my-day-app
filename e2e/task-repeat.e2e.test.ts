import { fillNewAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.use({ timezoneId: 'America/New_York' });

test.describe('task repeats', () => {
  test('creates a weekly task, completes it, and finds its next due date a week later', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'weekly@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Take out recycling');

    await page.getByLabel('Task title').press('Enter');

    await page.getByRole('link', { name: 'Take out recycling', exact: true }).click();

    await page.getByLabel('Due date').fill('2099-01-15');
    await page.getByRole('button', { name: 'Repeats, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Weekly' }).click();
    await page.getByRole('button', { name: 'Save', exact: true }).click();

    const task = page.getByRole('listitem').filter({ hasText: 'Take out recycling' });

    await expect(task).toContainText('due 15 Jan 2099');
    await expect(task.getByLabel('Repeats Weekly · by due date')).toBeVisible();

    await task.getByRole('link', { name: 'Take out recycling', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Mark Take out recycling done' }).click();
    await page.getByRole('button', { name: 'Mark done' }).click();

    await expect(page.getByRole('textbox', { name: 'Due date' })).toHaveValue('2099-01-22');
    await expect(page.getByRole('radio', { name: 'Ready' })).toBeChecked();
    await expect(
      page.getByRole('checkbox', { name: 'Mark Take out recycling done' })
    ).not.toBeChecked();

    await page.getByRole('button', { name: 'Back to tasks' }).click();

    await expect(task).toContainText('due 22 Jan 2099');

    await page.reload();

    await expect(task).toContainText('due 22 Jan 2099');
    await expect(task).toContainText('Ready');
  });

  test('sets owe all on a monthly task and finds it after a reload', async ({ page }) => {
    const account = { name: 'Ada', email: 'owe-all@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Pay rent');

    await page.getByLabel('Task title').press('Enter');

    await page.getByRole('link', { name: 'Pay rent', exact: true }).click();

    await page.getByLabel('Due date').fill('2099-01-01');
    await page.getByRole('button', { name: 'Repeats, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Monthly' }).click();
    await page.getByRole('button', { name: 'If missed, Stay overdue' }).click();
    await page.getByRole('radio', { name: 'Owe all' }).click();
    await page.getByRole('button', { name: 'Save', exact: true }).click();

    const task = page.getByRole('listitem').filter({ hasText: 'Pay rent' });

    await expect(task.getByLabel('Repeats Monthly · by due date')).toBeVisible();

    await page.reload();
    await task.getByRole('link', { name: 'Pay rent', exact: true }).click();

    await expect(page.getByRole('button', { name: 'If missed, Owe all' })).toBeVisible();
  });
});
