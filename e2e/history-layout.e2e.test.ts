import { createAccount } from './_fixtures/account';
import { hasLevelCenters, readBox } from './_fixtures/boxes';
import { dayFromToday, toIsoDate, toWeekdayAndDayLabel } from './_fixtures/dates';
import { historyRow, openHistoryEntry, openHistorySearch } from './_fixtures/history';
import { moveThroughHistoryByTab } from './_fixtures/history-focus';
import { readTopDay, scrollList } from './_fixtures/history-layout';
import { commentField, commentRows, openNotesPage, writeComment } from './_fixtures/notes-page';
import { addTask, saveTask } from './_fixtures/routine-run';
import type { CreatedTask } from './_fixtures/routine-run.domain';
import { checkScreen } from './_fixtures/screen-fit';
import { checkOffStep, openTask } from './_fixtures/step-groups';
import { completeTaskThroughApi } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test('nothing on the History page or in the details of its rows is cut off, overlaps, or lies under a bar', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const longWord = 'Donaudampfschifffahrt'.repeat(9);
  const longComment = 'Ask about the fees. '.repeat(100).trim();
  const list = page.getByRole('list', { name: 'History' });
  const kinds = page.getByRole('group', { name: 'Show' });
  const details = page.getByRole('dialog');
  let rent: CreatedTask = { id: '', steps: [] };

  await checkScreen(page, 'History before anything happened', async () => {
    await createAccount(page, 'history-layout@example.com');
    await page.goto('/history');
    await expect(page.getByText('Nothing has happened yet.')).toBeVisible();
  });

  await checkScreen(page, 'History with long titles, loops, and comments', async () => {
    for (let number = 1; number <= 7; number += 1) {
      await addTask(page, { title: `Task ${number}` });
    }
    const steps = [{ title: longWord, estimateSeconds: 60, loopCount: 999 }];
    await openTask(page, await addTask(page, { title: longWord, steps }));
    await checkOffStep(page, longWord, '100');
    await expect(page.getByText('1 of 999', { exact: true })).toBeVisible();
    rent = await addTask(page, { title: 'Pay rent' });
    await openTask(page, rent);
    await openNotesPage(page);
    await writeComment(page, longComment);
    await openTask(page, rent);
    await openNotesPage(page);
    await commentRows(page).getByRole('region').click();
    const saved = page.waitForResponse('**/rpc/taskComments/edit');
    await commentField(page).fill(`Tomorrow: ${longComment}`);
    await commentField(page).press('Escape');
    await saved;
    await saveTask(page, rent, {
      title: longWord,
      steps: [
        { title: 'Log in to the bank', estimateSeconds: 300 },
        { title: longWord, estimateSeconds: 600 },
      ],
      due: { date: toIsoDate(dayFromToday(400)), time: '09:30', isOptional: false },
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'weekly', interval: 2, days: ['monday', 'thursday'] },
        ends: { type: 'afterCount', count: 5, completedCount: 0 },
      },
      priority: 'high',
      notes: 'Transfer from checking. '.repeat(40),
      extraCompletions: true,
    });
    await page.goto('/history');
    await expect(historyRow(page, { title: longWord, change: 'Edited' }).first()).toBeVisible();
    await expect(
      historyRow(page, { title: longWord, change: 'Loop 1 of 999 finished' })
    ).toBeVisible();
  });

  await test.step('the day stays at the top while its rows scroll', async () => {
    const today = `Today, ${toWeekdayAndDayLabel(dayFromToday(0))}`;
    await scrollList(list, 0);
    expect(await readTopDay(list)).toBe(today);
    await scrollList(list, 130);
    await expect.poll(() => list.evaluate(element => element.scrollTop)).toBe(130);
    expect(await readTopDay(list)).toBe(today);
  });

  await test.step('the filters are at least 44 pixels high, and the kinds are in one row', async () => {
    const range = page.getByRole('button', { name: /^Date range, / });
    const search = page.getByRole('button', { name: 'Search history' });
    const controls = [range, search, ...(await kinds.getByRole('button').all())];
    const boxes = await Promise.all(controls.map(control => readBox(control)));
    expect(boxes).toHaveLength(8);
    expect(hasLevelCenters(boxes.slice(2))).toBe(true);
    expect(Math.min(...boxes.map(box => box.height))).toBeGreaterThanOrEqual(44);
  });

  await test.step('the row with the focus stays clear of the day and the bottom bar', () =>
    moveThroughHistoryByTab(page));

  await checkScreen(page, 'the details of an edit of every field', async () => {
    await openHistoryEntry(page, { title: longWord, change: 'Edited', kind: 'Task' });
    await expect(details.getByRole('group', { name: 'Notes', exact: true })).toBeAttached();
  });
  await details.getByRole('button', { name: 'Close' }).click();

  await checkScreen(page, 'the details of a comment of 2,000 letters', async () => {
    await openHistoryEntry(page, { title: `Tomorrow: ${longComment}`, change: 'Edited' });
    await expect(details.getByRole('button', { name: 'Scroll to the bottom' })).toBeVisible();
  });
  await details.getByRole('button', { name: 'Close' }).click();

  await checkScreen(page, 'an extra completion of a task with a long title', async () => {
    await completeTaskThroughApi(page, rent.id);
    await page.goto('/history');
    const row = historyRow(page, { title: longWord, change: 'Extra completion' });
    await expect(row.getByText('Extra completion')).toBeInViewport({ ratio: 1 });
  });

  await checkScreen(page, 'the menu of date ranges', async () => {
    await page.getByRole('button', { name: /^Date range, / }).click();
    await expect(page.getByRole('menu', { name: 'Date range' })).toBeVisible();
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'a filter without matches', async () => {
    await kinds.getByRole('button', { name: 'Metrics', exact: true }).click();
    await expect(page.getByText('Nothing matches the search and filters.')).toBeVisible();
  });
  await kinds.getByRole('button', { name: 'All', exact: true }).click();

  await checkScreen(page, 'an open search', async () => {
    const search = await openHistorySearch(page);
    await search.fill('added');
    await expect(list.getByRole('listitem').first()).toBeVisible();
  });
});
