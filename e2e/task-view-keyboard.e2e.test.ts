import { fillNewAccount } from './_fixtures/account';
import { createTaskView } from './_fixtures/task-views';
import { pressTabUntilFocused } from './_fixtures/repeat-count';
import { expect, test } from './_fixtures/test-with-server';
import { addReadyTask, openPlan } from './_fixtures/tasks';

test.describe('task views by keyboard alone', () => {
  test('searches, chooses a view, filters, sorts, saves a new view, and resets a saved view with only the keyboard', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-view-keyboard@example.com',
      password: 'a-long-test-password',
    };
    const viewTitle = page.getByRole('button', { name: /^View, / });
    const drawer = page.getByRole('dialog', { name: 'Choose a view' });
    const more = page.getByRole('button', { name: 'More', exact: true });
    const filters = page.getByLabel('Filters', { exact: true });
    const sorts = page.getByLabel('Sorts', { exact: true });
    const taskLinks = page.getByLabel('Tasks', { exact: true }).getByRole('link');
    const dialog = page.getByRole('dialog', { name: 'Save view' });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    for (const title of ['Reply to boss', 'Pay rent', 'Reply to Ann']) {
      await addReadyTask(page, title);
      await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
    }
    await createTaskView(page, 'Bills', {
      type: 'group',
      match: 'all',
      conditions: [{ type: 'condition', property: 'title', operator: 'contains', value: 'pay' }],
    });
    await page.reload();

    await page.getByRole('button', { name: 'Search tasks' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('textbox', { name: 'Search tasks' })).toBeFocused();
    await page.keyboard.type('ann');
    await expect(taskLinks).toHaveText([/^Reply to Ann/]);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Close search' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(taskLinks).toHaveCount(3);
    await expect(page.getByRole('button', { name: 'Search tasks' })).toBeFocused();

    await viewTitle.focus();
    await page.keyboard.press('Enter');
    await pressTabUntilFocused(page, drawer.getByLabel('Find a view'));
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(drawer.getByRole('button', { name: 'Bills', exact: true })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(viewTitle).toHaveAccessibleName('View, Bills, 1 task');
    await expect(viewTitle).toBeFocused();
    await expect(taskLinks).toHaveText([/^Pay rent/]);

    await page.keyboard.press('Enter');
    await drawer.getByRole('button', { name: 'All tasks', exact: true }).focus();
    await page.keyboard.press(' ');
    await expect(viewTitle).toHaveAccessibleName('View, All tasks, 3 tasks');
    await expect(viewTitle).toBeFocused();

    await more.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Filter' })).toBeFocused();
    await page.keyboard.press('Enter');
    await pressTabUntilFocused(page, filters.getByRole('button', { name: 'Add filter' }));
    await page.keyboard.press('Enter');
    await expect(filters.getByLabel('Value')).toBeVisible();
    await filters.getByLabel('Value').focus();
    await page.keyboard.type('reply');
    await expect(taskLinks).toHaveText([/^Reply to boss/, /^Reply to Ann/]);

    await filters.getByRole('button', { name: 'Condition, contains' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'does not contain' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menuitem', { name: 'does not contain' })).toBeHidden();
    await expect(filters.getByRole('button', { name: 'Condition, contains' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(filters).toBeHidden();
    await expect(more).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: /^Filter/ })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menuitem', { name: 'Sort' })).toBeFocused();
    await page.keyboard.press('Enter');
    await pressTabUntilFocused(page, sorts.getByRole('button', { name: 'Add sort' }));
    await page.keyboard.press('Enter');
    await sorts.getByRole('button', { name: 'Direction, Ascending' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Ascending' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menuitem', { name: 'Descending' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(taskLinks).toHaveText([/^Reply to boss/, /^Reply to Ann/]);
    await expect(sorts.getByRole('button', { name: 'Direction, Descending' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(sorts).toBeHidden();

    await page.getByRole('button', { name: 'Save view' }).focus();
    await page.keyboard.press('Enter');
    await expect(dialog.getByLabel('Name')).toBeFocused();
    await page.keyboard.type('Replies');
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(viewTitle).toHaveAccessibleName('View, Replies, 2 tasks');

    await page.getByRole('button', { name: '1 sort' }).focus();
    await page.keyboard.press('Enter');
    await sorts.getByRole('button', { name: 'Direction, Descending' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Descending' })).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(page.getByRole('menuitem', { name: 'Ascending' })).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await expect(sorts).toBeHidden();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.getByRole('button', { name: 'Reset' }).focus();
    await page.keyboard.press('Enter');
    await expect(taskLinks).toHaveText([/^Reply to boss/, /^Reply to Ann/]);
    await expect(page.getByRole('button', { name: 'Reset' })).toBeHidden();
  });
});
