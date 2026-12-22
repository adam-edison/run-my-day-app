import { chooseFromAccountMenu, fillNewAccount, fillSignIn } from './_fixtures/account';
import { typeDueDate, typeDueTime } from './_fixtures/due';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow } from './_fixtures/detail-rows';

test.describe('task list', () => {
  test('adds a task after signing back in and sees it after reloading', async ({ page }) => {
    const account = { name: 'Ada', email: 'tasks@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await chooseFromAccountMenu(page, 'Sign out');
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

  test("opens the task editor by clicking the edge of a task's row", async ({ page }) => {
    const account = { name: 'Ada', email: 'row@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Water plants');

    await page.getByLabel('Task title').press('Enter');

    const row = page.getByRole('listitem').filter({ hasText: 'Water plants' });
    await expect(row).toBeVisible();
    const box = await row.boundingBox();
    const { width, height } = box ?? { width: 0, height: 0 };

    await row.click({ position: { x: width - 8, y: height / 2 } });

    const title = page.getByRole('form', { name: 'Edit task' }).getByLabel('Title');

    await expect(title).toHaveValue('Water plants');
  });

  test('sets a due date and a due time, reloads the editor without saving by hand, and finds both', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'due@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Renew passport');

    await page.getByLabel('Task title').press('Enter');

    await page.getByRole('link', { name: 'Renew passport', exact: true }).click();

    await typeDueDate(page, '2099-01-15');
    await typeDueTime(page, '17:00');

    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.reload();

    await expect(dueRow(page)).toHaveAccessibleName('Due, Thu, Jan 15, 2099, 17:00');

    await page.getByRole('button', { name: 'Back' }).click();

    const task = page.getByRole('listitem').filter({ hasText: 'Renew passport' });

    await expect(task).toContainText('Jan 15 2099 17:00');
  });

  test('ignores Enter, renames a task, and removes it from the list after confirming the archive', async ({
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

    await expect(title).toHaveValue('Pay December rent');

    await page.getByRole('button', { name: 'Back' }).click();

    const renamed = page.getByRole('link', { name: 'Pay December rent', exact: true });

    await expect(renamed).toBeVisible();
    await expect(page.getByRole('link', { name: 'Pay rent', exact: true })).toHaveCount(0);

    await renamed.click();

    await page.getByRole('button', { name: 'Archive task' }).click();

    await expect(page.getByText('Archive this task?')).toBeVisible();

    await page.getByRole('button', { name: 'Archive', exact: true }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).click();

    await expect(page.getByLabel('Task title')).toBeVisible();
    await expect(renamed).toHaveCount(0);
  });

  test('adds two steps, drags one to the top, types a length, goes back, and sees all three after reloading', async ({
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

    const firstStep = page.getByRole('textbox', { name: 'Step 1', exact: true });
    await page.getByLabel('Move Floor', { exact: true }).dragTo(firstStep, { steps: 20 });

    await expect(page.getByRole('textbox', { name: 'Step 1', exact: true })).toHaveValue('Floor');

    await page.getByRole('button', { name: 'Change the length of Floor, 5 min' }).click();
    await page.keyboard.type('130');

    await expect(page.getByLabel('Length', { exact: true })).toHaveValue('00h 01m 30s');

    await page.keyboard.press('Enter');

    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('3 steps · 11 min 30 s')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Back' }).click();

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
    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('3 steps · 11 min 30 s')
    ).toBeVisible();
  });

  test('selects two steps, copies them from the pinned bar, pastes them at the end, and sees all four after reloading', async ({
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

    await expect(page.getByRole('toolbar', { name: 'Selected steps' })).toBeInViewport();

    await page.getByRole('button', { name: 'Copy', exact: true }).click();

    await expect(page.getByText('2 selected · 2 steps copied')).toBeVisible();

    await page.getByRole('button', { name: 'Paste', exact: true }).click();
    await page.getByRole('button', { name: 'Paste at the end' }).click();
    await page.getByRole('button', { name: 'Done', exact: true }).click();

    await expect(page.getByRole('textbox', { name: 'Step 4', exact: true })).toHaveValue(
      'Counters'
    );

    await page.getByRole('button', { name: 'Back' }).click();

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
    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByText('4 steps · 20 min')
    ).toBeVisible();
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

    await expect(task.getByRole('img', { name: 'Inbox' })).toBeVisible();

    await task.getByRole('link', { name: 'Buy stamps', exact: true }).click();

    await page.getByRole('checkbox', { name: 'Mark Buy stamps done' }).click();

    await expect(page.getByLabel('Time spent', { exact: true })).toHaveValue('00h 05m 00s');

    await page.keyboard.type('3500');

    await expect(page.getByLabel('Time spent', { exact: true })).toHaveValue('00h 35m 00s');

    await page.getByRole('button', { name: 'Mark done' }).click();

    await expect(page.getByRole('checkbox', { name: 'Buy stamps done' })).toBeChecked();
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();

    await page.getByRole('button', { name: 'Back' }).click();

    await expect(page.getByText('Every task is Done, Canceled, or Archived.')).toBeVisible();

    await page.reload();
    await page.getByRole('switch', { name: 'Show Done and Canceled tasks' }).click();

    await expect(task.getByRole('img', { name: 'Done' })).toBeVisible();
  });
});
