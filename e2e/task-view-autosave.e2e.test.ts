import { fillNewAccount, fillSignIn } from './_fixtures/account';
import { createTaskView } from './_fixtures/task-views';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 1280, height: 800 } });

test.describe('saving a task view on its own', () => {
  test('keeps a sort made just before a reload, retries after a server error, and stops on a refusal', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-view-autosave@example.com',
      password: 'a-long-test-password',
    };
    const views = page.getByLabel('Views', { exact: true });
    const sorts = page.getByLabel('Sorts', { exact: true });
    const taskLinks = page.getByLabel('Tasks', { exact: true }).getByRole('link');

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    for (const title of ['Reply to boss', 'Reply to Ann']) {
      await page.getByLabel('Task title').fill(title);
      await page.getByLabel('Task title').press('Enter');
      await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
    }
    await createTaskView(page, 'Replies', { type: 'group', match: 'all', conditions: [] });
    await page.reload();
    await views.getByRole('button', { name: 'Replies' }).click();
    await page.getByRole('button', { name: 'Sort', exact: true }).click();
    await sorts.getByRole('button', { name: 'Add sort' }).click();
    await page.reload();

    await expect(page.getByRole('heading', { name: 'Replies' })).toBeVisible();
    await expect(taskLinks).toHaveText([/^Reply to Ann/, /^Reply to boss/]);
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.reload();
    await views.getByRole('button', { name: 'Replies' }).click();
    await expect(taskLinks).toHaveText([/^Reply to Ann/, /^Reply to boss/]);

    await page.route('**/rpc/taskViews/update', route =>
      route.fulfill({ status: 503, body: 'Service Unavailable' })
    );
    await page.getByRole('button', { name: 'Sort, 1 sort' }).click();
    await sorts.getByRole('button', { name: 'Direction, Ascending' }).click();
    await page.getByRole('menuitem', { name: 'Descending' }).click();

    await expect(
      page.getByText('Not saved yet. The app keeps trying to reach the server.')
    ).toBeVisible();

    await page.unroute('**/rpc/taskViews/update');

    await expect(page.getByText('All changes saved')).toBeVisible({ timeout: 10_000 });

    await page.route('**/rpc/taskViews/update', route =>
      route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({
          json: { defined: false, code: 'NOT_FOUND', status: 404, message: 'Not found' },
        }),
      })
    );
    await sorts.getByRole('button', { name: 'Remove sort Title' }).click();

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
    const views = page.getByLabel('Views', { exact: true });
    const sorts = page.getByLabel('Sorts', { exact: true });
    const taskLinks = page.getByLabel('Tasks', { exact: true }).getByRole('link');

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    for (const title of ['Reply to boss', 'Reply to Ann']) {
      await page.getByLabel('Task title').fill(title);
      await page.getByLabel('Task title').press('Enter');
      await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
    }
    await createTaskView(page, 'Replies', { type: 'group', match: 'all', conditions: [] });
    await page.reload();
    await views.getByRole('button', { name: 'Replies' }).click();
    await context.clearCookies();
    await page.getByRole('button', { name: 'Sort', exact: true }).click();
    await sorts.getByRole('button', { name: 'Add sort' }).click();

    await expect(page).toHaveURL('/sign-in');

    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Replies' })).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.reload();
    await views.getByRole('button', { name: 'Replies' }).click();
    await expect(taskLinks).toHaveText([/^Reply to Ann/, /^Reply to boss/]);
  });
});
