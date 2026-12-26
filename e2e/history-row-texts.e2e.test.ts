import { createAccount } from './_fixtures/account';
import { isInsideScreen, isPageInsideScreenWidth } from './_fixtures/boxes';
import { historyField, historyRow, openHistoryEntry } from './_fixtures/history';
import { readHistoryRows } from './_fixtures/history-layout';
import { addTask } from './_fixtures/routine-run';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { checkOffStep, openTask } from './_fixtures/step-groups';
import { countShownLines } from './_fixtures/task-list-rows';
import { completeAllSteps, openHistory } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

const oneLineRows = { heights: [50], areTextsApart: true, areTextsInsideRows: true };

test.describe('texts of History rows', () => {
  test('shows a finished loop, the new status of a task, and no row for a completion that was undone', async ({
    page,
  }, testInfo) => {
    const longTitle = `Workout ${'with a long name '.repeat(20)}`.trim();
    const list = page.getByRole('list', { name: 'History' });
    await createAccount(page, 'history-row-texts@example.com');
    const workout = await addTask(page, {
      title: longTitle,
      steps: [{ title: longTitle, estimateSeconds: 60, loopCount: 999 }],
    });
    const rent = await addTask(page, { title: 'Pay rent' });
    await openTask(page, workout);
    await checkOffStep(page, longTitle, '100');
    await expect(page.getByText('1 of 999', { exact: true })).toBeVisible();
    await openTask(page, rent);
    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();

    await openHistory(page);
    const loop = { title: longTitle, change: 'Loop 1 of 999 finished', kind: 'Step' };
    await expect(historyRow(page, loop)).toBeVisible();
    await expect(historyRow(page, { title: 'Pay rent', change: 'Done' })).toHaveCount(0);
    expect(await readHistoryRows(list)).toMatchObject(oneLineRows);
    expect(await isPageInsideScreenWidth(page)).toBe(true);

    await openTask(page, rent);
    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await openHistory(page);
    const done = await openHistoryEntry(page, { title: 'Pay rent', change: 'Done', kind: 'Task' });
    await expect(historyField(done, 'Status')).toHaveText('StatusBeforeReadyAfterDone');
    await savePullRequestScreenshot(page, testInfo, '01-history-details-of-a-status');
    await page.keyboard.press('Escape');
    await expect(done).toBeHidden();
    await expect(
      historyRow(page, { title: 'Pay rent', change: 'Done', kind: 'Task' })
    ).toBeFocused();
  });

  test('keeps the rows of a 2,000-character comment one line tall, and its title in the details at two lines', async ({
    page,
  }, testInfo) => {
    const longText = 'Ask about the fees. '.repeat(100).trim();
    const list = page.getByRole('list', { name: 'History' });
    const comments = page.getByRole('group', { name: 'Comments' });
    await createAccount(page, 'history-long-comment-rows@example.com');
    const bank = await addTask(page, { title: 'Call the bank' });
    await openTask(page, bank);
    await comments.getByLabel('New comment').fill(longText);
    await comments.getByRole('button', { name: 'Add comment' }).click();
    await expect(comments.getByRole('listitem')).toHaveCount(1);
    await openTask(page, bank);
    await comments.getByRole('button', { name: 'Edit comment' }).click();
    await comments.getByRole('textbox', { name: 'Comment text' }).fill(`Tomorrow: ${longText}`);
    await comments.getByRole('button', { name: 'Save' }).click();
    await expect(comments.getByRole('listitem')).toContainText('Tomorrow: ');
    await openHistory(page);

    await expect(historyRow(page, { title: longText, change: 'Added' })).toBeVisible();
    await expect(
      historyRow(page, { title: `Tomorrow: ${longText}`, change: 'Edited' })
    ).toBeVisible();
    expect(await readHistoryRows(list)).toMatchObject(oneLineRows);
    await savePullRequestScreenshot(page, testInfo, '01-history-long-comment');

    const added = await openHistoryEntry(page, { title: longText, change: 'Added' });
    await expect(historyField(added, 'Task')).toHaveText('TaskCall the bank');
    expect(await countShownLines(added.getByRole('heading'))).toBe(2);
    expect(await isInsideScreen(page, added)).toBe(true);
    await savePullRequestScreenshot(page, testInfo, '02-history-long-comment-details');
  });
});
