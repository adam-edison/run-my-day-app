import rootPackage from '../package.json' with { type: 'json' };
import { chooseFromAccountMenu, fillNewAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.describe('app navigation', () => {
  test('closes the account menu by clicking outside it, opens Settings with the server version, moves to Plan and its Tasks tab, opens a task, goes back, and reloads on the tab', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'navigation@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Water plants');

    await page.getByLabel('Task title').press('Enter');

    const tasksTab = page.getByRole('tab', { name: 'Tasks 1' });
    await expect(tasksTab).toHaveAttribute('aria-selected', 'true');

    await page.getByRole('button', { name: 'Account', exact: true }).click();
    const accountMenu = page.getByRole('dialog', { name: 'Account' });
    await expect(accountMenu).toBeVisible();

    await page.mouse.click(5, 5);

    await expect(accountMenu).toHaveCount(0);

    await chooseFromAccountMenu(page, 'Settings');

    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await expect(
      page.getByText(`The server is running version ${rootPackage.version}`)
    ).toBeVisible();
    await expect(page.getByRole('tablist', { name: 'Plan pages' })).toHaveCount(0);

    const areas = page.getByRole('tablist', { name: 'Areas' });
    await areas.getByRole('tab', { name: 'Plan' }).click();

    await tasksTab.click();

    await page.getByRole('link', { name: 'Water plants', exact: true }).click();

    await expect(page.getByRole('form', { name: 'Edit task' })).toBeVisible();

    await page.getByRole('button', { name: 'Back to tasks' }).click();

    await expect(page).toHaveURL('/tasks');

    await page.reload();

    await expect(tasksTab).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('link', { name: 'Water plants', exact: true })).toBeVisible();
  });
});
