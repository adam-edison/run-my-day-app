import { setRepeatButton, openDateDialogOnNewTask } from './_fixtures/custom-repeat';
import { dueDateDialog } from './_fixtures/due';
import { expect, test } from './_fixtures/test-with-server';

test.describe('Custom chosen after a repeat preset', () => {
  test('opens Custom with the keyboard alone after Weekly on Thursday, filled from the preset and with Back focused, and focuses the Repeat box again after Set repeat', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const repeatBox = dialog.getByRole('button', { name: "Repeat, Doesn't repeat" });

    await openDateDialogOnNewTask(page, 'custom-from-preset-keys@example.com', '2027-01-14');
    await repeatBox.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: "Doesn't repeat" })).toBeFocused();
    await page.getByRole('menuitem', { name: 'Weekly on Thursday' }).focus();
    await page.keyboard.press('Enter');
    await dialog.getByRole('button', { name: 'Repeat, Weekly on Thursday' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Weekly on Thursday' })).toBeFocused();
    await page.getByRole('menuitem', { name: 'Custom', exact: true }).focus();
    await page.keyboard.press('Enter');

    await expect(dialog.getByText('Custom repeat', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Back', exact: true })).toBeFocused();
    await expect(dialog.getByRole('button', { name: 'Unit, Week' })).toBeVisible();
    await expect(dialog.getByRole('checkbox', { name: 'Thursday' })).toBeChecked();
    await expect(dialog.getByRole('checkbox', { checked: true })).toHaveCount(1);
    await setRepeatButton(page).focus();
    await page.keyboard.press('Enter');
    await expect(dialog.getByRole('button', { name: 'Repeat, Weekly on Thursday' })).toBeFocused();
  });
});
