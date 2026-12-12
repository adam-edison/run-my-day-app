import { fillNewAccount, fillSignIn } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.describe('task list', () => {
  test('adds a task after signing back in and sees it after reloading', async ({ page }) => {
    const account = { name: 'Ada', email: 'tasks@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByRole('button', { name: 'Sign out' }).click();
    await fillSignIn(page, account);

    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(page.getByText('No tasks yet.')).toBeVisible();

    await page.getByLabel('Task title').fill('Call the dentist');

    await page.getByLabel('Task title').press('Enter');

    const task = page.getByRole('listitem').filter({ hasText: 'Call the dentist' });
    await expect(task).toBeVisible();

    await page.reload();

    await expect(task).toBeVisible();
  });

  test('sets a due date and a due time on a task and finds them in the list after reloading', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'due@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Renew passport');

    await page.getByLabel('Task title').press('Enter');

    await page.getByRole('link', { name: 'Renew passport', exact: true }).click();

    await page.getByLabel('Due date').fill('2099-01-15');
    await page.getByLabel('Due time').fill('17:00');
    await page.getByRole('button', { name: 'Save', exact: true }).click();

    const task = page.getByRole('listitem').filter({ hasText: 'Renew passport' });

    await expect(task).toContainText('due 15 Jan 2099 17:00');

    await page.reload();

    await expect(task).toContainText('due 15 Jan 2099 17:00');
  });

  test('ignores Enter, renames a task, and removes it from the list after confirming deletion', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-editor@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page.getByText('No tasks yet.')).toBeVisible();

    await page.getByLabel('Task title').fill('Pay rent');

    await page.getByLabel('Task title').press('Enter');

    await page.getByRole('link', { name: 'Pay rent', exact: true }).click();

    const title = page.getByRole('form', { name: 'Edit task' }).getByLabel('Title');

    await expect(title).toHaveValue('Pay rent');

    await title.fill('Pay December rent');
    await title.press('Enter');

    await expect(page.getByText('Unsaved changes')).toBeVisible();

    await page.getByRole('button', { name: 'Save', exact: true }).click();

    const renamed = page.getByRole('link', { name: 'Pay December rent', exact: true });

    await expect(renamed).toBeVisible();
    await expect(page.getByRole('link', { name: 'Pay rent', exact: true })).toHaveCount(0);

    await renamed.click();

    await page.getByRole('button', { name: 'Delete task' }).click();

    await expect(page.getByText('Delete this task?')).toBeVisible();

    await page.getByRole('button', { name: 'Delete', exact: true }).click();

    await expect(page.getByText('No tasks yet.')).toBeVisible();
    await expect(renamed).toHaveCount(0);
  });

  test('adds two steps, drags one to the top, types a length, saves with Ctrl+Enter, and sees both after reloading', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'steps@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Clean kitchen');

    await page.getByLabel('Task title').press('Enter');

    await page.getByRole('link', { name: 'Clean kitchen', exact: true }).click();

    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 2', exact: true }).fill('Counters');
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 3', exact: true }).fill('Floor');
    await page.getByRole('textbox', { name: 'Step 3', exact: true }).press('Enter');

    await expect(page.getByRole('textbox', { name: 'Step 3', exact: true })).toHaveValue('Floor');
    await expect(page.getByText('Unsaved changes')).toBeVisible();

    const firstStep = page.getByRole('textbox', { name: 'Step 1', exact: true });
    await page.getByLabel('Move Floor', { exact: true }).dragTo(firstStep, { steps: 20 });

    await expect(page.getByRole('textbox', { name: 'Step 1', exact: true })).toHaveValue('Floor');

    await page.getByRole('button', { name: 'Change the length of Floor, 5 min' }).click();
    await page.keyboard.type('130');

    await expect(page.getByLabel('Length', { exact: true })).toHaveValue('00h 01m 30s');

    await page.keyboard.press('Enter');

    await expect(page.getByText('Unsaved changes')).toBeVisible();

    await page.getByRole('textbox', { name: 'Step 1', exact: true }).press('ControlOrMeta+Enter');

    const task = page.getByRole('listitem').filter({ hasText: 'Clean kitchen' });

    await expect(task).toContainText('11 min 30 s');

    await page.reload();
    await task.getByRole('link', { name: 'Clean kitchen', exact: true }).click();

    await expect(page.getByRole('textbox', { name: 'Step 1', exact: true })).toHaveValue('Floor');
    await expect(page.getByRole('textbox', { name: 'Step 2', exact: true })).toHaveValue(
      'Clean kitchen'
    );
    await expect(page.getByRole('textbox', { name: 'Step 3', exact: true })).toHaveValue(
      'Counters'
    );
    await expect(page.getByText('3 steps · 11 min 30 s')).toBeVisible();
  });

  test('selects two steps, copies them, pastes them after the last step, and sees all four after reloading', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'paste@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Clean kitchen');

    await page.getByLabel('Task title').press('Enter');

    await page.getByRole('link', { name: 'Clean kitchen', exact: true }).click();

    await page.getByRole('textbox', { name: 'Step 1', exact: true }).fill('Dishes');
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 2', exact: true }).fill('Counters');

    await page.getByRole('button', { name: 'Select steps' }).click();
    await page.getByRole('checkbox', { name: 'Select Dishes' }).click();
    await page.getByRole('checkbox', { name: 'Select Counters' }).click();
    await page.getByRole('button', { name: 'Copy 2 steps' }).click();

    await expect(page.getByText('2 steps copied')).toBeVisible();

    await page.getByRole('button', { name: 'Paste after Counters' }).click();

    await expect(page.getByRole('textbox', { name: 'Step 4', exact: true })).toHaveValue(
      'Counters'
    );

    await page.getByRole('button', { name: 'Save' }).click();

    const task = page.getByRole('listitem').filter({ hasText: 'Clean kitchen' });

    await expect(task).toContainText('20 min');

    await page.reload();
    await task.getByRole('link', { name: 'Clean kitchen', exact: true }).click();

    await expect(page.getByRole('textbox', { name: 'Step 1', exact: true })).toHaveValue('Dishes');
    await expect(page.getByRole('textbox', { name: 'Step 2', exact: true })).toHaveValue(
      'Counters'
    );
    await expect(page.getByRole('textbox', { name: 'Step 3', exact: true })).toHaveValue('Dishes');
    await expect(page.getByRole('textbox', { name: 'Step 4', exact: true })).toHaveValue(
      'Counters'
    );
    await expect(page.getByText('4 steps · 20 min')).toBeVisible();
  });

  test('marks the only step of a task done, enters a time, and finds the task Done', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'done@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Buy stamps');

    await page.getByLabel('Task title').press('Enter');

    const task = page.getByRole('listitem').filter({ hasText: 'Buy stamps' });

    await expect(task).toContainText('Ready');

    await task.getByRole('link', { name: 'Buy stamps', exact: true }).click();

    await page.getByRole('checkbox', { name: 'Mark Buy stamps done' }).click();

    await expect(page.getByLabel('Time spent', { exact: true })).toHaveValue('00h 05m 00s');

    await page.keyboard.type('3500');

    await expect(page.getByLabel('Time spent', { exact: true })).toHaveValue('00h 35m 00s');

    await page.getByRole('button', { name: 'Mark done' }).click();

    await expect(page.getByRole('checkbox', { name: 'Mark Buy stamps done' })).toBeChecked();
    await expect(page.getByRole('radio', { name: 'Done' })).toBeChecked();

    await page.getByRole('button', { name: 'Back to tasks' }).click();

    await expect(page.getByText('Every task is Done or Canceled.')).toBeVisible();

    await page.reload();
    await page.getByRole('switch', { name: 'Show done and canceled tasks' }).click();

    await expect(task).toContainText('Done');
  });

  test("sets a task's priority to urgent and finds it after reloading", async ({ page }) => {
    const account = {
      name: 'Ada',
      email: 'priority@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Fix sink');

    await page.getByLabel('Task title').press('Enter');

    const task = page.getByRole('listitem').filter({ hasText: 'Fix sink' });

    await expect(task).not.toContainText('Urgent');

    await task.getByRole('link', { name: 'Fix sink', exact: true }).click();

    await expect(page.getByRole('radio', { name: 'No priority' })).toBeChecked();

    await page.getByRole('radio', { name: 'Urgent' }).click();
    await page.getByRole('button', { name: 'Save' }).click();

    await expect(task).toContainText('Urgent');

    await page.reload();

    await expect(task).toContainText('Urgent');

    await task.getByRole('link', { name: 'Fix sink', exact: true }).click();

    await expect(page.getByRole('radio', { name: 'Urgent' })).toBeChecked();
  });
});
