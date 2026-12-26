import { dayFromToday, toIsoDate } from './_fixtures/dates';
import { dueDateDialog, repeatCountDialog } from './_fixtures/due';
import { createAccountWithDailyTask, pressTabUntilFocused } from './_fixtures/repeat-count';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow, endsRow } from './_fixtures/detail-rows';

test.describe('repeat end count flows', () => {
  test('sets the number with the keyboard alone, and Escape closes only the top dialog and keeps the date dialog open', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const countPanel = repeatCountDialog(page);
    const times = countPanel.getByRole('textbox', { name: 'Number of times' });
    const endsBox = dialog.getByRole('button', { name: /^Repeat ends, / });
    const byCount = page.getByRole('menuitem', { name: 'End by a repeat count' });
    await createAccountWithDailyTask(page, 'repeat-count-keyboard@example.com');

    await pressTabUntilFocused(page, dueRow(page));
    await page.keyboard.press('Enter');
    await expect(dialog.getByLabel('Date', { exact: true })).toHaveValue(
      toIsoDate(dayFromToday(0))
    );
    await pressTabUntilFocused(page, endsBox);
    await page.keyboard.press('Enter');
    await expect(byCount).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(byCount).toBeHidden();
    await expect(dialog.getByRole('button', { name: 'Repeat, Daily' })).toBeVisible();
    await expect(endsBox).toBeFocused();

    await page.keyboard.press('Enter');
    await pressTabUntilFocused(page, byCount);
    await page.keyboard.press('Enter');
    await expect(times).toBeFocused();
    await expect(times).toHaveValue('3');
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type('6');
    await page.keyboard.press('Escape');
    await expect(countPanel).toBeHidden();
    await expect(dialog).toBeVisible();
    await expect(endsBox).toHaveAccessibleName('Repeat ends, After 3 times, 3 left');

    await pressTabUntilFocused(page, endsBox);
    await page.keyboard.press('Enter');
    await pressTabUntilFocused(page, byCount);
    await page.keyboard.press('Enter');
    await expect(times).toBeFocused();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type('6');
    await page.keyboard.press('Enter');
    await expect(countPanel).toBeHidden();
    await expect(endsBox).toHaveAccessibleName('Repeat ends, After 6 times, 6 left');
    await pressTabUntilFocused(page, dialog.getByRole('button', { name: 'Set date' }));
    await page.keyboard.press('Enter');
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.reload();
    await expect(endsRow(page)).toHaveAccessibleName('Ends, After 6 times, 6 left');
  });
});
