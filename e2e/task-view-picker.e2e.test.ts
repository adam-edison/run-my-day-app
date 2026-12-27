import { fillNewAccount } from './_fixtures/account';
import { readTaskViewsLayout } from './_fixtures/task-view-layout';
import { createTaskView } from './_fixtures/task-views';
import { expect, test } from './_fixtures/test-with-server';
import { addReadyTask, openPlan } from './_fixtures/tasks';
import { chooseView, openViews } from './_fixtures/task-view-tools';

test.describe('task view picker', () => {
  test('picks a view from the drawer, searches tasks, and fits in the easiest and hardest case', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-view-picker@example.com',
      password: 'a-long-test-password',
    };
    const longName = 'Everything due this week for the house, the garden, and the garage';
    const views = page.getByLabel('Views', { exact: true });
    const viewRows = views.getByRole('button').filter({ hasText: /\S/ });
    const taskList = page.getByLabel('Tasks', { exact: true });
    const taskLinks = taskList.getByRole('link');
    const search = page.getByRole('textbox', { name: 'Search tasks' });
    const viewTitle = page.getByRole('button', { name: /^View, / });
    const drawer = page.getByRole('dialog', { name: 'Choose a view' });
    const laidOut = {
      arePartsOnScreen: true,
      isPageInsideScreenWidth: true,
      arePartsApart: true,
      isEachViewRowOnOneLine: true,
      areViewRowsApart: true,
      areViewRowsInsideTheList: true,
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    for (const title of ['Reply to boss', 'Pay rent', 'Reply to Sam']) {
      await addReadyTask(page, title);
      await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
    }
    await createTaskView(page, 'Replies', {
      type: 'group',
      match: 'all',
      conditions: [{ type: 'condition', property: 'title', operator: 'contains', value: 'reply' }],
    });
    await createTaskView(page, longName, { type: 'group', match: 'all', conditions: [] });
    await page.reload();

    await expect(viewTitle).toHaveAccessibleName('View, All tasks, 3 tasks');
    await openViews(page);
    await expect(viewRows).toHaveText([
      'All tasks3',
      'Inbox0',
      'Archived0',
      'Replies2',
      `${longName}3`,
    ]);
    await expect
      .poll(() => readTaskViewsLayout(page, { parts: [drawer], list: views, rows: viewRows }))
      .toEqual(laidOut);
    await views.getByRole('button', { name: 'Replies', exact: true }).click();
    await expect(drawer).toBeHidden();
    await expect(viewTitle).toHaveAccessibleName('View, Replies, 2 tasks');
    await expect(taskLinks).toHaveText([/^Reply to boss/, /^Reply to Sam/]);

    await page.getByRole('button', { name: 'Search tasks' }).click();
    await expect(search).toBeFocused();
    await expect(viewTitle).toBeHidden();
    await search.fill('SAM');
    await expect(taskLinks).toHaveText([/^Reply to Sam/]);

    await search.fill('rent');
    await expect(page.getByText('No tasks match.')).toBeVisible();

    await page.getByRole('button', { name: 'Close search' }).click();
    await expect(page.getByRole('button', { name: 'Search tasks' })).toBeFocused();
    await expect(taskLinks).toHaveText([/^Reply to boss/, /^Reply to Sam/]);

    await chooseView(page, longName);
    await expect(viewTitle).toHaveAccessibleName(`View, ${longName}, 3 tasks`);

    for (let number = 1; number <= 28; number += 1) {
      const name = `Errand ${String(number).padStart(2, '0')}`;
      await createTaskView(page, name, { type: 'group', match: 'all', conditions: [] });
    }
    await page.reload();
    await chooseView(page, longName);
    await expect(viewTitle).toHaveAccessibleName(`View, ${longName}, 3 tasks`);
    await expect
      .poll(() =>
        readTaskViewsLayout(page, {
          parts: [
            viewTitle,
            page.getByRole('button', { name: 'Undo', exact: true }),
            page.getByRole('button', { name: 'Redo', exact: true }),
            page.getByRole('button', { name: 'Search tasks' }),
            page.getByRole('button', { name: 'More', exact: true }),
            taskLinks.first(),
          ],
          list: viewTitle,
          rows: viewTitle,
        })
      )
      .toEqual(laidOut);

    await openViews(page);
    await expect(viewRows).toHaveCount(33);
    await expect
      .poll(() => readTaskViewsLayout(page, { parts: [drawer], list: views, rows: viewRows }))
      .toEqual(laidOut);
    await views.getByRole('button', { name: 'Errand 28', exact: true }).scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        readTaskViewsLayout(page, { parts: [viewRows.last()], list: views, rows: viewRows })
      )
      .toEqual(laidOut);
    await views.getByRole('button', { name: 'Errand 28', exact: true }).click();
    await expect(drawer).toBeHidden();
    await expect(viewTitle).toHaveAccessibleName('View, Errand 28, 3 tasks');

    await openViews(page);
    await drawer.getByLabel('Find a view').fill('everything due this week for the house');
    await expect(viewRows).toHaveText(['All tasks3', 'Inbox0', 'Archived0', `${longName}3`]);
    await expect
      .poll(() => readTaskViewsLayout(page, { parts: [drawer], list: views, rows: viewRows }))
      .toEqual(laidOut);
  });
});
