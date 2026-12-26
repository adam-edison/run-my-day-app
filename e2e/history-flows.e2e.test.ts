import { createAccount } from './_fixtures/account';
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

test.describe('History with long texts', () => {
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
