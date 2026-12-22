import { dueDateDialog } from './_fixtures/due';
import { createAccountWithDailyTask } from './_fixtures/repeat-count';
import { completeAllSteps } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow, endsRow } from './_fixtures/detail-rows';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('undoing a removed repeat', () => {
  test('brings back 1 done after undoing the removal of the repeat and after undoing a cleared due date, through redo, the keyboard, and reload', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const saved = page.getByText('All changes saved');
    const undo = page.getByRole('button', { name: 'Undo', exact: true });
    const counted = 'Ends, After 3 times, 2 left';
    await createAccountWithDailyTask(page, 'repeat-removal-undo@example.com');
    await completeAllSteps(page, 'Ready');
    await expect(endsRow(page)).toHaveAccessibleName(counted);

    await dueRow(page).click();
    await dialog.getByRole('button', { name: 'Remove the repeat' }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(saved).toBeVisible();
    await expect(endsRow(page)).toHaveCount(0);
    await undo.click();
    await expect(endsRow(page)).toHaveAccessibleName(counted);
    await expect(saved).toBeVisible();
    await page.reload();
    await expect(endsRow(page)).toHaveAccessibleName(counted);

    await page.getByRole('button', { name: 'Clear the due date' }).click();
    await expect(endsRow(page)).toHaveCount(0);
    await expect(saved).toBeVisible();
    await undo.click();
    await expect(endsRow(page)).toHaveAccessibleName(counted);
    await expect(saved).toBeVisible();
    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect(endsRow(page)).toHaveCount(0);
    await expect(saved).toBeVisible();
    await undo.focus();
    await page.keyboard.press('Enter');
    await expect(endsRow(page)).toHaveAccessibleName(counted);
    await expect(saved).toBeVisible();
    await page.reload();
    await expect(endsRow(page)).toHaveAccessibleName(counted);
  });
});
