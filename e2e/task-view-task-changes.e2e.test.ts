import { fillNewAccount } from './_fixtures/account';
import { chooseTaskView, createTaskView } from './_fixtures/task-views';
import { completeAllSteps } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { addReadyTask } from './_fixtures/tasks';

test.describe('task view after tasks change', () => {
  test('keeps "Replies" chosen while its tasks are renamed, archived, and marked done, and after going back from a task', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-view-task-changes@example.com',
      password: 'a-long-test-password',
    };
    const views = page.getByLabel('Views', { exact: true });
    const taskLinks = page.getByLabel('Tasks', { exact: true }).getByRole('link');

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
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
    await chooseTaskView(page, 'Replies');
    await expect(taskLinks).toHaveText([/^Reply to boss/, /^Reply to Sam/, /^Reply to Ann/]);

    await page.getByRole('link', { name: 'Reply to boss', exact: true }).click();
    await page.getByLabel('Title', { exact: true }).fill('Pay the boss back');
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).click();

    await expect(page.getByRole('heading', { name: 'Replies' })).toBeVisible();
    await expect(taskLinks).toHaveText([/^Reply to Sam/, /^Reply to Ann/]);
    await page.getByRole('button', { name: 'View, Replies' }).click();
    await expect(views.getByRole('button', { name: 'Replies', exact: true })).toHaveText(
      'Replies2'
    );
    await page.keyboard.press('Escape');

    await page.getByRole('link', { name: 'Reply to Sam', exact: true }).click();
    await page.getByRole('button', { name: 'Archive task' }).click();
    await page.getByRole('button', { name: 'Archive', exact: true }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).click();

    await expect(page.getByRole('heading', { name: 'Replies' })).toBeVisible();
    await expect(taskLinks).toHaveText([/^Reply to Ann/]);

    await page.getByRole('link', { name: 'Reply to Ann', exact: true }).click();
    await completeAllSteps(page, 'Ready');
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.goBack();

    await expect(page.getByRole('heading', { name: 'Replies' })).toBeVisible();
    await expect(taskLinks).toHaveText([/^Reply to Ann/]);
    await expect(
      page
        .getByRole('listitem')
        .filter({ hasText: 'Reply to Ann' })
        .getByRole('img', { name: 'Done' })
    ).toBeVisible();
  });
});
