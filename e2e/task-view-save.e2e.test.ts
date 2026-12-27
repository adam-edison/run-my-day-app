import { fillNewAccount } from './_fixtures/account';
import { readTaskViewsLayout, readWhichRowsAreOnOneLine } from './_fixtures/task-view-layout';
import { expect, test } from './_fixtures/test-with-server';
import { addReadyTask, openPlan } from './_fixtures/tasks';
import { closeSheet, openFilters, openSorts } from './_fixtures/task-view-tools';

test.describe('saving task views', () => {
  test('fits the sort list, the Save view dialog, and the save status of a view with a long name at phone width', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-view-save@example.com',
      password: 'a-long-test-password',
    };
    const longName = 'Replies I owe the team before the end of the week';
    const filters = page.getByLabel('Filters', { exact: true });
    const sorts = page.getByLabel('Sorts', { exact: true });
    const sortButtons = sorts.getByRole('button');
    const dialog = page.getByRole('dialog', { name: 'Save view' });
    const resetButton = page.getByRole('button', { name: 'Reset' });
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

    await openFilters(page);
    await filters.getByRole('button', { name: 'Add filter' }).click();
    await filters.getByLabel('Value').fill('reply');
    await closeSheet(page);
    await openSorts(page);
    await sorts.getByRole('button', { name: 'Add sort' }).click();
    await sorts.getByRole('button', { name: 'Direction, Ascending' }).click();
    await page.getByRole('menuitem', { name: 'Descending' }).click();
    await sorts.getByRole('button', { name: 'Add sort' }).click();
    await sorts.getByRole('button', { name: 'Sort field, Status' }).click();
    await page.getByRole('menuitem', { name: 'In a routine' }).click();

    await expect
      .poll(async () =>
        readTaskViewsLayout(page, {
          parts: await sortButtons.all(),
          list: sorts,
          rows: sortButtons.filter({ hasText: /\S/ }),
        })
      )
      .toEqual(laidOut);
    expect(
      await readWhichRowsAreOnOneLine(sorts.getByRole('button', { name: /^Remove sort / }))
    ).toEqual([true, true]);

    await sorts.getByRole('button', { name: 'Remove sort In a routine' }).click();
    await closeSheet(page);
    await page.getByRole('button', { name: 'Save view' }).click();
    await dialog.getByLabel('Name').fill(longName);
    await expect
      .poll(() =>
        readTaskViewsLayout(page, {
          parts: [dialog],
          list: dialog,
          rows: dialog.getByRole('button', { name: 'Save' }),
        })
      )
      .toEqual(laidOut);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: `View, ${longName}, 2 tasks` })).toBeVisible();

    await page.getByRole('button', { name: '1 sort' }).click();
    await sorts.getByRole('button', { name: 'Direction, Descending' }).click();
    await page.getByRole('menuitem', { name: 'Ascending' }).click();
    await closeSheet(page);
    const saveStatus = page.getByRole('status').filter({ hasText: 'All changes saved' });
    await expect(saveStatus).toBeVisible();
    await expect
      .poll(() =>
        readTaskViewsLayout(page, {
          parts: [saveStatus, resetButton],
          list: saveStatus,
          rows: saveStatus,
        })
      )
      .toEqual(laidOut);
  });
});
