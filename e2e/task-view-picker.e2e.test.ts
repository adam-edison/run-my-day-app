import { fillNewAccount } from './_fixtures/account';
import { readTaskViewsLayout } from './_fixtures/task-view-layout';
import { createTaskView } from './_fixtures/task-views';
import { expect, test } from './_fixtures/test-with-server';
import { addReadyTask } from './_fixtures/tasks';

test.use({ viewport: { width: 1280, height: 800 } });

test.describe('task view picker', () => {
  test('picks a view from the panel or the phone dialog, searches tasks, and fits in the easiest and hardest case', async ({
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
    const search = page.getByLabel('Search tasks');
    const viewTitle = page.getByRole('button', { name: /^View, / });
    const dialog = page.getByLabel('Choose a view');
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

    await expect(viewRows).toHaveText([
      'All tasks3',
      'Inbox0',
      'Archived0',
      'Replies2',
      `${longName}3`,
    ]);
    await expect(page.getByRole('heading', { name: 'All tasks' })).toBeVisible();
    await expect
      .poll(() =>
        readTaskViewsLayout(page, {
          parts: [views, search, taskLinks.first()],
          list: views,
          rows: viewRows,
        })
      )
      .toEqual(laidOut);

    await views.getByRole('button', { name: 'Replies', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Replies' })).toBeVisible();
    await expect(taskLinks).toHaveText([/^Reply to boss/, /^Reply to Sam/]);

    await search.fill('SAM');
    await expect(taskLinks).toHaveText([/^Reply to Sam/]);

    await search.fill('rent');
    await expect(page.getByText('No tasks match.')).toBeVisible();

    await views.getByRole('button', { name: 'All tasks', exact: true }).click();
    await expect(taskLinks).toHaveText([/^Pay rent/]);
    await search.fill('');
    await expect(taskLinks).toHaveCount(3);

    await page.setViewportSize({ width: 393, height: 659 });
    await expect(views).toBeHidden();
    await viewTitle.click();
    await expect(dialog).toBeVisible();
    await expect
      .poll(() => readTaskViewsLayout(page, { parts: [dialog], list: views, rows: viewRows }))
      .toEqual(laidOut);
    await views.getByRole('button', { name: longName, exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(viewTitle).toHaveAccessibleName(`View, ${longName}`);

    for (let number = 1; number <= 28; number += 1) {
      const name = `Errand ${String(number).padStart(2, '0')}`;
      await createTaskView(page, name, { type: 'group', match: 'all', conditions: [] });
    }
    await page.reload();
    await viewTitle.click();
    await views.getByRole('button', { name: longName, exact: true }).click();
    await expect(viewTitle).toHaveAccessibleName(`View, ${longName}`);

    for (const viewport of [{ width: 393, height: 659 }]) {
      await page.setViewportSize(viewport);
      await search.fill('Reply to boss and the whole team about the quarterly numbers');
      await expect(page.getByText('No tasks match.')).toBeVisible();
      await expect
        .poll(() =>
          readTaskViewsLayout(page, {
            parts: [viewTitle, search],
            list: viewTitle,
            rows: page.getByRole('heading', { name: longName }),
          })
        )
        .toEqual(laidOut);

      await viewTitle.click();
      await dialog.getByLabel('Find a view').fill('');
      await expect(viewRows).toHaveCount(33);
      await expect
        .poll(() => readTaskViewsLayout(page, { parts: [dialog], list: views, rows: viewRows }))
        .toEqual(laidOut);
      await views.getByRole('button', { name: 'Errand 28', exact: true }).scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          readTaskViewsLayout(page, {
            parts: [dialog.getByLabel('Find a view'), viewRows.last()],
            list: views,
            rows: viewRows,
          })
        )
        .toEqual(laidOut);
      await views.getByRole('button', { name: 'Errand 28', exact: true }).click();
      await expect(dialog).toBeHidden();
      await expect(viewTitle).toHaveAccessibleName('View, Errand 28');

      await viewTitle.click();
      await dialog.getByLabel('Find a view').fill('everything due this week for the house');
      await expect(viewRows).toHaveText(['All tasks3', 'Inbox0', 'Archived0', `${longName}3`]);
      await expect
        .poll(() => readTaskViewsLayout(page, { parts: [dialog], list: views, rows: viewRows }))
        .toEqual(laidOut);
      await views.getByRole('button', { name: longName, exact: true }).click();
      await expect(dialog).toBeHidden();
    }
  });
});
