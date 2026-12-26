import { createAccount } from './_fixtures/account';
import { readPopupLayout } from './_fixtures/popup-layout';
import { dayFromToday, toIsoDate } from './_fixtures/dates';
import { dueDateDialog, chooseDueDateWithRepeat } from './_fixtures/due';
import { addAndOpenTask, chooseStatus, completeAllSteps } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow, toDueRowName } from './_fixtures/detail-rows';
import { showDoneAndCanceled } from './_fixtures/task-view-tools';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('canceling a recurring task', () => {
  test('asks before canceling a daily task, keeps it on Keep task, keeps its due date and repeat when canceled and after Undo, hides it from the list, moves it forward when Done after Ready, removes the repeat with the due date, and fits the question at phone size', async ({
    page,
  }) => {
    const title = 'Water the plants on the balcony and in the kitchen window';
    const dialog = page.getByRole('dialog', { name: 'Cancel this recurring task?' });
    const due = dueRow(page);
    const repeat = page
      .getByRole('form', { name: 'Edit task' })
      .getByRole('button', { name: 'Repeat, Daily', exact: true });
    const saved = page.getByText('All changes saved');
    const row = page.getByRole('listitem').filter({ hasText: title });
    const laidOut = {
      isOnScreen: true,
      isPageInsideScreenWidth: true,
      arePartsInside: true,
      arePartsApart: true,
    };

    await createAccount(page, 'cancel-recurring-task@example.com');
    await addAndOpenTask(page, title);
    await chooseDueDateWithRepeat(page, toIsoDate(dayFromToday(0)), 'Daily');
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await expect(saved).toBeVisible();

    await chooseStatus(page, 'Ready', 'Canceled');
    await expect(
      dialog.getByText('The task will not come back while it is Canceled.')
    ).toBeVisible();
    await page.setViewportSize({ width: 393, height: 659 });
    await expect.poll(() => readPopupLayout(page, dialog)).toEqual(laidOut);
    await page.setViewportSize({ width: 390, height: 844 });
    await dialog.getByRole('button', { name: 'Keep task' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();

    await chooseStatus(page, 'Ready', 'Canceled');
    await dialog.getByRole('button', { name: 'Cancel task' }).click();
    await expect(page.getByRole('button', { name: 'Status, Canceled' })).toBeVisible();
    await expect(due).toHaveAccessibleName(toDueRowName(dayFromToday(0)));
    await expect(repeat).toBeVisible();
    await expect(saved).toBeVisible();

    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(repeat).toBeVisible();

    await chooseStatus(page, 'Ready', 'Canceled');
    await dialog.getByRole('button', { name: 'Cancel task' }).click();
    await expect(saved).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();
    await expect(row).toHaveCount(0);
    await showDoneAndCanceled(page);
    await expect(row.getByRole('img', { name: 'Canceled', exact: true })).toBeVisible();

    await row.getByRole('link', { name: new RegExp(`^${title}`) }).click();
    await page.getByRole('button', { name: 'Status, Canceled' }).click();
    await page.getByRole('menuitem', { name: 'Ready' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(repeat).toBeVisible();

    await completeAllSteps(page, 'Ready');
    await expect(due).toHaveAccessibleName(toDueRowName(dayFromToday(1)));
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();

    await page.getByRole('button', { name: 'Clear the due date' }).click();
    await expect(due).toHaveAccessibleName('Due, No due date');
    await expect(repeat).toHaveCount(0);
  });
});
