import { fillNewAccount } from './_fixtures/account';
import { addReadyTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('Capture', () => {
  test('adds a task with Capture from History and finds it on the Tasks page', async ({ page }) => {
    const account = { name: 'Ada', email: 'capture@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByRole('tab', { name: 'Progress' }).click();
    await expect(page.getByLabel('Search history')).toBeVisible();

    await page.getByRole('button', { name: 'Quick capture a task' }).click();
    const dialog = page.getByRole('dialog', { name: 'Capture a task' });
    await dialog.getByLabel('Task title').fill('Call the dentist');
    await dialog.getByLabel('Task title').press('Enter');

    await expect(dialog).toHaveCount(0);
    await expect(page.getByLabel('Search history')).toBeVisible();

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
    await expect(page.getByText('No tasks yet.')).toBeVisible();

    await page.getByRole('button', { name: 'Quick capture a task' }).click();
    const dialog = page.getByRole('dialog', { name: 'Capture a task' });
    await dialog.getByLabel('Task title').fill('Book car service');
    await dialog.getByRole('button', { name: 'Add task' }).click();

    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Book car service', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'View, All tasks, 1 task' })).toBeVisible();
  });

  test('opens Capture with the C key, but not while typing or while the account menu is open', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'capture-key@example.com',
      password: 'a-long-test-password',
    };

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await addReadyTask(page, 'Clean kitchen');
    await page.getByRole('button', { name: 'Search tasks' }).click();
    await page.keyboard.type('clean');

    await expect(page.getByRole('textbox', { name: 'Search tasks' })).toHaveValue('clean');
    await expect(page.getByRole('dialog', { name: 'Capture a task' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Close search' }).click();
    await page.getByRole('button', { name: 'Account' }).click();
    await expect(page.getByRole('menuitem', { name: 'Settings' })).toBeVisible();
    await page.keyboard.press('c');

    await expect(page.getByRole('dialog', { name: 'Capture a task' })).toHaveCount(0);

    await page.keyboard.press('Escape');
    await expect(page.getByRole('menuitem', { name: 'Settings' })).toHaveCount(0);
    await page.keyboard.press('c');
    const dialog = page.getByRole('dialog', { name: 'Capture a task' });

    await expect(dialog.getByLabel('Task title')).toBeFocused();
    await expect(dialog.getByLabel('Task title')).toHaveValue('');
  });
});
