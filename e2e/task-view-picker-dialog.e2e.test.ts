import { fillNewAccount } from './_fixtures/account';
import { readTaskViewDialogPlace, readTaskViewsLayout } from './_fixtures/task-view-layout';
import { createTaskView } from './_fixtures/task-views';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('task view picker dialog on a phone', () => {
  test('opens just under the title with every view shown, and closes on Escape, a tap outside, or Close, returning focus to the title', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-view-picker-dialog@example.com',
      password: 'a-long-test-password',
    };
    const viewTitle = page.getByRole('button', { name: /^View, / });
    const dialog = page.getByRole('dialog', { name: 'Choose a view' });
    const views = dialog.getByLabel('Views', { exact: true });
    const viewRows = views.getByRole('button').filter({ hasText: /\S/ });
    const findBox = dialog.getByLabel('Find a view');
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
    await expect(viewTitle).toBeVisible();
    await createTaskView(page, 'Replies', { type: 'group', match: 'all', conditions: [] });
    await createTaskView(page, 'Bills', { type: 'group', match: 'all', conditions: [] });
    await page.reload();

    for (const viewport of [{ width: 393, height: 659 }]) {
      await page.setViewportSize(viewport);
      await viewTitle.click();
      await expect(dialog).toBeVisible();
      await expect(dialog).toBeFocused();
      await expect
        .poll(() => readTaskViewDialogPlace(page, viewTitle, dialog))
        .toEqual({ isJustUnderTheTitle: true, isOnScreen: true });
      await expect
        .poll(async () =>
          readTaskViewsLayout(page, {
            parts: [findBox, ...(await viewRows.all())],
            list: views,
            rows: viewRows,
          })
        )
        .toEqual(laidOut);
      await expect(viewRows).toHaveText([
        'All tasks0',
        'Inbox0',
        'Archived0',
        'Replies0',
        'Bills0',
      ]);

      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(viewTitle).toBeFocused();
    }

    await viewTitle.click();
    const dialogBox = await dialog.boundingBox();
    await page.mouse.click(180, (dialogBox?.y ?? 0) + (dialogBox?.height ?? 0) + 20);
    await expect(dialog).toBeHidden();
    await expect(viewTitle).toBeFocused();

    await viewTitle.click();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
    await expect(viewTitle).toBeFocused();
  });
});
