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
import { chooseRepeatEnds, dueDateDialog, pressCalendarDay } from './_fixtures/due';
import { readDueDialogLayout } from './_fixtures/layout';
import {
  everyNDays,
  monthlyDates,
  readShadedLabels,
  readShadedLooks,
  shadedDays,
  toShadedLabels,
} from './_fixtures/shading';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' });

test.describe('repeat shading', () => {
  test('shades the coming repeat dates as the repeat, its end, and the due date change, and fits at desktop and phone width', async ({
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
    const endDate = dialog.getByRole('textbox', { name: 'End date' });
    const endCalendar = page.getByRole('dialog', { name: 'Choose the end date' });
    const openDialog = page.getByRole('button', { name: 'Open the due date dialog' });
    const allLaidOut = {
      isDialogOnScreen: true,
      isCalendarOnScreen: true,
      areFieldsStacked: true,
      areShadedDaysInsideCalendar: true,
      areShadedDaysRoundInTheirCells: true,
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByLabel('Task title')).toBeVisible();

    await addAndOpenTask(page, 'Take out recycling');
    await expect(page.getByLabel('Due date', { exact: true })).toHaveValue('');
    await expect(page.getByLabel('Due time', { exact: true })).toHaveValue('');

    await openDialog.click();
    await expect(calendar.getByText(toMonthLabel(today))).toBeVisible();
    await expect(shadedDays(calendar)).toHaveCount(0);

    await calendar.getByRole('button', { name: toDayLabel(today), exact: true }).click();
    const chosenToday = calendar.getByRole('button', { name: toDayLabel(today), pressed: true });
    await expect(chosenToday).toHaveCSS('background-color', 'rgb(226, 163, 59)');
    await expect(shadedDays(calendar)).toHaveCount(0);

    await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: `Weekly on ${toWeekdayName(today)}` }).click();
    await expect.poll(() => readShadedLabels(calendar)).toEqual(toShadedLabels(thisMonth, weekly));
    await expect(shadedDays(calendar).first()).toHaveCSS('background-color', 'rgb(247, 232, 207)');
    await expect(chosenToday).toHaveCSS('background-color', 'rgb(226, 163, 59)');

    await calendar.getByRole('button', { name: 'Show the next month' }).click();
    await expect(calendar.getByText(toMonthLabel(nextMonth))).toBeVisible();
    await expect.poll(() => readShadedLabels(calendar)).toEqual(toShadedLabels(nextMonth, weekly));
    await expect.poll(() => readShadedLooks(calendar)).toHaveLength(1);

    await calendar.getByRole('button', { name: 'Show this month' }).click();
    await expect(calendar.getByText(toMonthLabel(today))).toBeVisible();
    await expect.poll(() => readShadedLabels(calendar)).toEqual(toShadedLabels(thisMonth, weekly));

    await chooseRepeatEnds(page, 'Endless', 'End by a repeat count');
    await dialog.getByRole('textbox', { name: 'Times left' }).fill('2');
    await expect
      .poll(() => readShadedLabels(calendar))
      .toEqual(toShadedLabels(thisMonth, [addDays(today, 7)]));

    await chooseRepeatEnds(page, 'End by a repeat count', 'End by a date');
    await endDate.fill(toIsoDate(weekEnd));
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

    await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: `Weekly on ${toWeekdayName(laterDue)}` }).click();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
    await openDialog.click();
    await expect(dateField).toHaveValue('');
    await expect(dialog.getByRole('button', { name: 'Repeat, Does not repeat' })).toBeVisible();
    await expect(shadedDays(calendar)).toHaveCount(0);

    await pressCalendarDay(calendar, laterDue);
    await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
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

    await chooseRepeatEnds(page, 'Endless', 'End by a date');
    await expect(endDate).toHaveValue('');
    await expect(shadedDays(calendar)).toHaveCount(0);

    await dialog.getByRole('button', { name: 'Open the end date calendar' }).click();
    await expect(endCalendar).toBeVisible();
    await expect(shadedDays(endCalendar)).toHaveCount(0);

    await endCalendar.getByRole('button', { name: 'Close' }).click();
    await expect(endCalendar).toBeHidden();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
    await page.setViewportSize({ width: 390, height: 844 });
    await openDialog.click();
    await dialog.getByRole('button', { name: /^Repeat, Monthly on the / }).click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await expect(shadedDays(calendar).first()).toBeVisible();
    expect(await readDueDialogLayout(page)).toEqual(allLaidOut);
  });
});
