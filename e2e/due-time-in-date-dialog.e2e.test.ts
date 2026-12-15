import { fillNewAccount } from './_fixtures/account';
import { chooseRepeatEnds, dueDateDialog, dueTimeDialog } from './_fixtures/due';
import {
  readDueClockLayout,
  readDueDialogFrame,
  readDueDialogLayout,
} from './_fixtures/due-layout';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 1280, height: 800 } });

test.describe('due time inside the date dialog', () => {
  test('sets the date and the time in one dialog, refuses a bad time, keeps the time on a closed clock, empties and undoes it, and fits at desktop and phone width', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'due-time-in-date-dialog@example.com',
      password: 'a-long-test-password',
    };
    const dialog = dueDateDialog(page);
    const clock = dueTimeDialog(page);
    const due = page.getByLabel('Due', { exact: true });
    const openDialog = page.getByRole('button', { name: 'Open the due date dialog' });
    const dateField = dialog.getByLabel('Date', { exact: true });
    const timeField = dialog.getByLabel('Time', { exact: true });
    const openClock = dialog.getByRole('button', { name: 'Open the clock' });
    const setDate = dialog.getByRole('button', { name: 'Set date' });
    const setTime = clock.getByRole('button', { name: 'Set time' });
    const saved = page.getByText('All changes saved');
    const repeat = page.getByRole('form', { name: 'Edit task' }).getByRole('img', {
      name: 'Repeats daily',
    });
    const dialogLaidOut = {
      isDialogOnScreen: true,
      isCalendarOnScreen: true,
      isTimeBesideDate: true,
      areDateAndTimeTextsUncut: true,
      areFieldsStacked: true,
      areShadedDaysInsideCalendar: true,
      areShadedDaysRoundInTheirCells: true,
    };
    const desktopFrame = {
      isTitleOnScreen: true,
      isCloseOnScreen: true,
      isSetDateOnScreen: true,
      isFillingScreen: false,
      areRowGapsClosed: true,
    };
    const phoneFrame = { ...desktopFrame, isFillingScreen: true };
    const clockLaidOut = {
      isDialogOnScreen: true,
      isDialOnScreen: true,
      isPageInsideScreenWidth: true,
      isSetTimeBelowDial: true,
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByLabel('Task title')).toBeVisible();

    await addAndOpenTask(page, 'Call the bank');
    await expect(due).toHaveValue('');
    await expect(page.getByLabel('Due time', { exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Open the due time dialog' })).toHaveCount(0);

    await openDialog.click();
    await expect(dialog).toBeVisible();
    await expect(timeField).toHaveValue('');
    await expect(openClock).toBeVisible();

    await timeField.fill('08:00');
    await setDate.click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Set the due date first.')).toBeVisible();
    await expect(timeField).toHaveValue('08:00');
    await expect(due).toHaveValue('');

    await dateField.fill('2099-01-15');
    await timeField.fill('8');
    await expect(dateField).toHaveValue('2099-01-15');
    await expect(timeField).toHaveValue('8');

    await setDate.click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Enter the time as hours:minutes, such as 17:00.')).toBeVisible();

    await openClock.click();
    await expect(clock).toBeVisible();
    await expect(clock.getByRole('radiogroup', { name: 'Hour' })).toBeVisible();
    await expect(setTime).toBeVisible();

    await clock.getByRole('radio', { name: '17', exact: true }).click();
    await expect(timeField).toHaveValue('17:00');
    await page.keyboard.press('Escape');
    await expect(clock).toBeHidden();
    await expect(dialog).toBeVisible();
    await expect(timeField).toHaveValue('8');

    await openClock.click();
    await clock.getByRole('radio', { name: '08', exact: true }).click();
    await setTime.click();
    await expect(clock).toBeHidden();
    await expect(timeField).toHaveValue('08:00');

    await setDate.click();
    await expect(dialog).toBeHidden();
    await expect(due).toHaveValue('2099-01-15 08:00');

    await expect(saved).toBeVisible();
    await page.reload();
    await expect(due).toHaveValue('2099-01-15 08:00');

    await openDialog.click();
    await timeField.fill('');
    await expect(timeField).toHaveValue('');
    await setDate.click();
    await expect(due).toHaveValue('2099-01-15');

    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(due).toHaveValue('2099-01-15 08:00');

    await openDialog.click();
    await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await expect(dialog.getByRole('button', { name: 'Repeat, Daily' })).toBeVisible();
    await expect.poll(() => readDueDialogLayout(page)).toEqual(dialogLaidOut);
    expect(await readDueDialogFrame(page)).toEqual(desktopFrame);

    await openClock.click();
    await expect.poll(() => readDueClockLayout(page)).toEqual(clockLaidOut);
    await setTime.click();

    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => readDueDialogLayout(page)).toEqual(dialogLaidOut);
    await expect.poll(() => readDueDialogFrame(page)).toEqual(phoneFrame);
    await openClock.click();
    await expect.poll(() => readDueClockLayout(page)).toEqual(clockLaidOut);
    await setTime.click();

    await setDate.click();
    await expect(due).toHaveValue('2099-01-15 08:00');
    await expect(repeat).toBeVisible();

    await page.getByRole('button', { name: 'Clear the due date' }).click();
    await expect(due).toHaveValue('');
    await expect(repeat).toHaveCount(0);
  });

  test('opens the date dialog at phone width with no keyboard, keeps the title and Set date on a 360 by 640 screen, types after the pencil, and sets the date with the keyboard Done key', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'due-dialog-phone@example.com',
      password: 'a-long-test-password',
    };
    const dialog = dueDateDialog(page);
    const clock = dueTimeDialog(page);
    const due = page.getByLabel('Due', { exact: true });
    const dateField = dialog.getByLabel('Date', { exact: true });
    const timeField = dialog.getByLabel('Time', { exact: true });
    const endDate = dialog.getByRole('textbox', { name: 'End date' });
    const pencil = dialog.getByRole('button', { name: 'Type the date and time' });
    const phoneFrame = {
      isTitleOnScreen: true,
      isCloseOnScreen: true,
      isSetDateOnScreen: true,
      isFillingScreen: true,
      areRowGapsClosed: true,
    };

    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByLabel('Task title')).toBeVisible();

    await addAndOpenTask(page, 'Call the bank');
    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await expect(dialog).toBeVisible();
    await expect(dateField).not.toBeFocused();
    await expect(dateField).not.toBeEditable();
    await expect(timeField).not.toBeEditable();
    await expect(pencil).toBeVisible();

    await dialog.getByRole('button', { name: 'Tomorrow' }).click();
    await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await chooseRepeatEnds(page, 'Endless', 'End by a date');
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(
      dialog.getByText('Enter the end date as year-month-day, such as 2026-12-18.')
    ).toBeVisible();
    await expect.poll(() => readDueDialogFrame(page)).toEqual(phoneFrame);

    await endDate.scrollIntoViewIfNeeded();
    await expect(endDate).toBeInViewport();
    expect(await readDueDialogFrame(page)).toEqual(phoneFrame);

    await dialog.getByRole('button', { name: 'Open the clock' }).click();
    await expect(clock).toBeVisible();
    await clock.getByRole('button', { name: 'Close' }).click();
    await expect(clock).toBeHidden();
    await expect(dialog).toBeVisible();

    await endDate.fill('2099-02-01');
    await pencil.click();
    await expect(dateField).toBeFocused();
    await expect(dateField).toBeEditable();
    await expect(dateField).toHaveAttribute('enterkeyhint', 'done');
    await expect(pencil).toHaveCount(0);

    await dateField.fill('2099-01-15');
    await dateField.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(due).toHaveValue('2099-01-15');
  });
});
