import { chooseFromAccountMenu, createAccount, fillNewAccount } from './_fixtures/account';
import { holdNextRequest } from './_fixtures/held-request';
import { openHistorySearch } from './_fixtures/history';
import { bottomEdge } from './_fixtures/layout';
import { addRoutine, addTask } from './_fixtures/routine-run';
import { readBox } from './_fixtures/boxes';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { expect, test } from './_fixtures/test-with-server';

const historyList = '**/rpc/activityLog/list';

test.describe('History page while it loads, fails, or shows a run', () => {
  test('offers Try again after a failed load, keeps the rows while they load again, and loads by itself when the connection returns', async ({
    page,
    context,
  }) => {
    const rows = page.getByRole('list', { name: 'History' }).getByRole('listitem');
    const failed = page.getByText('Your history could not be loaded.');
    const areas = page.getByRole('tablist', { name: 'Areas' });
    await createAccount(page, 'history-states@example.com');
    await addTask(page, { title: 'Pay rent' });

    await page.reload();
    await expect(page.getByRole('link', { name: 'Pay rent', exact: true })).toBeVisible();
    await page.waitForLoadState('networkidle');
    await page.route(historyList, route => route.fulfill({ status: 503, body: '' }));
    await areas.getByRole('tab', { name: 'Progress' }).click();
    await expect(failed).toBeVisible();
    await page.unroute(historyList);
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(rows).toHaveCount(1);

    await areas.getByRole('tab', { name: 'Plan' }).click();
    await addTask(page, { title: 'Call the bank' });
    const release = await holdNextRequest(page, historyList);
    await areas.getByRole('tab', { name: 'Progress' }).click();
    await expect(rows).toHaveCount(1);
    await expect(page.getByText('Loading your history…')).toHaveCount(0);
    await release();
    await expect(rows).toHaveCount(2);

    await areas.getByRole('tab', { name: 'Plan' }).click();
    await context.setOffline(true);
    await areas.getByRole('tab', { name: 'Progress' }).click();
    await expect(failed).toBeVisible();
    await context.setOffline(false);
    await expect(rows).toHaveCount(2, { timeout: 15_000 });
  });

  test('shows no row of the last account while the history of a new account loads', async ({
    page,
  }) => {
    const rows = page.getByRole('list', { name: 'History' }).getByRole('listitem');
    const progress = page.getByRole('tab', { name: 'Progress' });
    await createAccount(page, 'history-first-account@example.com');
    await addTask(page, { title: 'Pay rent' });
    await progress.click();
    await expect(rows).toHaveCount(1);
    await chooseFromAccountMenu(page, 'Sign out');
    await expect(page.getByRole('form', { name: 'Sign in' })).toBeVisible();

    await page.getByRole('link', { name: 'Create an account' }).click();
    await fillNewAccount(page, {
      name: 'Grace',
      email: 'history-second-account@example.com',
      password: 'a-long-test-password',
    });
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();
    const release = await holdNextRequest(page, historyList);
    await progress.click();

    await expect(page.getByText('Loading your history…')).toBeVisible();
    await expect(rows).toHaveCount(0);
    await release();
    await expect(page.getByText('Nothing has happened yet.')).toBeVisible();
  });

  test('replaces the date range with the search field, and gives the search button the focus after the search closes', async ({
    page,
  }, testInfo) => {
    const rows = page.getByRole('list', { name: 'History' }).getByRole('listitem');
    const range = page.getByRole('button', { name: 'Date range, Last 7 days' });
    await createAccount(page, 'history-search-line@example.com');
    await addTask(page, { title: 'Pay rent' });
    await addTask(page, { title: 'Call the bank' });
    await page.goto('/history');
    await expect(rows).toHaveCount(2);

    const search = await openHistorySearch(page);
    await expect(search).toBeFocused();
    await expect(range).toBeHidden();
    await page.keyboard.type('bank');
    await expect(rows).toHaveCount(1);
    await expect(rows).toContainText('Call the bank');
    await savePullRequestScreenshot(page, testInfo, '05-history-search');

    await page.getByRole('button', { name: 'Close search' }).click();
    await expect(rows).toHaveCount(2);
    await expect(range).toBeVisible();
    await expect(page.getByRole('button', { name: 'Search history' })).toBeFocused();
  });

  test('keeps the last row clear of the bar of a running routine', async ({ page }) => {
    const rows = page.getByRole('list', { name: 'History' }).getByRole('listitem');
    await createAccount(page, 'history-run-bar@example.com');
    const shower = await addTask(page, { title: 'Shower' });
    for (let number = 1; number <= 11; number += 1) {
      await addTask(page, { title: `Task ${number}` });
    }
    await addRoutine(page, 'Morning routine', [shower]);
    await page.goto('/routines');
    await page.getByRole('button', { name: 'Start Morning routine' }).click();
    await page.getByRole('button', { name: 'Minimize routine' }).click();
    await page.getByRole('tab', { name: 'Progress' }).click();
    const runBar = page.getByRole('link', { name: /^Open the run of / });
    await expect(runBar).toBeVisible();
    await expect(rows.first()).toBeVisible();

    await page.mouse.move(200, 300);
    await page.mouse.wheel(0, 5000);

    await expect(rows.last()).toContainText('Shower');
    const runBarTop = (await readBox(runBar)).y;
    await expect.poll(() => bottomEdge(rows.last())).toBeLessThanOrEqual(runBarTop);
  });
});
