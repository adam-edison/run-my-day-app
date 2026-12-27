import { fillNewAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';
import { openPlan } from './_fixtures/tasks';

test.describe('Capture', () => {
  test('adds a task with Capture from History and finds it on the Tasks page', async ({ page }) => {
    const account = { name: 'Ada', email: 'capture@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByRole('tab', { name: 'Progress' }).click();
    await expect(page.getByText('Nothing has happened yet.')).toBeVisible();

    await page.getByRole('button', { name: 'Quick capture a task' }).click();
    const dialog = page.getByRole('dialog', { name: 'Capture a task' });
    await dialog.getByLabel('Task title').fill('Call the dentist');
    await dialog.getByLabel('Task title').press('Enter');

    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL('/history');

    await page.getByRole('tab', { name: 'Plan' }).click();

    await expect(page.getByRole('link', { name: 'Call the dentist', exact: true })).toBeVisible();
  });

  test('shows a task captured on the Tasks page in the list without a reload', async ({ page }) => {
    const account = {
      name: 'Ada',
      email: 'capture-list@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await expect(page.getByText('No tasks yet.')).toBeVisible();

    await page.getByRole('button', { name: 'Quick capture a task' }).click();
    const dialog = page.getByRole('dialog', { name: 'Capture a task' });
    await dialog.getByLabel('Task title').fill('Book car service');
    await dialog.getByRole('button', { name: 'Add task' }).click();

    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Book car service', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'View, All tasks, 1 task' })).toBeVisible();
  });
});
