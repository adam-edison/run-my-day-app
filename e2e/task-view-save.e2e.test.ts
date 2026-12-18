import { fillNewAccount } from './_fixtures/account';
import { readTaskViewsLayout, readWhichRowsAreOnOneLine } from './_fixtures/task-view-layout';
import { expect, test } from './_fixtures/test-with-server';
import { addReadyTask } from './_fixtures/tasks';

test.use({ viewport: { width: 1280, height: 800 } });

test.describe('saving task views', () => {
  test('sorts, saves a filtered view, saves its next sort change by itself, and fits the sort list and Save view dialog at desktop and phone widths and the save status at phone width', async ({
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
    const taskLinks = page.getByLabel('Tasks', { exact: true }).getByRole('link');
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

    await page.getByRole('button', { name: 'Filter', exact: true }).click();
    await filters.getByRole('button', { name: 'Add filter' }).click();
    await filters.getByLabel('Value').fill('reply');
    await page.getByRole('button', { name: 'Sort', exact: true }).click();
    await sorts.getByRole('button', { name: 'Add sort' }).click();
    await sorts.getByRole('button', { name: 'Direction, Ascending' }).click();
    await page.getByRole('menuitem', { name: 'Descending' }).click();
    await expect(taskLinks).toHaveText([/^Reply to Sam/, /^Reply to boss/]);
    await sorts.getByRole('button', { name: 'Add sort' }).click();
    await sorts.getByRole('button', { name: 'Sort field, Status' }).click();
    await page.getByRole('menuitem', { name: 'In a routine' }).click();

    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 393, height: 659 },
    ]) {
      await page.setViewportSize(viewport);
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
    }

    await sorts.getByRole('button', { name: 'Remove sort In a routine' }).click();
    await page.getByRole('button', { name: 'Save view' }).click();
    await dialog.getByLabel('Name').fill(longName);
    for (const viewport of [{ width: 393, height: 659 }]) {
      await page.setViewportSize(viewport);
      await expect
        .poll(() =>
          readTaskViewsLayout(page, {
            parts: [dialog],
            list: dialog,
            rows: dialog.getByRole('button', { name: 'Save' }),
          })
        )
        .toEqual(laidOut);
    }
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: `View, ${longName}` })).toBeVisible();

    await page.reload();
    await page.getByRole('button', { name: 'View, All tasks' }).click();
    await page
      .getByLabel('Views', { exact: true })
      .getByRole('button', { name: longName, exact: true })
      .click();
    await expect(taskLinks).toHaveText([/^Reply to Sam/, /^Reply to boss/]);
    await expect(page.getByRole('button', { name: 'Save view' })).toBeHidden();

    await page.getByRole('button', { name: 'Sort, 1 sort' }).click();
    await sorts.getByRole('button', { name: 'Direction, Descending' }).click();
    await page.getByRole('menuitem', { name: 'Ascending' }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Save view' })).toBeHidden();
    await expect
      .poll(() =>
        readTaskViewsLayout(page, {
          parts: [page.getByRole('status'), resetButton],
          list: page.getByRole('status'),
          rows: page.getByRole('status'),
        })
      )
      .toEqual(laidOut);

    await page.reload();
    await page.getByRole('button', { name: 'View, All tasks' }).click();
    await page
      .getByLabel('Views', { exact: true })
      .getByRole('button', { name: longName, exact: true })
      .click();
    await expect(taskLinks).toHaveText([/^Reply to boss/, /^Reply to Sam/]);
    await expect(resetButton).toBeHidden();
  });
});
