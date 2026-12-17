import { dueDateDialog } from './_fixtures/due';
import { createAccountWithDailyTask, repeatIcon } from './_fixtures/repeat-count';
import { completeAllSteps } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('undoing a removed repeat', () => {
  test('brings back 1 done after undoing the removal of the repeat and after undoing a cleared due date, through redo, the keyboard, and reload', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const saved = page.getByText('All changes saved');
    const undo = page.getByRole('button', { name: 'Undo', exact: true });
    const counted = 'Repeats daily, 3 times · 1 done, 2 left';
    await createAccountWithDailyTask(page, 'repeat-removal-undo@example.com');
    await completeAllSteps(page, 'Ready');
    await expect(repeatIcon(page)).toHaveAccessibleName(counted);

    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await dialog.getByRole('button', { name: 'Remove the repeat' }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(saved).toBeVisible();
    await expect(repeatIcon(page)).toHaveCount(0);
    await undo.click();
    await expect(repeatIcon(page)).toHaveAccessibleName(counted);
    await expect(saved).toBeVisible();
    await page.reload();
    await expect(repeatIcon(page)).toHaveAccessibleName(counted);

    await page.getByRole('button', { name: 'Clear the due date' }).click();
    await expect(repeatIcon(page)).toHaveCount(0);
    await expect(saved).toBeVisible();
    await undo.click();
    await expect(repeatIcon(page)).toHaveAccessibleName(counted);
    await expect(saved).toBeVisible();
    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect(repeatIcon(page)).toHaveCount(0);
    await expect(saved).toBeVisible();
    await undo.focus();
    await page.keyboard.press('Enter');
    await expect(repeatIcon(page)).toHaveAccessibleName(counted);
    await expect(saved).toBeVisible();
    await page.reload();
    await expect(repeatIcon(page)).toHaveAccessibleName(counted);
  });
});
