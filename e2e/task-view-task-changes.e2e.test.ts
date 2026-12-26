import { fillNewAccount } from './_fixtures/account';
import { completeAllSteps, openPlan } from './_fixtures/tasks';
import { createTaskView } from './_fixtures/task-views';
import { expect, test } from './_fixtures/test-with-server';
import { addReadyTask } from './_fixtures/tasks';
import { chooseView } from './_fixtures/task-view-tools';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

test.describe('task view after tasks change', () => {
  test('keeps "Replies" chosen while its tasks are renamed, archived, and marked done, and after going back from a task', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-view-task-changes@example.com',
      password: 'a-long-test-password',
    };
    const taskLinks = page.getByLabel('Tasks', { exact: true }).getByRole('link');

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    for (const title of ['Reply to boss', 'Reply to Sam', 'Reply to Ann', 'Pay rent']) {
      await addReadyTask(page, title);
      await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
    }
    await createTaskView(page, 'Replies', {
      type: 'group',
      match: 'all',
      conditions: [{ type: 'condition', property: 'title', operator: 'contains', value: 'reply' }],
    });
    await page.reload();
    await chooseView(page, 'Replies');
    await expect(taskLinks).toHaveText([/^Reply to boss/, /^Reply to Sam/, /^Reply to Ann/]);

    await page.getByRole('link', { name: 'Reply to boss', exact: true }).click();
    await page.getByLabel('Title', { exact: true }).fill('Pay the boss back');
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).click();

    await expect(page.getByRole('button', { name: 'View, Replies, 2 tasks' })).toBeVisible();
    await expect(taskLinks).toHaveText([/^Reply to Sam/, /^Reply to Ann/]);

    await page.getByRole('link', { name: 'Reply to Sam', exact: true }).click();
    await chooseInEditorMenu(page, 'Archive task');
    await page.getByRole('button', { name: 'Archive', exact: true }).click();
    await expect(page.getByText('Archived, read-only')).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).click();

    await expect(page.getByRole('button', { name: 'View, Replies, 1 task' })).toBeVisible();
    await expect(taskLinks).toHaveText([/^Reply to Ann/]);

    await page.getByRole('link', { name: 'Reply to Ann', exact: true }).click();
    await completeAllSteps(page, 'Ready');
    await expect(page.getByText('Done, read-only')).toBeVisible();
    await page.goBack();

    await expect(page.getByRole('button', { name: 'View, Replies, 1 task' })).toBeVisible();
    await expect(taskLinks).toHaveText([/^Reply to Ann/]);
    await expect(
      page
        .getByRole('listitem')
        .filter({ hasText: 'Reply to Ann' })
        .getByRole('img', { name: 'Done' })
    ).toBeVisible();
  });
});
