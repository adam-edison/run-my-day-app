import { createAccount } from './_fixtures/account';
import { isAbove, isPageInsideScreenWidth } from './_fixtures/boxes';
import { readPopupLayout } from './_fixtures/popup-layout';
import { dayFromToday, toIsoDate } from './_fixtures/dates';
import { repeatRow } from './_fixtures/detail-rows';
import { chooseDueDateWithRepeat, dueDateDialog } from './_fixtures/due';
import { addAndOpenTask, chooseStatus, completeAllSteps } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('the layout of a recurring task at phone size', () => {
  test('puts the Last done row below the Repeat row, and fits the question before canceling', async ({
    page,
  }) => {
    const title = 'Water the plants on the balcony and in the kitchen window';
    const lastDone = page.getByRole('group', { name: /^Last done, / });
    const question = page.getByRole('dialog', { name: 'Cancel this recurring task?' });

    await createAccount(page, 'cancel-recurring-task@example.com');
    await addAndOpenTask(page, title);
    await chooseDueDateWithRepeat(page, toIsoDate(dayFromToday(0)), 'Daily');
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await completeAllSteps(page, 'Ready');
    await expect(lastDone).toBeVisible();
    expect(await isAbove(repeatRow(page), lastDone)).toBe(true);
    expect(await isPageInsideScreenWidth(page)).toBe(true);

    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await chooseStatus(page, 'Ready', 'Canceled');

    await expect(question).toBeVisible();
    await expect
      .poll(() => readPopupLayout(page, question))
      .toEqual({
        isOnScreen: true,
        isPageInsideScreenWidth: true,
        arePartsInside: true,
        arePartsApart: true,
      });
  });
});
