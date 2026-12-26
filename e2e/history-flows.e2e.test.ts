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
import { pressTabUntilFocused } from './_fixtures/repeat-count';
import { addTask, saveTask } from './_fixtures/routine-run';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { expect, test } from './_fixtures/test-with-server';

test.describe('History by keyboard, by touch, and with changes from elsewhere', () => {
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
    await savePullRequestScreenshot(page, testInfo, '09-history-long-title');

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
    await savePullRequestScreenshot(page, testInfo, '10-history-every-field');
    await details.getByRole('group').last().scrollIntoViewIfNeeded();
    await expect(details.getByRole('group').last()).toBeInViewport();
    await savePullRequestScreenshot(page, testInfo, '11-history-every-field-end');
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
