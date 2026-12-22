import { fillNewAccount } from './_fixtures/account';
import {
  addDays,
  dayFromToday,
  toIsoDate,
  toShortDayLabel,
  toShortWeekdayName,
  toWeekdayName,
} from './_fixtures/dates';
import {
  dueDateDialog,
  readDueTextDecoration,
  setRepeatCount,
  chooseDueDateWithRepeat,
} from './_fixtures/due';
import { readCompletionToastLayout } from './_fixtures/layout';
import { addAndOpenTask, completeAllSteps } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow, toDueRowName } from './_fixtures/detail-rows';

test.use({ viewport: { width: 390, height: 844 } });

const laidOut = {
  isToastOnScreen: true,
  isPageInsideScreenWidth: true,
  arePartsInsideToast: true,
  arePartsApart: true,
  isToastAboveBar: true,
};

test.describe('the completion confirmation of a recurring task', () => {
  test('shows Done and the struck-through due date, then Ready and the next due date, with a toast that undoes the completion, closes by hand, and closes on the next change', async ({
    page,
  }) => {
    const today = dayFromToday(0);
    const nextWeek = addDays(today, 7);
    const nextYear = new Date(today.getFullYear() + 1, today.getMonth(), today.getDate());
    const weeklyToast = `Completed. Next due ${toShortWeekdayName(nextWeek)}, ${toShortDayLabel(nextWeek)}.`;
    const yearlyToast = `Completed. Next due ${toShortWeekdayName(nextYear)}, ${toShortDayLabel(nextYear)} 09:30.`;
    const dueDate = dueRow(page);
    const title = page.getByLabel('Title', { exact: true });
    const saved = page.getByText('All changes saved');
    const toast = page.getByRole('status').filter({ hasText: 'Completed. Next due' });
    const undoCompletion = toast.getByRole('button', { name: 'Undo the completion' });

    await page.goto('/create-account');
    await fillNewAccount(page, {
      name: 'Ada',
      email: 'recurring-completion@example.com',
      password: 'a-long-test-password',
    });
    await page.getByRole('button', { name: 'Create account' }).click();
    await addAndOpenTask(page, 'Take out recycling');
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(dueDate).toHaveAccessibleName('Due, No due date');

    await chooseDueDateWithRepeat(
      page,
      toIsoDate(dayFromToday(0)),
      `Weekly on ${toWeekdayName(today)}`
    );
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await expect(dueDate).toHaveAccessibleName(toDueRowName(today));
    await expect(saved).toBeVisible();

    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await expect(dueDate).toHaveAccessibleName(toDueRowName(today));
    expect(await readDueTextDecoration(page)).toBe('line-through');
    await expect(toast.getByText(weeklyToast, { exact: true })).toBeVisible();
    await expect(undoCompletion).toBeVisible();

    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(dueDate).toHaveAccessibleName(toDueRowName(nextWeek));
    expect(await readDueTextDecoration(page)).toBe('none');
    await expect(toast.getByText(weeklyToast, { exact: true })).toBeVisible();
    await expect.poll(() => readCompletionToastLayout(page)).toEqual(laidOut);

    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(() => readCompletionToastLayout(page)).toEqual(laidOut);
    await page.setViewportSize({ width: 390, height: 844 });

    await undoCompletion.click();
    await expect(toast).toHaveCount(0);
    await expect(dueDate).toHaveAccessibleName(toDueRowName(today));
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await page.reload();
    await expect(dueDate).toHaveAccessibleName(toDueRowName(today));

    await completeAllSteps(page, 'Ready');
    await expect(toast.getByText(weeklyToast, { exact: true })).toBeVisible();
    await title.fill('Take out the recycling');
    await expect(toast).toHaveCount(0);
    await expect(dueDate).toHaveAccessibleName(toDueRowName(nextWeek));

    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(title).toHaveValue('Take out recycling');
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(dueDate).toHaveAccessibleName(toDueRowName(today));
    await expect(saved).toBeVisible();
    await page.getByRole('checkbox', { name: 'Mark Take out recycling done' }).click();
    await page.getByRole('button', { name: 'Mark done' }).click();
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await expect(toast.getByText(weeklyToast, { exact: true })).toBeVisible();
    await expect(dueDate).toHaveAccessibleName(toDueRowName(nextWeek));

    await undoCompletion.click();
    await expect(dueDate).toHaveAccessibleName(toDueRowName(today));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(dueDate).toHaveAccessibleName(toDueRowName(nextWeek));
    await expect(toast.getByText(weeklyToast, { exact: true })).toBeVisible();
    await page.emulateMedia({ reducedMotion: 'no-preference' });

    await toast.getByRole('button', { name: 'Close' }).click();
    await expect(toast).toHaveCount(0);
    await expect(dueDate).toHaveAccessibleName(toDueRowName(nextWeek));
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await page.reload();
    await expect(dueDate).toHaveAccessibleName(toDueRowName(nextWeek));

    await page.getByRole('button', { name: 'Back' }).click();
    await addAndOpenTask(page, 'Call the bank');
    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await expect(toast).toHaveCount(0);

    await page.getByRole('button', { name: 'Back' }).click();
    await addAndOpenTask(page, 'Water plants');
    await chooseDueDateWithRepeat(page, toIsoDate(dayFromToday(0)), 'Daily');
    await setRepeatCount(page, 'Never', '1');
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await expect(saved).toBeVisible();
    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await expect(dueDate).toHaveAccessibleName(toDueRowName(today));
    await expect(toast).toHaveCount(0);

    await page.getByRole('button', { name: 'Back' }).click();
    await addAndOpenTask(page, 'Renew the passport');
    await chooseDueDateWithRepeat(page, toIsoDate(dayFromToday(0)), /^Yearly on /);
    await dueDateDialog(page).getByLabel('Time', { exact: true }).fill('09:30');
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await expect(dueDate).toHaveAccessibleName(new RegExp(`^${toDueRowName(today, '09:30')}`));
    await expect(saved).toBeVisible();
    await page.setViewportSize({ width: 360, height: 680 });
    await completeAllSteps(page, 'Ready');
    await expect(dueDate).toHaveAccessibleName(toDueRowName(nextYear, '09:30'));
    await expect(toast.getByText(yearlyToast, { exact: true })).toBeVisible();
    await expect.poll(() => readCompletionToastLayout(page)).toEqual(laidOut);

    await page.setViewportSize({ width: 375, height: 660 });
    await expect.poll(() => readCompletionToastLayout(page)).toEqual(laidOut);
  });
});
