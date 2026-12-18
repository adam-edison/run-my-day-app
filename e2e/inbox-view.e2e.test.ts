import { fillNewAccount } from './_fixtures/account';
import { quickAddForm } from './_fixtures/quick-add';
import { readTaskViewsLayout } from './_fixtures/task-view-layout';
import { createTaskView } from './_fixtures/task-views';
import { chooseStatus } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const laidOut = {
  arePartsOnScreen: true,
  isPageInsideScreenWidth: true,
  arePartsApart: true,
  isEachViewRowOnOneLine: true,
  areViewRowsApart: true,
  areViewRowsInsideTheList: true,
};

test.describe('the Inbox view and new tasks in a chosen view', () => {
  test('finds a captured task in the Inbox view, adds an Inbox task there, and drops a task set to Ready', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'inbox-view@example.com',
      password: 'a-long-test-password',
    };
    const longName = 'Everything due this week for the house, the garden, and the garage';
    const viewTitle = page.getByRole('button', { name: /^View, / });
    const dialog = page.getByLabel('Choose a view');
    const views = page.getByLabel('Views', { exact: true });
    const viewRows = views.getByRole('button').filter({ hasText: /\S/ });
    const taskLinks = page.getByLabel('Tasks', { exact: true }).getByRole('link');
    const title = quickAddForm(page).getByLabel('Task title');

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(viewTitle).toHaveAccessibleName('View, All tasks');

    await page.getByRole('button', { name: 'Quick capture a task' }).click();
    const capture = page.getByRole('dialog', { name: 'Capture a task' });
    await capture.getByLabel('Task title').fill('Call the dentist');
    await capture.getByLabel('Task title').press('Enter');
    await expect(capture).toHaveCount(0);
    const dentist = page.getByRole('link', { name: 'Call the dentist', exact: true });
    await expect(dentist.getByRole('img', { name: 'Inbox' })).toBeVisible();

    await viewTitle.click();
    await expect(dialog).toBeVisible();
    await expect(viewRows).toHaveText(['All tasks1', 'Inbox1', 'Archived0']);
    await expect(views.getByRole('button', { name: 'More for Inbox' })).toHaveCount(0);
    await expect
      .poll(() => readTaskViewsLayout(page, { parts: [dialog], list: views, rows: viewRows }))
      .toEqual(laidOut);
    await views.getByRole('button', { name: 'Inbox', exact: true }).click();
    await expect(viewTitle).toHaveAccessibleName('View, Inbox');
    await expect(taskLinks).toHaveText([/^Call the dentist/]);
    await expect(page.getByRole('button', { name: 'Status, Inbox' })).toBeVisible();

    await title.fill('Book flight');
    await title.press('Enter');
    await expect(taskLinks).toHaveText([/^Call the dentist/, /^Book flight/]);

    await createTaskView(page, longName, { type: 'group', match: 'all', conditions: [] });
    await page.reload();
    await expect(viewTitle).toHaveAccessibleName('View, All tasks');
    await viewTitle.click();
    await expect(viewRows).toHaveText(['All tasks2', 'Inbox2', 'Archived0', `${longName}2`]);
    await expect
      .poll(() => readTaskViewsLayout(page, { parts: [dialog], list: views, rows: viewRows }))
      .toEqual(laidOut);
    await views.getByRole('button', { name: 'All tasks', exact: true }).click();

    await dentist.click();
    await page
      .getByRole('form', { name: 'Edit task' })
      .getByRole('button', { name: 'Status, Inbox' })
      .click();
    await page.getByRole('menuitem', { name: 'Ready' }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await viewTitle.click();
    await expect(viewRows).toHaveText(['All tasks2', 'Inbox1', 'Archived0', `${longName}2`]);
  });

  test('starts a new task with the values of the chosen view, keeps a status chosen before adding, and goes back to Inbox on All tasks', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'view-values@example.com',
      password: 'a-long-test-password',
    };
    const viewTitle = page.getByRole('button', { name: /^View, / });
    const views = page.getByLabel('Views', { exact: true });
    const taskLinks = page.getByLabel('Tasks', { exact: true }).getByRole('link');
    const form = quickAddForm(page);
    const title = form.getByLabel('Task title');
    const dateChip = form.getByRole('button', { name: /^Date/ });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText('No tasks yet.')).toBeVisible();
    await createTaskView(page, 'Due soon', {
      type: 'group',
      match: 'all',
      conditions: [
        { type: 'condition', property: 'status', operator: 'isAnyOf', value: ['ready', 'started'] },
        { type: 'condition', property: 'due', operator: 'isNotEmpty' },
      ],
    });
    await page.reload();

    await viewTitle.click();
    await views.getByRole('button', { name: 'Due soon', exact: true }).click();
    await expect(viewTitle).toHaveAccessibleName('View, Due soon');
    await expect(form.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(dateChip).toHaveAccessibleName('Date, Today');

    await title.fill('Pay rent');
    await title.press('Enter');
    await expect(taskLinks).toHaveText([/^Pay rent/]);
    await expect(taskLinks.first().getByRole('img', { name: 'Ready' })).toBeVisible();

    await title.fill('Call bank');
    await chooseStatus(page, 'Ready', 'Started');
    await expect(page.getByRole('menu', { name: 'Status' })).toHaveCount(0);
    await title.press('Enter');
    await expect(taskLinks).toHaveText([/^Pay rent/, /^Call bank/]);
    await expect(taskLinks.nth(1).getByRole('img', { name: 'Started' })).toBeVisible();
    await expect(form.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(dateChip).toHaveAccessibleName('Date, Today');

    await viewTitle.click();
    await views.getByRole('button', { name: 'All tasks', exact: true }).click();
    await expect(form.getByRole('button', { name: 'Status, Inbox' })).toBeVisible();
    await expect(dateChip).toHaveAccessibleName('Date');
  });
});
