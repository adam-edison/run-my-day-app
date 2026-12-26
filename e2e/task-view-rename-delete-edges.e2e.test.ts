import { createAccount } from './_fixtures/account';
import { createTaskView } from './_fixtures/task-views';
import { addReadyTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('renaming and deleting task views by keyboard', () => {
  test('moves the focus into the rename window, and back to the view title after a cancelled rename and a deletion', async ({
    page,
  }) => {
    const viewTitle = page.getByRole('button', { name: /^View, / });
    const renameDialog = page.getByRole('dialog', { name: 'Rename view' });
    const deleteDialog = page.getByRole('dialog', { name: 'Delete this view?' });
    const moreForReading = page.getByRole('button', { name: 'More for Reading' });
    await createAccount(page, 'task-view-rename-delete-edges@example.com');
    await addReadyTask(page, 'Buy milk');
    await createTaskView(page, 'Reading', { type: 'group', match: 'all', conditions: [] });
    await page.reload();

    await viewTitle.focus();
    await page.keyboard.press('Enter');
    await moreForReading.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(renameDialog.getByLabel('Name')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(renameDialog).toBeHidden();
    await expect(viewTitle).toBeFocused();

    await page.keyboard.press('Enter');
    await moreForReading.click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await deleteDialog.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(deleteDialog).toBeHidden();
    await expect(viewTitle).toBeFocused();
  });
});
