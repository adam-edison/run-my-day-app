import { fillNewAccount } from './_fixtures/account';
import { createTaskView, listTaskViewNames } from './_fixtures/task-views';
import { expect, test } from './_fixtures/test-with-server';
import { addReadyTask } from './_fixtures/tasks';
import { chooseView, closeSheet, openFilters, openViews } from './_fixtures/task-view-tools';

test.describe('task views when something goes wrong', () => {
  test('shows the views of the device when the server cannot list them, sends a new view once the server answers again, and does not save an unfinished filter', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-view-failures@example.com',
      password: 'a-long-test-password',
    };
    const views = page.getByLabel('Views', { exact: true });
    const filters = page.getByLabel('Filters', { exact: true });
    const dialog = page.getByRole('dialog', { name: 'Save view' });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await addReadyTask(page, 'Reply to boss');
    await expect(page.getByRole('link', { name: 'Reply to boss', exact: true })).toBeVisible();
    await createTaskView(page, 'Bills', { type: 'group', match: 'all', conditions: [] });

    await page.reload();
    await chooseView(page, 'Bills');
    await page.route('**/rpc/taskViews/list', route => route.fulfill({ status: 503, body: '' }));
    await page.reload();
    const drawer = await openViews(page);
    await expect(views.getByRole('button', { name: 'Bills', exact: true })).toBeVisible();
    await page.unroute('**/rpc/taskViews/list');
    await drawer.getByRole('button', { name: 'Close' }).click();

    await openFilters(page);
    await filters.getByRole('button', { name: 'Add filter' }).click();
    await filters.getByLabel('Value').fill('reply');
    await closeSheet(page);
    await page.route('**/rpc/taskViews/create', route => route.fulfill({ status: 503, body: '' }));
    await page.getByRole('button', { name: 'Save view' }).click();
    await page.keyboard.type('Replies');
    await dialog.getByRole('button', { name: 'Save' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: 'View, Replies, 1 task' })).toBeVisible();
    expect(await listTaskViewNames(page)).toEqual(['Bills']);
    await page.unroute('**/rpc/taskViews/create');
    await expect
      .poll(() => listTaskViewNames(page), { timeout: 15_000 })
      .toEqual(['Bills', 'Replies']);

    await chooseView(page, 'Bills');
    await openFilters(page);
    await filters.getByRole('button', { name: 'Add filter' }).click();
    await expect(page.getByText('Not saved. Choose a value for each filter.')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: /^View, Bills/ })).toBeVisible();
    await expect(page.getByText('Not saved. Choose a value for each filter.')).toBeVisible();
    await openFilters(page);
    await filters.getByLabel('Value').fill('boss');
    await closeSheet(page);
    await expect(page.getByText('All changes saved')).toBeVisible();
  });
});
