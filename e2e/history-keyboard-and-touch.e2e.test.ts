import { blockChangeStream } from './_fixtures/change-stream';
import { createAccount } from './_fixtures/account';
import { readBox } from './_fixtures/boxes';
import { historyRow } from './_fixtures/history';
import { bottomEdge } from './_fixtures/layout';
import { pressTabUntilFocused } from './_fixtures/repeat-count';
import { addTask } from './_fixtures/routine-run';
import { expect, test } from './_fixtures/test-with-server';

test.describe('History by keyboard', () => {
  test('chooses a range, a filter, a search, and a row by keyboard alone', async ({ page }) => {
    const rows = page.getByRole('list', { name: 'History' }).getByRole('listitem');
    const range = page.getByRole('button', { name: /^Date range, / });
    const menu = page.getByRole('menu', { name: 'Date range' });
    const search = page.getByRole('button', { name: 'Search history' });
    const tasks = page.getByRole('button', { name: 'Tasks', exact: true });
    const details = page.getByRole('dialog', { name: 'Pay rent' });
    await createAccount(page, 'history-keyboard@example.com');
    await addTask(page, { title: 'Call the bank' });
    await addTask(page, { title: 'Pay rent' });
    await page.goto('/history');
    await expect(rows).toHaveCount(2);

    await pressTabUntilFocused(page, range);
    await page.keyboard.press('Enter');
    await expect(menu.getByRole('menuitem', { name: 'Last 7 days' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(menu).toBeHidden();
    await expect(range).toHaveAccessibleName('Date range, All time');
    await expect(range).toBeFocused();

    await pressTabUntilFocused(page, search);
    await page.keyboard.press('Enter');
    await page.keyboard.type('rent');
    await expect(rows).toHaveCount(1);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Close search' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(search).toBeFocused();
    await expect(rows).toHaveCount(2);

    await pressTabUntilFocused(page, tasks);
    await page.keyboard.press('Enter');
    await expect(tasks).toHaveAttribute('aria-pressed', 'true');

    const row = historyRow(page, { title: 'Pay rent', change: 'Added' });
    await pressTabUntilFocused(page, row);
    await page.keyboard.press('Enter');
    await expect(details).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(details).toBeHidden();
    await expect(row).toBeFocused();
  });

  test('keeps the focused row clear of the day header and the bottom bar while Tab and Shift+Tab move through a long list, and loads again by keyboard', async ({
    page,
  }) => {
    const historyList = '**/rpc/activityLog/list';
    const list = page.getByRole('list', { name: 'History' });
    const areas = page.getByRole('tablist', { name: 'Areas' });
    const tryAgain = page.getByRole('button', { name: 'Try again' });
    await createAccount(page, 'history-tab-rows@example.com');
    for (let number = 1; number <= 24; number += 1) {
      await addTask(page, { title: `Task ${number}` });
    }
    await blockChangeStream(page);
    await page.reload();
    await expect(page.getByRole('link', { name: 'Task 1', exact: true })).toBeVisible();
    await page.waitForLoadState('networkidle');
    await page.route(historyList, route => route.fulfill({ status: 503, body: '' }));
    await areas.getByRole('tab', { name: 'Progress' }).click();
    await expect(tryAgain).toBeVisible();
    await page.unroute(historyList);
    await pressTabUntilFocused(page, tryAgain);
    await page.keyboard.press('Enter');
    await pressTabUntilFocused(page, historyRow(page, { title: 'Task 24', change: 'Added' }));

    for (let number = 23; number >= 1; number -= 1) {
      const row = historyRow(page, { title: `Task ${number}`, change: 'Added' });
      await expect(row).toBeAttached();
      await page.keyboard.press('Tab');
      await expect(row).toBeFocused();
      await expect.poll(() => bottomEdge(row)).toBeLessThanOrEqual((await readBox(areas)).y);
    }
    const headerBottom = (await readBox(list)).y + 31;
    for (let number = 2; number <= 24; number += 1) {
      const row = historyRow(page, { title: `Task ${number}`, change: 'Added' });
      await expect(row).toBeAttached();
      await page.keyboard.press('Shift+Tab');
      await expect(row).toBeFocused();
      await expect
        .poll(async () => (await readBox(row)).y)
        .toBeGreaterThanOrEqual(headerBottom - 1);
    }
  });
});

test.describe('History by touch', () => {
  test.use({ hasTouch: true });

  test('chooses a range, a filter, a search, and a row by touch', async ({ page }) => {
    const rows = page.getByRole('list', { name: 'History' }).getByRole('listitem');
    const range = page.getByRole('button', { name: /^Date range, / });
    const steps = page.getByRole('button', { name: 'Steps', exact: true });
    const all = page.getByRole('button', { name: 'All', exact: true });
    const details = page.getByRole('dialog', { name: 'Pay rent' });
    await createAccount(page, 'history-touch@example.com');
    await addTask(page, { title: 'Call the bank' });
    await addTask(page, { title: 'Pay rent' });
    await page.goto('/history');
    await expect(rows).toHaveCount(2);

    await range.tap();
    await page.getByRole('menuitem', { name: 'Today' }).tap();
    await expect(range).toHaveAccessibleName('Date range, Today');
    await steps.tap();
    await expect(page.getByText('Nothing matches the search and filters.')).toBeVisible();
    await all.tap();
    await page.getByRole('button', { name: 'Search history' }).tap();
    await page.getByRole('textbox', { name: 'Search history' }).fill('rent');
    await expect(rows).toHaveCount(1);
    await historyRow(page, { title: 'Pay rent', change: 'Added' }).tap();
    await expect(details).toBeVisible();
    await details.getByRole('button', { name: 'Close' }).tap();
    await expect(details).toBeHidden();
    await page.getByRole('button', { name: 'Close search' }).tap();
    await expect(rows).toHaveCount(2);
  });
});
