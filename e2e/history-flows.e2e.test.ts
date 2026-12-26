import {
  chooseFromAccountMenu,
  createAccount,
  endAccountSessions,
  fillSignIn,
} from './_fixtures/account';
import {
  isBoxLeftOf,
  isEachInsideWidth,
  isInsideScreen,
  isPageInsideScreenWidth,
  readBox,
} from './_fixtures/boxes';
import { dayFromUserToday, toIsoDate } from './_fixtures/dates';
import { historyField, historyRow, openHistoryEntry } from './_fixtures/history';
import { readHistoryRows } from './_fixtures/history-layout';
import { addTask, saveTask } from './_fixtures/routine-run';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { expect, test } from './_fixtures/test-with-server';

test.describe('History with changes from elsewhere and long texts', () => {
  test('shows a rename from another device when the page shows again, and keeps the rows and the filter after Back and Forward', async ({
    page,
  }) => {
    const list = page.getByRole('list', { name: 'History' });
    const rows = list.getByRole('listitem');
    const kinds = page.getByRole('group', { name: 'Show' });
    const areas = page.getByRole('tablist', { name: 'Areas' });
    await createAccount(page, 'history-other-device@example.com');
    const rent = await addTask(page, { title: 'Pay rent' });
    await addTask(page, { title: 'Pay rent' });
    await areas.getByRole('tab', { name: 'Progress' }).click();
    await expect(historyRow(page, { title: 'Pay rent', change: 'Added' })).toHaveCount(2);

    const details = await openHistoryEntry(page, { title: 'Pay rent', change: 'Added' });
    await saveTask(page, rent, { title: 'Pay December rent' });
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect(list.getByText('Pay December rent')).toHaveCount(2);
    await expect(details).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(
      historyRow(page, { title: 'Pay December rent', change: 'Edited', kind: 'Task' })
    ).toBeVisible();
    await expect(historyRow(page, { title: 'Pay rent', change: 'Added' })).toHaveCount(2);

    await kinds.getByRole('button', { name: 'Tasks', exact: true }).click();
    await expect(rows).toHaveCount(3);
    await chooseFromAccountMenu(page, 'Settings');
    await expect(page).toHaveURL('/settings');
    await page.goBack();
    await expect(page).toHaveURL('/history');
    await expect(rows).toHaveCount(3);
    await page.goForward();
    await expect(page).toHaveURL('/settings');
    await page.goBack();
    await expect(rows).toHaveCount(3);
  });

  test('keeps the details open when a load fails behind them, and closed after the next load', async ({
    page,
  }) => {
    const historyList = '**/rpc/activityLog/list';
    const failed = page.getByText('Your history could not be loaded.');
    const added = { title: 'Pay rent', change: 'Added' };
    await createAccount(page, 'history-details-failed-load@example.com');
    await addTask(page, { title: 'Pay rent' });
    await page.goto('/history');
    const details = await openHistoryEntry(page, added);

    await page.route(historyList, route => route.fulfill({ status: 503, body: '' }));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect(failed).toBeAttached();
    await expect(details).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(details).toBeHidden();
    await page.unroute(historyList);
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

    await expect(historyRow(page, added)).toBeVisible();
    await expect(details).toBeHidden();
  });

  test('sends the user to sign in after the session ends, and shows the rows after the sign-in', async ({
    page,
    baseURL,
  }) => {
    const email = 'history-session@example.com';
    const account = { name: 'Ada', email, password: 'a-long-test-password' };
    const rows = page.getByRole('list', { name: 'History' }).getByRole('listitem');
    await createAccount(page, email);
    await addTask(page, { title: 'Pay rent' });
    await page.goto('/history');
    await expect(rows).toHaveCount(1);

    await endAccountSessions(baseURL ?? '', account);
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

    await expect(page.getByRole('form', { name: 'Sign in' })).toBeVisible();
    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL('/history');
    await expect(rows).toHaveCount(1);
  });

  test('fits the details of a task with every field changed and a long unbroken title, and scrolls to the last field', async ({
    page,
  }, testInfo) => {
    const longTitle = 'Donaudampfschifffahrt'.repeat(12);
    const list = page.getByRole('list', { name: 'History' });
    await createAccount(page, 'history-every-field@example.com');
    const task = await addTask(page, { title: 'Pay rent' });
    await saveTask(page, task, {
      title: longTitle,
      steps: [
        { title: 'Log in to the bank', estimateSeconds: 300 },
        { title: longTitle, estimateSeconds: 600 },
      ],
      due: { date: toIsoDate(dayFromUserToday(400)), time: '09:30', isOptional: false },
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'weekly', interval: 2, days: ['monday', 'thursday'] },
        ends: { type: 'afterCount', count: 5, completedCount: 0 },
      },
      priority: 'high',
      notes: 'Transfer from checking. '.repeat(40),
    });
    await page.goto('/history');
    await expect(
      historyRow(page, { title: longTitle, change: 'Edited', kind: 'Task' })
    ).toBeVisible();
    expect(await readHistoryRows(list)).toMatchObject({
      heights: [50],
      areTextsApart: true,
      areTextsInsideRows: true,
    });
    await savePullRequestScreenshot(page, testInfo, '01-history-long-title');

    const details = await openHistoryEntry(page, {
      title: longTitle,
      change: 'Edited',
      kind: 'Task',
    });
    for (const field of ['Title', 'Priority', 'Due', 'Repeat', 'Notes']) {
      await expect(historyField(details, field)).toHaveText(/Before.*After/s);
    }
    expect(await isInsideScreen(page, details)).toBe(true);
    expect(await isEachInsideWidth(details.getByText(/./), details)).toBe(true);
    const heading = await readBox(details.getByRole('heading'));
    const close = await readBox(details.getByRole('button', { name: 'Close' }));
    expect(isBoxLeftOf(heading, close)).toBe(true);
    expect(await isPageInsideScreenWidth(page)).toBe(true);
    await savePullRequestScreenshot(page, testInfo, '02-history-details-of-an-edit');
    await details.getByRole('group').last().scrollIntoViewIfNeeded();
    await expect(details.getByRole('group').last()).toBeInViewport();
    await savePullRequestScreenshot(page, testInfo, '03-history-details-of-an-edit-end');
  });
});
