import { chooseFromAccountMenu, fillNewAccount } from './_fixtures/account';
import { saveThemeScreenshots, screenSizes } from './_fixtures/screenshots';
import { typeDueDate, typeDueTime } from './_fixtures/due';
import { expect, test } from './_fixtures/test-with-server';

test.use({ timezoneId: 'America/New_York' });

test.describe('design screenshots', () => {
  test('follows the device theme on the sign-in card', async ({ page }) => {
    await page.goto('/sign-in');
    const signInCard = page.getByRole('form', { name: 'Sign in' });

    await page.emulateMedia({ colorScheme: 'light' });

    await expect(signInCard).toHaveCSS('background-color', 'rgb(255, 253, 248)');

    await page.emulateMedia({ colorScheme: 'dark' });

    await expect(signInCard).toHaveCSS('background-color', 'rgb(57, 56, 52)');
  });

  test('saves the sign-in and create-account screens in both themes at both sizes', async ({
    page,
  }, testInfo) => {
    for (const size of screenSizes) {
      await page.setViewportSize(size);

      await page.goto('/sign-in');
      await expect(page.getByRole('form', { name: 'Sign in' })).toBeVisible();
      await saveThemeScreenshots(page, testInfo, `sign-in-${size.name}`);

      await page.goto('/create-account');
      await expect(page.getByRole('form', { name: 'Create an account' })).toBeVisible();
      await saveThemeScreenshots(page, testInfo, `create-account-${size.name}`);
    }
  });

  test('saves the task list, the task editor, and the delete confirmation in both themes at both sizes', async ({
    page,
  }, testInfo) => {
    const account = { name: 'Ada', email: 'design@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();

    for (const title of ['Water the plants', 'Book car service']) {
      await page.getByLabel('Task title').fill(title);
      await page.getByLabel('Task title').press('Enter');
      await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
    }

    await page.getByRole('link', { name: 'Book car service', exact: true }).click();
    await typeDueDate(page, '2099-01-15');
    await typeDueTime(page, '17:00');
    await page.getByRole('button', { name: 'Back to tasks' }).click();
    await expect(page.getByText('due 15 Jan 2099 17:00')).toBeVisible();

    for (const size of screenSizes) {
      await page.setViewportSize(size);

      await page.goto('/');
      await expect(page.getByRole('list', { name: 'Tasks' })).toBeVisible();
      await saveThemeScreenshots(page, testInfo, `tasks-${size.name}`);

      await page.getByRole('link', { name: 'Water the plants', exact: true }).click();
      await expect(page.getByRole('form', { name: 'Edit task' })).toBeVisible();
      await saveThemeScreenshots(page, testInfo, `task-editor-${size.name}`);

      await page.getByRole('button', { name: 'Delete task' }).click();
      await expect(page.getByText('Delete this task?')).toBeVisible();
      await saveThemeScreenshots(page, testInfo, `delete-confirmation-${size.name}`);

      await page.getByRole('button', { name: 'Cancel', exact: true }).click();
      await expect(page.getByText('Delete this task?')).toBeHidden();
    }
  });

  test('saves the settings screen in both themes at both sizes', async ({ page }, testInfo) => {
    const account = {
      name: 'Ada',
      email: 'settings-design@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await chooseFromAccountMenu(page, 'Settings');

    for (const size of screenSizes) {
      await page.setViewportSize(size);

      await expect(page.getByRole('button', { name: 'Day starts at' })).toBeVisible();
      await saveThemeScreenshots(page, testInfo, `settings-${size.name}`);
    }
  });
});
