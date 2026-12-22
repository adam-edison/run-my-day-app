import { createAccount } from './_fixtures/account';
import { dueDateDialog } from './_fixtures/due';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow } from './_fixtures/detail-rows';

test.use({ viewport: { width: 390, height: 844 }, timezoneId: 'America/New_York' });

test.describe('due date shortcuts and calendar months', () => {
  test('fills the Date field from each shortcut, clamps Next month to the last day, moves the shown month by its buttons, a muted day, and a typed date, keeps the Due field on Escape, and sets it with Enter in the Date field', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const calendar = dialog.getByRole('group', { name: 'Calendar' });
    const shortcuts = dialog.getByRole('toolbar', { name: 'Date shortcuts' });
    const due = dueRow(page);
    const openDialog = dueRow(page);
    const dateField = dialog.getByLabel('Date', { exact: true });
    await page.clock.setFixedTime(new Date('2027-01-31T17:00:00.000Z'));

    await createAccount(page, 'due-shortcuts@example.com');
    await addAndOpenTask(page, 'Renew passport');
    await openDialog.click();

    await expect(shortcuts.getByRole('button')).toHaveText([
      'Today',
      'Tomorrow',
      'Next week',
      'Next month',
    ]);
    await expect(calendar.getByText('January 2027', { exact: true })).toBeVisible();
    await expect(calendar.locator('div[aria-hidden="true"]')).toHaveText('MTWTFSS');

    await shortcuts.getByRole('button', { name: 'Next month' }).click();
    await expect(dateField).toHaveValue('2027-02-28');
    await expect(calendar.getByText('February 2027', { exact: true })).toBeVisible();
    await expect(calendar.getByRole('button', { name: 'February 28, 2027' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await expect(due).toHaveAccessibleName('Due, No due date');

    await shortcuts.getByRole('button', { name: 'Tomorrow' }).click();
    await expect(dateField).toHaveValue('2027-02-01');
    await shortcuts.getByRole('button', { name: 'Next week' }).click();
    await expect(dateField).toHaveValue('2027-02-07');

    await calendar.getByRole('button', { name: 'Show the previous month' }).click();
    await expect(calendar.getByText('January 2027', { exact: true })).toBeVisible();
    await calendar.getByRole('button', { name: 'Show the previous month' }).click();
    await expect(calendar.getByText('December 2026', { exact: true })).toBeVisible();
    await calendar.getByRole('button', { name: 'Show this month' }).click();
    await expect(calendar.getByText('January 2027', { exact: true })).toBeVisible();

    await calendar.getByRole('button', { name: 'December 31, 2026' }).click();
    await expect(dateField).toHaveValue('2026-12-31');
    await expect(calendar.getByText('December 2026', { exact: true })).toBeVisible();

    await dateField.fill('2027-03-05');
    await expect(calendar.getByText('March 2027', { exact: true })).toBeVisible();
    await dateField.fill('2027-02-30');
    await expect(calendar.getByText('March 2027', { exact: true })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(due).toHaveAccessibleName('Due, No due date');

    await openDialog.click();
    await shortcuts.getByRole('button', { name: 'Today' }).click();
    await expect(dateField).toHaveValue('2027-01-31');
    await dateField.press('Enter');

    await expect(dialog).toBeHidden();
    await expect(due).toHaveAccessibleName('Due, Sun, Jan 31');
    await expect(page.getByText('All changes saved')).toBeVisible();
  });
});
