import { fillNewAccount } from './_fixtures/account';
import { isInsideScreen } from './_fixtures/boxes';
import { readWhichRowsAreOnOneLine, readTaskViewsLayout } from './_fixtures/task-view-layout';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 1280, height: 800 } });

test.describe('task view filters', () => {
  test('narrows the list live with filters and a group, and fits in the easiest and hardest case', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-view-filters@example.com',
      password: 'a-long-test-password',
    };
    const filters = page.getByLabel('Filters', { exact: true });
    const filterButtons = filters.getByRole('button');
    const labeledButtons = filterButtons.filter({ hasText: /\S/ });
    const taskLinks = page.getByLabel('Tasks', { exact: true }).getByRole('link');
    const matchCount = filters.getByText(/^\d+ of \d+ tasks match$/);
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
      await page.getByLabel('Task title').fill(title);
      await page.getByLabel('Task title').press('Enter');
      await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
    }

    await page.getByRole('button', { name: 'Filter', exact: true }).click();
    await filters.getByRole('button', { name: 'Add filter' }).click();
    await expect(matchCount).toHaveText('3 of 3 tasks match');
    await filters.getByLabel('Value').fill('reply');
    await expect(matchCount).toHaveText('2 of 3 tasks match');
    await expect(taskLinks).toHaveText([/^Reply to boss/, /^Reply to Sam/]);
    await expect(page.getByRole('button', { name: 'Filter, 1 filter' })).toBeVisible();

    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 393, height: 659 },
    ]) {
      await page.setViewportSize(viewport);
      await expect
        .poll(async () =>
          readTaskViewsLayout(page, {
            parts: await filterButtons.all(),
            list: filters,
            rows: labeledButtons,
          })
        )
        .toEqual(laidOut);
    }

    await filters.getByRole('button', { name: 'Add group' }).click();
    const group = filters.getByLabel('Filter group');
    await group.getByRole('button', { name: 'Field, Title' }).click();
    await page.getByRole('menuitem', { name: 'Status' }).click();
    await group.getByRole('button', { name: 'Condition, is' }).click();
    await page.getByRole('menuitem', { name: 'is any of' }).click();
    for (const status of ['Inbox', 'Backlog', 'Ready', 'Started', 'Done', 'Canceled']) {
      await group.getByRole('button', { name: status, exact: true }).click();
    }
    await group.getByRole('button', { name: 'Add filter' }).click();
    await group.getByRole('button', { name: 'And or Or, And' }).click();
    await page.getByRole('menuitem', { name: 'Or' }).click();
    await group.getByRole('button', { name: 'Field, Title' }).click();
    await page.getByRole('menuitem', { name: 'Created' }).click();
    await group.getByRole('button', { name: 'Date, Today' }).click();
    await page.getByRole('menuitem', { name: 'One week from today' }).click();
    await expect(matchCount).toHaveText('2 of 3 tasks match');
    await expect(page.getByRole('button', { name: 'Filter, 3 filters' })).toBeVisible();

    for (const viewport of [{ width: 393, height: 659 }]) {
      await page.setViewportSize(viewport);
      await expect
        .poll(() =>
          readTaskViewsLayout(page, {
            parts: [],
            list: filters,
            rows: labeledButtons,
          })
        )
        .toEqual(laidOut);
      expect(
        await readWhichRowsAreOnOneLine(filters.getByRole('button', { name: /^Remove filter / }))
      ).toEqual([true, true, true]);
      for (const button of await filterButtons.all()) {
        await button.scrollIntoViewIfNeeded();
        expect(
          await readTaskViewsLayout(page, { parts: [button], list: filters, rows: button })
        ).toMatchObject({ arePartsOnScreen: true, isPageInsideScreenWidth: true });
      }
    }

    await page.setViewportSize({ width: 393, height: 659 });
    const fieldButton = filters.getByRole('button', { name: 'Field, Title' });
    await fieldButton.scrollIntoViewIfNeeded();
    await fieldButton.click();
    const fieldMenu = page.getByRole('menu', { name: 'Field' });
    await expect(fieldMenu.locator('..')).not.toHaveCSS('opacity', '0');
    expect(await isInsideScreen(page, fieldMenu)).toBe(true);
    await page.keyboard.press('Escape');

    await filters.getByRole('button', { name: 'Clear' }).click();
    await expect(taskLinks).toHaveCount(3);
    await expect(page.getByRole('button', { name: 'Filter', exact: true })).toBeVisible();
  });
});
