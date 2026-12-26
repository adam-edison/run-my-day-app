import { fillNewAccount } from './_fixtures/account';
import {
  addDays,
  addMonths,
  dayFromToday,
  toDayLabel,
  toIsoDate,
  toMonthLabel,
  toWeekdayName,
} from './_fixtures/dates';
import { chooseRepeatEnds, dueDateDialog, pressCalendarDay, setRepeatCount } from './_fixtures/due';
import { readDueDialogLayout } from './_fixtures/due-layout';
import {
  everyNDays,
  monthlyDates,
  readShadedLabels,
  readShadedLooks,
  shadedDays,
  toShadedLabels,
} from './_fixtures/shading';
import { addAndOpenTask, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow } from './_fixtures/detail-rows';

test.use({ colorScheme: 'light' });

test.describe('repeat shading', () => {
  test('shades the coming repeat dates as the repeat, its end, and the due date change, and fits the screen', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'repeat-shading@example.com',
      password: 'a-long-test-password',
    };
    const today = dayFromToday(0);
    const laterDue = dayFromToday(2);
    const weekEnd = dayFromToday(14);
    const thisMonth = addMonths(today, 0);
    const nextMonth = addMonths(today, 1);
    const weekly = everyNDays(addDays(today, 7), 7, addDays(today, 84));
    const dialog = dueDateDialog(page);
    const calendar = dialog.getByRole('group', { name: 'Calendar' });
    const dateField = dialog.getByLabel('Date', { exact: true });
    const endCalendar = page.getByRole('dialog', { name: 'Choose the end date' });
    const openDialog = dueRow(page);
    const allLaidOut = {
      isDialogOnScreen: true,
      isCalendarOnScreen: true,
      isTimeBesideDate: true,
      areDateAndTimeTextsUncut: true,
      areFieldsStacked: true,
      areShadedDaysInsideCalendar: true,
      areShadedDaysRoundedInTheirCells: true,
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();

    await addAndOpenTask(page, 'Take out recycling');
    await expect(dueRow(page)).toHaveAccessibleName('Due, No due date');

    await openDialog.click();
    await expect(calendar.getByText(toMonthLabel(today))).toBeVisible();
    await expect(shadedDays(calendar)).toHaveCount(0);

    await calendar.getByRole('button', { name: toDayLabel(today), exact: true }).click();
    const chosenToday = calendar.getByRole('button', { name: toDayLabel(today), pressed: true });
    await expect(chosenToday).toHaveCSS('background-color', 'rgb(226, 163, 59)');
    await expect(shadedDays(calendar)).toHaveCount(0);

    await dialog.getByRole('button', { name: "Repeat, Doesn't repeat" }).click();
    await page.getByRole('radio', { name: `Weekly on ${toWeekdayName(today)}` }).click();
    await expect.poll(() => readShadedLabels(calendar)).toEqual(toShadedLabels(thisMonth, weekly));
    await expect(shadedDays(calendar).first()).toHaveCSS('background-color', 'rgb(249, 232, 203)');
    await expect(chosenToday).toHaveCSS('background-color', 'rgb(226, 163, 59)');

    await calendar.getByRole('button', { name: 'Show the next month' }).click();
    await expect(calendar.getByText(toMonthLabel(nextMonth))).toBeVisible();
    await expect.poll(() => readShadedLabels(calendar)).toEqual(toShadedLabels(nextMonth, weekly));
    await expect.poll(() => readShadedLooks(calendar)).toHaveLength(1);

    await calendar.getByRole('button', { name: 'Show this month' }).click();
    await expect(calendar.getByText(toMonthLabel(today))).toBeVisible();
    await expect.poll(() => readShadedLabels(calendar)).toEqual(toShadedLabels(thisMonth, weekly));

    await setRepeatCount(page, 'Never', '2');
    await expect
      .poll(() => readShadedLabels(calendar))
      .toEqual(toShadedLabels(thisMonth, [addDays(today, 7)]));

    await chooseRepeatEnds(page, 'Ends after 2 times', 'End by a date');
    await pressCalendarDay(endCalendar, weekEnd);
    await expect(endCalendar).toBeHidden();
    await expect
      .poll(() => readShadedLabels(calendar))
      .toEqual(toShadedLabels(thisMonth, [addDays(today, 7), weekEnd]));

    await dialog.getByRole('button', { name: `Repeat, Weekly on ${toWeekdayName(today)}` }).click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await expect
      .poll(() => readShadedLabels(calendar))
      .toEqual(toShadedLabels(thisMonth, everyNDays(addDays(today, 1), 1, weekEnd)));
    expect(await readDueDialogLayout(page)).toEqual(allLaidOut);

    await dateField.fill(toIsoDate(laterDue));
    await expect(
      calendar.getByRole('button', { name: toDayLabel(laterDue), pressed: true })
    ).toHaveCSS('background-color', 'rgb(226, 163, 59)');
    await expect
      .poll(() => readShadedLabels(calendar))
      .toEqual(
        toShadedLabels(addMonths(laterDue, 0), everyNDays(addDays(laterDue, 1), 1, weekEnd))
      );

    await dialog.getByRole('button', { name: 'Remove the repeat' }).click();
    await expect(shadedDays(calendar)).toHaveCount(0);

    await dialog.getByRole('button', { name: "Repeat, Doesn't repeat" }).click();
    await page.getByRole('radio', { name: `Weekly on ${toWeekdayName(laterDue)}` }).click();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
    await openDialog.click();
    await expect(dateField).toHaveValue('');
    await expect(dialog.getByRole('button', { name: "Repeat, Doesn't repeat" })).toBeVisible();
    await expect(shadedDays(calendar)).toHaveCount(0);

    await pressCalendarDay(calendar, laterDue);
    await dialog.getByRole('button', { name: "Repeat, Doesn't repeat" }).click();
    await page.getByRole('radio', { name: /^Monthly on the / }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await openDialog.click();
    await calendar.getByRole('button', { name: 'Show the next month' }).click();
    const monthAfterDue = addMonths(laterDue, 1);
    await expect
      .poll(() => readShadedLabels(calendar))
      .toEqual(toShadedLabels(monthAfterDue, monthlyDates(laterDue, 3)));

    await chooseRepeatEnds(page, 'Never', 'End by a date');
    await expect(endCalendar).toBeVisible();
    await expect(shadedDays(endCalendar)).toHaveCount(0);

    await endCalendar.getByRole('button', { name: 'Close' }).click();
    await expect(endCalendar).toBeHidden();
    await expect(dialog.getByRole('button', { name: 'Repeat ends, Never' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
    await openDialog.click();
    await dialog.getByRole('button', { name: /^Repeat, Monthly on the / }).click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await expect(shadedDays(calendar).first()).toBeVisible();
    await dialog.getByRole('button', { name: 'Scroll to the bottom' }).click();
    await expect.poll(() => readDueDialogLayout(page)).toEqual(allLaidOut);
  });
});
