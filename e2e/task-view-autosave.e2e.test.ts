import { fillNewAccount, fillSignIn } from './_fixtures/account';
import { createTaskView, readTaskViewSorts } from './_fixtures/task-views';
import { expect, test } from './_fixtures/test-with-server';
import { addReadyTask } from './_fixtures/tasks';
import { chooseView, closeSheet, openSorts } from './_fixtures/task-view-tools';

test.describe('saving a task view on its own', () => {
  test('keeps a sort made just before a reload, sends a sort again after a server error, and shows a refusal', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-view-autosave@example.com',
      password: 'a-long-test-password',
    };
    const sorts = page.getByLabel('Sorts', { exact: true });
    const taskLinks = page.getByLabel('Tasks', { exact: true }).getByRole('link');

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    for (const title of ['Reply to boss', 'Reply to Ann']) {
      await addReadyTask(page, title);
      await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
    }
    await createTaskView(page, 'Replies', { type: 'group', match: 'all', conditions: [] });
    await page.reload();
    await chooseView(page, 'Replies');
    await openSorts(page);
    await sorts.getByRole('button', { name: 'Add sort' }).click();
    await page.reload();

    await chooseView(page, 'Replies');
    await expect(taskLinks).toHaveText([/^Reply to Ann/, /^Reply to boss/]);
    await expect.poll(() => readTaskViewSorts(page, 'Replies')).toEqual(['title ascending']);

    await page.route('**/rpc/taskViews/update', route =>
      route.fulfill({ status: 503, body: 'Service Unavailable' })
    );
    await page.getByRole('button', { name: '1 sort' }).click();
    await sorts.getByRole('button', { name: 'Direction, Ascending' }).click();
    await page.getByRole('menuitem', { name: 'Descending' }).click();
    await closeSheet(page);

    await expect(page.getByText(/^(All changes saved|Saved on this device\.)$/)).toBeVisible();
    await expect(taskLinks).toHaveText([/^Reply to boss/, /^Reply to Ann/]);
    expect(await readTaskViewSorts(page, 'Replies')).toEqual(['title ascending']);

    await page.unroute('**/rpc/taskViews/update');

    await expect
      .poll(() => readTaskViewSorts(page, 'Replies'), { timeout: 15_000 })
      .toEqual(['title descending']);

    await page.route('**/rpc/taskViews/update', route =>
      route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({
          json: { defined: false, code: 'BAD_REQUEST', status: 400, message: 'Bad request' },
        }),
      })
    );
    await page.getByRole('button', { name: '1 sort' }).click();
    await sorts.getByRole('button', { name: 'Remove sort Title' }).click();
    await closeSheet(page);

    await expect(page.getByText('Not saved. The server refused this change.')).toBeVisible();
  });

  test('keeps a sort made when the session expired, and saves it after signing in again', async ({
    page,
    context,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-view-autosave-expiry@example.com',
      password: 'a-long-test-password',
    };
    const sorts = page.getByLabel('Sorts', { exact: true });
    const taskLinks = page.getByLabel('Tasks', { exact: true }).getByRole('link');

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    for (const title of ['Reply to boss', 'Reply to Ann']) {
      await addReadyTask(page, title);
      await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
    }
    await createTaskView(page, 'Replies', { type: 'group', match: 'all', conditions: [] });
    await page.reload();
    await chooseView(page, 'Replies');
    await context.clearCookies();
    await openSorts(page);
    await sorts.getByRole('button', { name: 'Add sort' }).click();

    await expect(page).toHaveURL('/sign-in');

    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await chooseView(page, 'Replies');
    await expect(taskLinks).toHaveText([/^Reply to Ann/, /^Reply to boss/]);
    await expect.poll(() => readTaskViewSorts(page, 'Replies')).toEqual(['title ascending']);
  });
});
