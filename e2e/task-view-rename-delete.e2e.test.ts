import { fillNewAccount } from './_fixtures/account';
import { isInsideScreen } from './_fixtures/boxes';
import { readTaskViewsLayout } from './_fixtures/task-view-layout';
import { createTaskView, listTaskViewNames } from './_fixtures/task-views';
import { expect, test } from './_fixtures/test-with-server';
import { closeSheet, openSorts } from './_fixtures/task-view-tools';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('renaming and deleting task views', () => {
  test('renames and deletes views from the picker on a phone, keeps the open view when another view changes, drops an unsaved sort with the open view, and fits a long name, the menu, and both dialogs', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-view-rename-delete@example.com',
      password: 'a-long-test-password',
    };
    const emptyFilter = { type: 'group', match: 'all', conditions: [] };
    const viewTitle = page.getByRole('button', { name: /^View, / });
    const picker = page.getByRole('dialog', { name: 'Choose a view' });
    const views = picker.getByLabel('Views', { exact: true });
    const viewRows = views.getByRole('button').filter({ hasText: /\S/ });
    const renameDialog = page.getByRole('dialog', { name: 'Rename view' });
    const nameField = renameDialog.getByLabel('Name');
    const deleteDialog = page.getByRole('dialog', { name: 'Delete this view?' });
    const sorts = page.getByLabel('Sorts', { exact: true });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(viewTitle).toBeVisible();
    for (const name of ['Errands', 'Reading', 'Chores']) {
      await createTaskView(page, name, emptyFilter);
    }
    await page.reload();
    await viewTitle.click();
    await expect(viewRows).toHaveText([
      'All tasks0',
      'Inbox0',
      'Archived0',
      'Errands0',
      'Reading0',
      'Chores0',
    ]);

    await views.getByRole('button', { name: 'Errands', exact: true }).click();
    await expect(viewTitle).toHaveAccessibleName('View, Errands, 0 tasks');

    await viewTitle.click();
    await views.getByRole('button', { name: 'More for Reading' }).click();
    await expect(page.getByRole('menuitem')).toHaveText(['Rename', 'Delete']);

    await page.getByRole('menuitem', { name: 'Rename' }).click();
    await expect(picker).toBeHidden();
    await expect(nameField).toHaveValue('Reading');
    await expect(nameField).toBeFocused();

    await nameField.fill('');
    await renameDialog.getByRole('button', { name: 'Save' }).click();
    await expect(renameDialog.getByText('Enter a name.')).toBeVisible();

    await nameField.fill('Books to read');
    await nameField.press('Enter');
    await expect(renameDialog).toBeHidden();
    await expect(viewTitle).toHaveAccessibleName('View, Errands, 0 tasks');
    await viewTitle.click();
    await expect(viewRows).toHaveText([
      'All tasks0',
      'Inbox0',
      'Archived0',
      'Errands0',
      'Books to read0',
      'Chores0',
    ]);

    await views.getByRole('button', { name: 'More for Errands' }).click();
    await page.getByRole('menuitem', { name: 'Rename' }).click();
    await nameField.fill('Chores');
    await renameDialog.getByRole('button', { name: 'Save' }).click();
    await expect(renameDialog).toBeHidden();
    await expect(viewTitle).toHaveAccessibleName('View, Chores, 0 tasks');

    await page.reload();
    await viewTitle.click();
    await expect(viewRows).toHaveText([
      'All tasks0',
      'Inbox0',
      'Archived0',
      'Chores0',
      'Books to read0',
      'Chores0',
    ]);

    await views.getByRole('button', { name: 'More for Books to read' }).click();
    await page.getByRole('menuitem', { name: 'Rename' }).click();
    await nameField.fill('Novels');
    await renameDialog.getByRole('button', { name: 'Close' }).click();
    await expect(renameDialog).toBeHidden();
    await viewTitle.click();
    await expect(views.getByRole('button', { name: 'Books to read', exact: true })).toBeVisible();

    await views.getByRole('button', { name: 'More for Books to read' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await deleteDialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(deleteDialog).toBeHidden();
    await viewTitle.click();
    await expect(views.getByRole('button', { name: 'Books to read', exact: true })).toBeVisible();

    await views.getByRole('button', { name: 'Chores', exact: true }).first().click();
    await viewTitle.click();
    await views.getByRole('button', { name: 'More for Books to read' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await deleteDialog.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(deleteDialog).toBeHidden();
    await expect(viewTitle).toHaveAccessibleName('View, Chores, 0 tasks');
    expect(await listTaskViewNames(page)).toEqual(['Chores', 'Chores']);

    await openSorts(page);
    await sorts.getByRole('button', { name: 'Add sort' }).click();
    await closeSheet(page);
    await viewTitle.click();
    await views.getByRole('button', { name: 'More for Chores' }).first().click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await deleteDialog.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(deleteDialog).toBeHidden();
    await expect(viewTitle).toHaveAccessibleName('View, All tasks, 0 tasks');
    await expect(page.getByRole('button', { name: 'Save view' })).toBeHidden();
    await openSorts(page);
    await expect(sorts.getByText('Sorted by date created.')).toBeVisible();
    await page.reload();
    expect(await listTaskViewNames(page)).toEqual(['Chores']);

    await viewTitle.click();
    await views.getByRole('button', { name: 'More for Chores' }).click();
    await page.getByRole('menuitem', { name: 'Rename' }).click();
    await nameField.fill('A'.repeat(200));
    await renameDialog.getByRole('button', { name: 'Save' }).click();
    await expect(renameDialog).toBeHidden();

    await viewTitle.click();
    await expect
      .poll(() =>
        readTaskViewsLayout(page, {
          parts: [
            views.getByRole('button', { name: 'A'.repeat(200), exact: true }),
            views.getByRole('button', { name: /^More for / }),
          ],
          list: views,
          rows: viewRows,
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
    await views.getByRole('button', { name: /^More for / }).click();
    await expect.poll(() => isInsideScreen(page, page.getByRole('menu'))).toBe(true);
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await expect.poll(() => isInsideScreen(page, deleteDialog)).toBe(true);
    await deleteDialog.getByRole('button', { name: 'Cancel' }).click();
    await viewTitle.click();
    await views.getByRole('button', { name: /^More for / }).click();
    await page.getByRole('menuitem', { name: 'Rename' }).click();
    await nameField.fill('');
    await renameDialog.getByRole('button', { name: 'Save' }).click();
    await expect(renameDialog.getByText('Enter a name.')).toBeVisible();
    await expect.poll(() => isInsideScreen(page, renameDialog)).toBe(true);
  });
});
