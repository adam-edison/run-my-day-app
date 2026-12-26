import { fillNewAccount, fillSignIn } from './_fixtures/account';
import { readServerTasks } from './_fixtures/offline';
import { quickAddForm } from './_fixtures/quick-add';
import { expect, test } from './_fixtures/test-with-server';
import { addTask, openAddWindow } from './_fixtures/tasks';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('adding a task after an expired session', () => {
  test('saves the task on the device through an expired session, sends it after signing in, and adds two tasks with the same title', async ({
    page,
    context,
  }) => {
    const account = {
      name: 'Ada',
      email: 'quick-expiry@example.com',
      password: 'a-long-test-password',
    };
    const form = quickAddForm(page);
    const title = form.getByLabel('Task title');

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openAddWindow(page);
    await title.fill('Call the bank');
    await form.getByRole('button', { name: 'Status, Inbox' }).click();
    await page.getByRole('menuitem', { name: 'Started' }).click();
    await expect(page.getByRole('menu')).toHaveCount(0);
    await form.getByRole('button', { name: 'Priority', exact: true }).click();
    await page.getByRole('menuitem', { name: 'P1 - Urgent' }).click();
    await expect(page.getByRole('menu')).toHaveCount(0);

    await context.clearCookies();
    await title.press('Enter');
    await expect(page).toHaveURL('/sign-in');
    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(page).toHaveURL('/tasks');
    const bank = page.getByRole('link', { name: 'Call the bank', exact: true });
    await expect(bank).toBeVisible();
    await expect(bank.getByRole('img', { name: 'Started' })).toBeVisible();
    await expect
      .poll(async () => {
        const tasks = await readServerTasks(page);
        return tasks.map(({ title: savedTitle, status }) => ({ title: savedTitle, status }));
      })
      .toEqual([{ title: 'Call the bank', status: 'started' }]);

    await addTask(page, 'Pay rent');
    await addTask(page, 'Pay rent');
    await expect(page.getByRole('link', { name: 'Pay rent', exact: true })).toHaveCount(2);
  });
});
