import { createAccount } from './_fixtures/account';
import { isInsideScreen } from './_fixtures/boxes';
import { readTaskViewsLayout } from './_fixtures/task-view-layout';
import { createTaskView } from './_fixtures/task-views';
import { addReadyTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('renaming and deleting task views', () => {
  test('fits a view with a name of 200 letters, its menu, and the rename and delete windows on a phone', async ({
    page,
  }) => {
    const longName = 'A'.repeat(200);
    const viewTitle = page.getByRole('button', { name: /^View, / });
    const views = page
      .getByRole('dialog', { name: 'Choose a view' })
      .getByLabel('Views', { exact: true });
    const viewMenu = views.getByRole('button', { name: /^More for / });
    const renameDialog = page.getByRole('dialog', { name: 'Rename view' });
    const deleteDialog = page.getByRole('dialog', { name: 'Delete this view?' });
    await createAccount(page, 'task-view-rename-delete@example.com');
    await addReadyTask(page, 'Buy milk');
    await createTaskView(page, longName, { type: 'group', match: 'all', conditions: [] });
    await page.reload();

    await viewTitle.click();
    await expect
      .poll(() =>
        readTaskViewsLayout(page, {
          parts: [views.getByRole('button', { name: longName, exact: true }), viewMenu],
          list: views,
          rows: views.getByRole('button').filter({ hasText: /\S/ }),
        })
      )
      .toEqual({
        arePartsOnScreen: true,
        isPageInsideScreenWidth: true,
        arePartsApart: true,
        isEachViewRowOnOneLine: true,
        areViewRowsApart: true,
        areViewRowsInsideTheList: true,
      });
    await viewMenu.click();
    await expect.poll(() => isInsideScreen(page, page.getByRole('menu'))).toBe(true);
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await expect.poll(() => isInsideScreen(page, deleteDialog)).toBe(true);
    await deleteDialog.getByRole('button', { name: 'Cancel' }).click();
    await viewTitle.click();
    await viewMenu.click();
    await page.getByRole('menuitem', { name: 'Rename' }).click();
    await renameDialog.getByLabel('Name').fill('');
    await renameDialog.getByRole('button', { name: 'Save' }).click();
    await expect(renameDialog.getByText('Enter a name.')).toBeVisible();
    await expect.poll(() => isInsideScreen(page, renameDialog)).toBe(true);
  });
});
