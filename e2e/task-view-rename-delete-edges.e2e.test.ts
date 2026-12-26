import { fillNewAccount, fillSignIn } from './_fixtures/account';
import {
  createTaskView,
  deleteTaskViewElsewhere,
  listTaskViewNames,
  renameTaskViewElsewhere,
} from './_fixtures/task-views';
import { expect, test } from './_fixtures/test-with-server';
import { addReadyTask } from './_fixtures/tasks';
import { closeSheet, openFilters } from './_fixtures/task-view-tools';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('renaming and deleting task views at the edges', () => {
  test('renames by keyboard, keeps the typed name and the dialogs open when the server fails, and keeps the typed name through an expired session', async ({
    page,
    context,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-view-rename-delete-edges@example.com',
      password: 'a-long-test-password',
    };
    const emptyFilter = { type: 'group', match: 'all', conditions: [] };
    const viewTitle = page.getByRole('button', { name: /^View, / });
    const views = page.getByRole('dialog', { name: 'Choose a view' }).getByLabel('Views', {
      exact: true,
    });
    const renameDialog = page.getByRole('dialog', { name: 'Rename view' });
    const nameField = renameDialog.getByLabel('Name');
    const deleteDialog = page.getByRole('dialog', { name: 'Delete this view?' });
    const moreForReading = views.getByRole('button', { name: 'More for Reading' });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await addReadyTask(page, 'Buy milk');
    await expect(viewTitle).toBeVisible();
    await createTaskView(page, 'Errands', emptyFilter);
    await createTaskView(page, 'Reading', emptyFilter);
    await page.reload();
    await expect(page.getByRole('link', { name: 'Buy milk', exact: true })).toBeVisible();

    await viewTitle.focus();
    await page.keyboard.press('Enter');
    await moreForReading.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(nameField).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(renameDialog).toBeHidden();
    await expect(viewTitle).toBeFocused();

    await page.route('**/rpc/taskViews/rename', route => route.fulfill({ status: 503, body: '' }));
    await viewTitle.click();
    await moreForReading.click();
    await page.getByRole('menuitem', { name: 'Rename' }).click();
    await nameField.fill('Books');
    await renameDialog.getByRole('button', { name: 'Save' }).click();
    await expect(
      renameDialog.getByText('Your view could not be renamed. Try again.')
    ).toBeVisible();
    await expect(nameField).toHaveValue('Books');
    await page.unroute('**/rpc/taskViews/rename');
    await renameDialog.getByRole('button', { name: 'Save' }).click();
    await expect(renameDialog).toBeHidden();
    await viewTitle.click();
    await expect(views.getByRole('button', { name: 'Books', exact: true })).toBeVisible();

    await page.route('**/rpc/taskViews/delete', route => route.fulfill({ status: 503, body: '' }));
    await views.getByRole('button', { name: 'More for Books' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await deleteDialog.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(
      deleteDialog.getByText('Your view could not be deleted. Try again.')
    ).toBeVisible();
    await page.unroute('**/rpc/taskViews/delete');
    await deleteDialog.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(deleteDialog).toBeHidden();
    await expect(viewTitle).toBeFocused();
    await viewTitle.click();
    await expect(views.getByRole('button', { name: 'Books', exact: true })).toBeHidden();

    await views.getByRole('button', { name: 'More for Errands' }).click();
    await page.getByRole('menuitem', { name: 'Rename' }).click();
    await nameField.fill('Shopping');
    await context.clearCookies();
    await renameDialog.getByRole('button', { name: 'Save' }).click();
    await expect(page).toHaveURL('/sign-in');
    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(nameField).toHaveValue('Shopping');
    await renameDialog.getByRole('button', { name: 'Save' }).click();
    await expect(renameDialog).toBeHidden();
    expect(await listTaskViewNames(page)).toEqual(['Shopping']);
  });

  test('follows a rename and a deletion from another device, and keeps an unsaved filter of the deleted open view', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-view-changed-elsewhere@example.com',
      password: 'a-long-test-password',
    };
    const emptyFilter = { type: 'group', match: 'all', conditions: [] };
    const viewTitle = page.getByRole('button', { name: /^View, / });
    const views = page.getByRole('dialog', { name: 'Choose a view' }).getByLabel('Views', {
      exact: true,
    });
    const filters = page.getByLabel('Filters', { exact: true });
    const taskLinks = page.getByLabel('Tasks', { exact: true }).getByRole('link');
    const saveDialog = page.getByRole('dialog', { name: 'Save view' });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    for (const title of ['Buy milk', 'Pay rent']) {
      await addReadyTask(page, title);
      await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
    }
    const errandsId = await createTaskView(page, 'Errands', emptyFilter);
    const readingId = await createTaskView(page, 'Reading', emptyFilter);
    await page.reload();

    await viewTitle.click();
    await views.getByRole('button', { name: 'Errands', exact: true }).click();
    await renameTaskViewElsewhere(page, readingId, 'Books');
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect(viewTitle).toHaveAccessibleName('View, Errands, 2 tasks');
    await viewTitle.click();
    await expect(views.getByRole('button', { name: 'Books', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');

    await openFilters(page);
    await filters.getByRole('button', { name: 'Add filter' }).click();
    await deleteTaskViewElsewhere(page, errandsId);
    await filters.getByLabel('Value').fill('milk');

    await expect(viewTitle).toHaveAccessibleName('View, All tasks, 1 task');
    await expect(filters.getByLabel('Value')).toHaveValue('milk');
    await closeSheet(page);
    await expect(page.getByText('This view was deleted on another device.')).toBeVisible();
    await expect(taskLinks).toHaveText([/^Buy milk/]);

    await page.getByRole('button', { name: 'Save view' }).click();
    await saveDialog.getByLabel('Name').fill('Milk run');
    await saveDialog.getByRole('button', { name: 'Save' }).click();
    await expect(saveDialog).toBeHidden();
    await expect(viewTitle).toHaveAccessibleName('View, Milk run, 1 task');
    await expect(page.getByText('This view was deleted on another device.')).toBeHidden();

    await deleteTaskViewElsewhere(page, readingId);
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect(viewTitle).toHaveAccessibleName('View, Milk run, 1 task');
    await viewTitle.click();
    await expect(views.getByRole('button', { name: 'Books', exact: true })).toBeHidden();
    await page.reload();
    await viewTitle.click();
    await views.getByRole('button', { name: 'Milk run', exact: true }).click();
    await expect(taskLinks).toHaveText([/^Buy milk/]);
  });
});
