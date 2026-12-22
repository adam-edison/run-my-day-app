import { createAccount } from './_fixtures/account';
import { isAbove, isPageInsideScreenWidth } from './_fixtures/boxes';
import { dayFromToday, toIsoDate, toWeekdayName } from './_fixtures/dates';
import { dueRow, endsRow, toFullDayText } from './_fixtures/detail-rows';
import { chooseDueDateWithRepeat, dueDateDialog } from './_fixtures/due';
import { addAndOpenTask, completeAllSteps } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('the last done date of a repeating task', () => {
  test('shows today in the Last done row after a completion, leaves the row out after an undo and without a repeat, keeps it after a reload, and never shows it in the task list', async ({
    page,
  }) => {
    const today = dayFromToday(0);
    const dialog = dueDateDialog(page);
    const saved = page.getByText('All changes saved');
    const plants = page.getByRole('link', { name: 'Water the plants', exact: true });
    const lastDone = page.getByRole('group', { name: /^Last done, / });
    const completedToast = page.getByText(/^Completed\. Next due /);

    await createAccount(page, 'repeat-last-done@example.com');
    await addAndOpenTask(page, 'Water the plants');
    await chooseDueDateWithRepeat(page, toIsoDate(today), `Weekly on ${toWeekdayName(today)}`);
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(saved).toBeVisible();
    await expect(endsRow(page)).toHaveAccessibleName('Ends, Never');
    await expect(lastDone).toHaveCount(0);

    await completeAllSteps(page, 'Ready');
    await expect(completedToast).toBeVisible();
    await expect(lastDone).toHaveAccessibleName(`Last done, ${toFullDayText(today)}`);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(saved).toBeVisible();
    await expect(lastDone).toHaveCount(0);

    await completeAllSteps(page, 'Ready');
    await expect(completedToast).toBeVisible();
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await page.reload();
    await expect(lastDone).toHaveAccessibleName(`Last done, ${toFullDayText(today)}`);
    expect(await isAbove(endsRow(page), lastDone)).toBe(true);
    expect(await isPageInsideScreenWidth(page)).toBe(true);

    await page.getByRole('button', { name: 'Back' }).click();
    await expect(plants).toBeVisible();
    await expect(plants.getByText(/last done/i)).toHaveCount(0);

    await plants.click();
    await dueRow(page).click();
    await dialog.getByRole('button', { name: 'Remove the repeat' }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(saved).toBeVisible();
    await expect(endsRow(page)).toHaveCount(0);
    await expect(lastDone).toHaveCount(0);
  });
});
