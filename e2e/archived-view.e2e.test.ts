import { fillNewAccount } from './_fixtures/account';
import { addReadyTask, chooseStatus, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

test.describe('Archived view', () => {
  test('archives a task, undoes and archives it again, finds it only in the Archived view, and brings it back by choosing Ready', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'archived-view@example.com',
      password: 'a-long-test-password',
    };
    const viewTitle = page.getByRole('button', { name: /^View, / });
    const views = page.getByLabel('Views', { exact: true });
    const viewRows = views.getByRole('button').filter({ hasText: /\S/ });
    const taskLinks = page.getByLabel('Tasks', { exact: true }).getByRole('link');
    const editor = page.getByRole('form', { name: 'Edit task' });
    const dialog = page.getByRole('dialog', { name: 'Archive this task?' });
    const back = page.getByRole('button', { name: 'Back to tasks', exact: true });
    const saved = page.getByText('All changes saved');

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await expect(page.getByText('No tasks yet.')).toBeVisible();
    await addReadyTask(page, 'Return library books');
    await expect(taskLinks).toHaveText([/^Return library books/]);

    await taskLinks.first().click();
    await chooseInEditorMenu(page, 'Archive task');
    await dialog.getByRole('button', { name: 'Archive', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(editor.getByRole('button', { name: 'Status, Archived' })).toBeVisible();
    await expect(page.getByText('Archived, read-only')).toBeVisible();

    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(editor.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(saved).toBeVisible();

    await chooseInEditorMenu(page, 'Archive task');
    await dialog.getByRole('button', { name: 'Archive', exact: true }).click();
    await expect(editor.getByRole('button', { name: 'Status, Archived' })).toBeVisible();
    await expect(page.getByText('Archived, read-only')).toBeVisible();
    await back.click();

    await expect(viewTitle).toHaveAccessibleName('View, All tasks, 0 tasks');
    await expect(taskLinks).toHaveCount(0);

    await viewTitle.click();
    await expect(page.getByLabel('Choose a view')).toBeVisible();
    await expect(viewRows).toHaveText(['All tasks0', 'Inbox0', 'Archived1']);
    await expect(views.getByRole('button', { name: 'More for Archived' })).toHaveCount(0);

    await views.getByRole('button', { name: 'Archived', exact: true }).click();
    await expect(viewTitle).toHaveAccessibleName('View, Archived, 1 task');
    await expect(taskLinks).toHaveText([/^Return library books/]);

    await taskLinks.first().click();
    await chooseStatus(page, 'Archived', 'Ready');
    await expect(editor.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(saved).toBeVisible();
    await back.click();

    await expect(viewTitle).toHaveAccessibleName('View, Archived, 0 tasks');
    await expect(taskLinks).toHaveCount(0);

    await viewTitle.click();
    await views.getByRole('button', { name: 'All tasks', exact: true }).click();
    await expect(viewTitle).toHaveAccessibleName('View, All tasks, 1 task');
    await expect(taskLinks).toHaveText([/^Return library books/]);
  });
});
