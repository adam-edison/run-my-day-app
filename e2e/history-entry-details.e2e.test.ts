import { createAccount } from './_fixtures/account';
import { isInsideScreen, isPageInsideScreenWidth } from './_fixtures/boxes';
import { dayFromToday, toHistoryDayText, toIsoDate } from './_fixtures/dates';
import { typeDueDateAndTime } from './_fixtures/due';
import { historyField, historyRow, openHistoryEntry } from './_fixtures/history';
import { addAndOpenTask, openHistory, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('History entry details', () => {
  test('opens a task edit, a step order, a step edit, and an add to their Before and After values, and closes with Escape, the X, and a press outside', async ({
    page,
  }) => {
    const today = dayFromToday(0);
    const form = page.getByRole('form', { name: 'Edit task' });
    const saved = page.getByText('All changes saved');
    const notesField = page.getByPlaceholder('Write notes in Markdown');
    const loopDialog = page.getByRole('dialog', { name: 'Step loops' });

    await createAccount(page, 'history-entry-details@example.com');
    await addAndOpenTask(page, 'Pay rent');
    await form.getByLabel('Title', { exact: true }).fill('Pay December rent');
    await typeDueDateAndTime(page, toIsoDate(today), '09:30');
    await notesField.click();
    await notesField.fill('Transfer from checking.');
    await form.getByLabel('Title', { exact: true }).click();
    await page.getByRole('textbox', { name: 'Step 1', exact: true }).fill('Log in to the bank');
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 2', exact: true }).fill('Check the amount');
    await expect(saved).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).click();

    await page.getByRole('link', { name: 'Pay December rent', exact: true }).click();
    await page.getByRole('button', { name: 'Move Check the amount up' }).click();
    await page
      .getByRole('button', { name: 'Change the loop count of Check the amount, 1 loop' })
      .click();
    await loopDialog.getByRole('button', { name: '3', exact: true }).click();
    await loopDialog.getByRole('button', { name: 'OK' }).click();
    await expect(saved).toBeVisible();
    await openHistory(page);

    const edit = await openHistoryEntry(page, { title: 'Pay December rent', change: 'Edited' });
    await expect(edit).toHaveAccessibleName('Pay December rent');
    await expect(edit.getByText(/^Task · Edited · Today · /)).toBeVisible();
    await expect(historyField(edit, 'Step order')).toHaveText(
      'Step orderBefore1. Log in to the bank2. Check the amount' +
        'After1. Check the amount2. Log in to the bank'
    );
    expect(await isInsideScreen(page, edit)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(edit).toBeHidden();

    await historyRow(page, { title: 'Pay December rent', change: 'Edited' }).last().click();
    const firstVisit = page.getByRole('dialog', { name: 'Pay December rent' });
    await expect(historyField(firstVisit, 'Title')).toHaveText(
      'TitleBeforePay rentAfterPay December rent'
    );
    await expect(historyField(firstVisit, 'Due')).toHaveText(
      `DueBeforeNo due dateAfter${toHistoryDayText(today)} 09:30`
    );
    await expect(historyField(firstVisit, 'Notes')).toHaveText(
      'NotesBeforeNo notesAfterTransfer from checking.'
    );
    expect(await isInsideScreen(page, firstVisit)).toBe(true);
    expect(await isPageInsideScreenWidth(page)).toBe(true);
    await firstVisit.getByRole('button', { name: 'Close' }).click();
    await expect(firstVisit).toBeHidden();

    const loops = await openHistoryEntry(page, { title: 'Check the amount', change: 'Edited' });
    await expect(loops.getByText(/^Step · Edited · Today · /)).toBeVisible();
    await expect(historyField(loops, 'Loops')).toHaveText('LoopsBefore1After3');
    await page.mouse.click(196, 8);
    await expect(loops).toBeHidden();

    const added = await openHistoryEntry(page, { title: 'Check the amount', change: 'Added' });
    await expect(historyField(added, 'Length')).toHaveText(/^Length\d/);
    await expect(added.getByText('Before')).toHaveCount(0);
    expect(await isInsideScreen(page, added)).toBe(true);
    await page.keyboard.press('Escape');

    const taskAdded = await openHistoryEntry(page, { title: 'Pay rent', change: 'Added' });
    await expect(taskAdded.getByText(/^Task · Added · Today · /)).toBeVisible();
    await expect(historyField(taskAdded, 'Steps').getByRole('listitem')).toHaveCount(1);
    await page.keyboard.press('Escape');

    await page.reload();
    await expect(page.getByLabel('Search history')).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await openPlan(page);
  });

  test('scrolls a 2,000-character comment edit inside the dialog at phone size', async ({
    page,
  }) => {
    const longText = 'Ask about the fees. '.repeat(99) + 'final words end text';
    const comments = page.getByRole('group', { name: 'Comments' });
    const editField = comments.getByRole('textbox', { name: 'Comment text' });

    await createAccount(page, 'history-entry-long-comment@example.com');
    await addAndOpenTask(page, 'Call the bank');
    await comments.getByLabel('New comment').fill('Ask about fees');
    await comments.getByRole('button', { name: 'Add comment' }).click();
    await expect(comments.getByRole('listitem')).toHaveCount(1);
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('link', { name: 'Call the bank', exact: true }).click();
    await comments.getByRole('button', { name: 'Edit comment' }).click();
    await editField.fill(longText);
    await comments.getByRole('button', { name: 'Save' }).click();
    await expect(comments.getByRole('listitem')).toContainText('end text');
    await openHistory(page);

    const entry = await openHistoryEntry(page, { title: longText, change: 'Edited' });
    await expect(entry).toHaveAccessibleName('Call the bank');
    expect(await isInsideScreen(page, entry)).toBe(true);
    await expect(entry.getByRole('button', { name: 'Scroll to the bottom' })).toBeVisible();
    await entry.getByRole('button', { name: 'Scroll to the bottom' }).click();
    await expect(entry.getByText(/end text$/)).toBeInViewport();
    expect(await isPageInsideScreenWidth(page)).toBe(true);
  });
});
