import { createAccount } from './_fixtures/account';
import { dueDateDialog } from './_fixtures/due';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('typing the due date', () => {
  test('refuses a date that does not exist, clears the due date from an empty Date field, and brings back a cleared due date with Undo', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const due = page.getByLabel('Due', { exact: true });
    const openDialog = page.getByRole('button', { name: 'Open the due date dialog' });
    const dateField = dialog.getByLabel('Date', { exact: true });
    const timeField = dialog.getByLabel('Time', { exact: true });
    const setDate = dialog.getByRole('button', { name: 'Set date' });
    const clear = page.getByRole('button', { name: 'Clear the due date' });

    await createAccount(page, 'due-date-typing@example.com');
    await addAndOpenTask(page, 'Renew passport');
    await openDialog.click();
    await dateField.fill('2099-01-15');
    await setDate.click();
    await expect(due).toHaveValue('2099-01-15');

    await openDialog.click();
    await dateField.fill('2026-13-40');
    await setDate.click();
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByText('Enter the date as year-month-day, such as 2026-12-18.')
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(due).toHaveValue('2099-01-15');

    await openDialog.click();
    await dateField.fill('');
    await setDate.click();
    await expect(dialog).toBeHidden();
    await expect(due).toHaveValue('');
    await expect(clear).toHaveCount(0);

    await openDialog.click();
    await dateField.fill('2099-02-20');
    await timeField.fill('09:30');
    await setDate.click();
    await expect(due).toHaveValue('2099-02-20 09:30');
    await clear.click();
    await expect(due).toHaveValue('');

    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(due).toHaveValue('2099-02-20 09:30');
    await expect(page.getByText('All changes saved')).toBeVisible();
  });

  test('moves focus from the Due field past its clear and open buttons and the Add image button to the Notes field when Tab is pressed', async ({
    page,
  }) => {
    const due = page.getByLabel('Due', { exact: true });

    await createAccount(page, 'due-date-tab@example.com');
    await addAndOpenTask(page, 'Renew passport');
    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await dueDateDialog(page).getByLabel('Date', { exact: true }).fill('2099-01-15');
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await expect(due).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Add image' }).first()).toBeFocused();
    await page.keyboard.press('Tab');

    await expect(page.getByRole('textbox', { name: 'Notes' })).toBeFocused();
    await expect(dueDateDialog(page)).toBeHidden();
  });
});
