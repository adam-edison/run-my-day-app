import {
  commentField,
  commentRows,
  leaveNotesPage,
  openNotesPage,
  writeComment,
} from './_fixtures/notes-page';
import { createAccount } from './_fixtures/account';
import { isInsideScreen, isPageInsideScreenWidth } from './_fixtures/boxes';
import { historyField, historyRow, openHistoryEntry } from './_fixtures/history';
import { readHistoryRows } from './_fixtures/history-layout';
import { addTask } from './_fixtures/routine-run';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { checkOffStep, openTask } from './_fixtures/step-groups';
import { countShownLines } from './_fixtures/task-list-rows';
import { openHistory } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

const oneLineRows = { heights: [50], areTextsApart: true, areTextsInsideRows: true };

test.describe('texts of History rows', () => {
  test('keeps the rows of a finished loop with a long title and of a 2,000-character comment one line tall, and the title of the comment in the details at two lines', async ({
    page,
  }, testInfo) => {
    const longText = 'Ask about the fees. '.repeat(100).trim();
    const longTitle = `Workout ${'with a long name '.repeat(20)}`.trim();
    const loop = { title: longTitle, change: 'Loop 1 of 999 finished', kind: 'Step' };
    const list = page.getByRole('list', { name: 'History' });
    await createAccount(page, 'history-long-comment-rows@example.com');
    const workout = await addTask(page, {
      title: longTitle,
      steps: [{ title: longTitle, estimateSeconds: 60, loopCount: 999 }],
    });
    await openTask(page, workout);
    await checkOffStep(page, longTitle, '100');
    await expect(page.getByText('1 of 999', { exact: true })).toBeVisible();
    const bank = await addTask(page, { title: 'Call the bank' });
    await openTask(page, bank);
    await openNotesPage(page);
    await writeComment(page, longText);
    await openTask(page, bank);
    await openNotesPage(page);
    await commentRows(page).getByRole('region').click();
    const saved = page.waitForResponse('**/rpc/taskComments/edit');
    await commentField(page).fill(`Tomorrow: ${longText}`);
    await commentField(page).press('Escape');
    await saved;
    await expect(commentRows(page)).toContainText('Tomorrow: ');
    await leaveNotesPage(page);
    await openHistory(page);

    await expect(historyRow(page, { title: longText, change: 'Added' })).toBeVisible();
    await expect(
      historyRow(page, { title: `Tomorrow: ${longText}`, change: 'Edited' })
    ).toBeVisible();
    await expect(historyRow(page, loop)).toBeVisible();
    expect(await readHistoryRows(list)).toMatchObject(oneLineRows);
    expect(await isPageInsideScreenWidth(page)).toBe(true);
    await savePullRequestScreenshot(page, testInfo, '01-history-long-comment');

    const added = await openHistoryEntry(page, { title: longText, change: 'Added' });
    await expect(historyField(added, 'Task')).toHaveText('TaskCall the bank');
    expect(await countShownLines(added.getByRole('heading'))).toBe(2);
    expect(await isInsideScreen(page, added)).toBe(true);
    await savePullRequestScreenshot(page, testInfo, '02-history-long-comment-details');
  });
});
