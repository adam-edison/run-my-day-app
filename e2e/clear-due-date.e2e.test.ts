import { createAccount } from './_fixtures/account';
import { dayFromToday, toDayLabel, toIsoDate } from './_fixtures/dates';
import {
  chooseRepeatEnds,
  dueDateDialog,
  endDateDialog,
  pressCalendarDay,
  repeatEndsBox,
} from './_fixtures/due';
import {
  isShownInDialogMiddle,
  readDueDialogFrame,
  readDueDialogLayout,
} from './_fixtures/due-layout';
import { isEachInside, isInsideScreen } from './_fixtures/boxes';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow, endsRow } from './_fixtures/detail-rows';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('clear button of the date field in the date dialog', () => {
  test('clears the date, its time, and its repeat with the X, refuses a date emptied by typing on a repeating task, and fits at phone width', async ({
    page,
  }) => {
    const today = dayFromToday(0);
    const dialog = dueDateDialog(page);
    const dateField = dialog.getByLabel('Date', { exact: true });
    const timeField = dialog.getByLabel('Time', { exact: true });
    const clearDate = dialog.getByRole('button', { name: 'Clear the date' });
    const setDate = dialog.getByRole('button', { name: 'Set date' });
    const openDialog = dueRow(page);
    const dueField = dueRow(page);
    const repeatLine = endsRow(page);
    const message = dialog.getByText(
      'A repeating task needs a due date. Enter a date, or remove the repeat.'
    );
    const saved = page.getByText('All changes saved');

    await createAccount(page, 'clear-due-date@example.com');
    await addAndOpenTask(page, 'Water the plants');

    await openDialog.click();
    await expect(dateField).toHaveValue('');
    await expect(clearDate).toHaveCount(0);

    await timeField.fill('09:30');
    await dialog.getByRole('button', { name: toDayLabel(today) }).click();
    await expect(clearDate).toBeVisible();
    expect(await isEachInside(clearDate, dateField)).toBe(true);
    expect(await dateField.evaluate(field => field.scrollWidth <= field.clientWidth)).toBe(true);

    await clearDate.click();
    await expect(dateField).toHaveValue('');
    await expect(timeField).toHaveValue('');
    await expect(clearDate).toHaveCount(0);

    await dialog.getByRole('button', { name: toDayLabel(today) }).click();
    await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await chooseRepeatEnds(page, 'Never', 'End by a date');
    await pressCalendarDay(endDateDialog(page), dayFromToday(10));
    await expect(endDateDialog(page)).toBeHidden();
    await setDate.click();
    await expect(dialog).toBeHidden();
    await expect(dueField).not.toHaveAccessibleName('Due, No due date');
    await expect(repeatLine).toBeVisible();
    await expect(saved).toBeVisible();

    await openDialog.click();
    await dateField.fill('');
    await expect(clearDate).toHaveCount(0);
    await setDate.click();
    await expect(dialog).toBeVisible();
    await expect(message).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Repeat, Daily' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: /^Repeat ends, Ends / })).toBeVisible();
    expect(await isInsideScreen(page, message)).toBe(true);
    expect(await readDueDialogLayout(page)).toMatchObject({
      isDialogOnScreen: true,
      isCalendarOnScreen: true,
      isTimeBesideDate: true,
      areDateAndTimeTextsUncut: true,
    });
    expect(await readDueDialogFrame(page)).toEqual({
      isTitleOnScreen: true,
      isCloseOnScreen: true,
      isSetDateOnScreen: true,
      isFillingScreen: true,
      areRowGapsClosed: true,
    });
    await dialog.getByRole('button', { name: /^Repeat ends, Ends / }).scrollIntoViewIfNeeded();
    await expect
      .poll(() => isShownInDialogMiddle(dialog.getByRole('button', { name: /^Repeat ends, / })))
      .toBe(true);

    await dateField.fill(toIsoDate(today));
    await expect(message).toHaveCount(0);
    await expect(clearDate).toBeVisible();
    expect(await isEachInside(clearDate, dateField)).toBe(true);
    expect(await dateField.evaluate(field => field.scrollWidth <= field.clientWidth)).toBe(true);

    await clearDate.click();
    await expect(dateField).toHaveValue('');
    await expect(dialog.getByRole('button', { name: 'Repeat, Does not repeat' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: /^Repeat ends, / })).toHaveCount(0);

    await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await expect(repeatEndsBox(page, 'Never')).toBeVisible();
    await expect(dateField).toHaveValue(toIsoDate(today));

    await dialog.getByRole('button', { name: 'Remove the repeat' }).click();
    await clearDate.click();
    await setDate.click();
    await expect(dialog).toBeHidden();
    await expect(dueField).toHaveAccessibleName('Due, No due date');
    await expect(repeatLine).toHaveCount(0);
    await expect(saved).toBeVisible();

    await page.reload();
    await expect(dueField).toHaveAccessibleName('Due, No due date');
    await expect(repeatLine).toHaveCount(0);

    await openDialog.click();
    await dialog.getByRole('button', { name: toDayLabel(today) }).click();
    await clearDate.click();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
    await expect(dueField).toHaveAccessibleName('Due, No due date');
    await expect(repeatLine).toHaveCount(0);
  });
});
