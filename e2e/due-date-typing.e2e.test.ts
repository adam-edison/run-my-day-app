import { createAccount } from './_fixtures/account';
import { dueDateDialog } from './_fixtures/due';
import { notesRow } from './_fixtures/notes-page';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow, repeatRow } from './_fixtures/detail-rows';

test.describe('typing the due date', () => {
  test('moves focus from the Due row to its clear button, the Repeat row, and the Notes row when Tab is pressed', async ({
    page,
  }) => {
    const due = dueRow(page);

    await createAccount(page, 'due-date-tab@example.com');
    await addAndOpenTask(page, 'Renew passport');
    await dueRow(page).click();
    await dueDateDialog(page).getByLabel('Date', { exact: true }).fill('2099-01-15');
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await expect(due).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Clear the due date' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(repeatRow(page)).toBeFocused();
    await page.keyboard.press('Tab');

    await expect(notesRow(page)).toBeFocused();
    await expect(dueDateDialog(page)).toBeHidden();
  });
});
