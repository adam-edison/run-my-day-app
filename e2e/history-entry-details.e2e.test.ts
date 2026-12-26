import { createAccount } from './_fixtures/account';
import { isInsideScreen, isPageInsideScreenWidth } from './_fixtures/boxes';
import { historyField, openHistoryEntry } from './_fixtures/history';
import {
  commentField,
  commentRows,
  leaveNotesPage,
  openNotesPage,
  writeComment,
} from './_fixtures/notes-page';
import { addAndOpenTask, openHistory } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('History entry details', () => {
  test('scrolls a 2,000-character comment edit inside the dialog at phone size', async ({
    page,
  }) => {
    const longText = 'Ask about the fees. '.repeat(99) + 'final words end text';

    await createAccount(page, 'history-entry-long-comment@example.com');
    await addAndOpenTask(page, 'Call the bank');
    await openNotesPage(page);
    await writeComment(page, 'Ask about fees');
    await leaveNotesPage(page);
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('link', { name: 'Call the bank', exact: true }).click();
    await openNotesPage(page);
    await commentRows(page).getByText('Ask about fees').click();
    await commentField(page).fill(longText);
    await commentField(page).press('Escape');
    await expect(commentRows(page)).toContainText('end text');
    await leaveNotesPage(page);
    await openHistory(page);

    const entry = await openHistoryEntry(page, { title: longText, change: 'Edited' });
    await expect(historyField(entry, 'Task')).toHaveText('TaskCall the bank');
    expect(await isInsideScreen(page, entry)).toBe(true);
    await expect(entry.getByRole('button', { name: 'Scroll to the bottom' })).toBeVisible();
    await entry.getByRole('button', { name: 'Scroll to the bottom' }).click();
    await expect(historyField(entry, 'Comment').getByText(/end text$/)).toBeInViewport();
    expect(await isPageInsideScreenWidth(page)).toBe(true);
  });
});
