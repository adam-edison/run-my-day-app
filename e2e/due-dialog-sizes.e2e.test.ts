import { createAccount } from './_fixtures/account';
import { dueDateDialog, openHardestDueDialog } from './_fixtures/due';
import {
  hasDateButtonsInOneRow,
  readDueDialogFrame,
  readDueDialogLayout,
} from './_fixtures/due-layout';
import { expectFit, fitting, readPartsFit } from './_fixtures/parts-fit';
import { isEachInside, isInsideScreen } from './_fixtures/boxes';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow } from './_fixtures/detail-rows';

const endBeforeDue = 'Choose an end date after the due date.';

const phoneFrame = {
  isTitleOnScreen: true,
  isCloseOnScreen: true,
  isSetDateOnScreen: true,
  isFillingScreen: true,
  areRowGapsClosed: true,
};

test.use({ timezoneId: 'America/New_York' });

test.describe('due date dialog at phone size', () => {
  test('fits the plain date dialog at 393 by 659', async ({ page }) => {
    const dialog = dueDateDialog(page);

    await page.clock.setFixedTime(new Date('2026-12-29T17:00:00.000Z'));
    await createAccount(page, 'due-dialog-sizes-plain@example.com');
    await addAndOpenTask(page, 'Call the bank');
    await dueRow(page).click();
    await expect(dialog).toBeVisible();
    await expect.poll(() => readDueDialogFrame(page)).toEqual(phoneFrame);
    expect(await isInsideScreen(page, dialog)).toBe(true);
    expect(await readPartsFit(dialog)).toEqual(fitting);
    expect(await hasDateButtonsInOneRow(page)).toBe(true);

    await dialog.getByRole('button', { name: 'Tomorrow (Wed 30th)' }).click();
    await dialog.getByLabel('Time', { exact: true }).fill('23:59');
    await dialog.getByRole('switch', { name: 'Optional' }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(dueRow(page)).toHaveAccessibleName('Due, Tomorrow (Wed 30th) 23:59, optional');
    await expectFit(page, page.getByRole('form', { name: 'Edit task' }));
  });

  test('fits the date dialog with a repeat, an end date, the clear button of the date, the end date error, and the empty date error at 393 by 659', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const dateField = dialog.getByLabel('Date', { exact: true });
    const emptyDate = dialog.getByText(
      'A repeating task needs a due date. Enter a date, or remove the repeat.'
    );
    const laidOut = {
      isDialogOnScreen: true,
      isCalendarOnScreen: true,
      isTimeBesideDate: true,
      areDateAndTimeTextsUncut: true,
      areFieldsStacked: true,
    };

    await page.clock.setFixedTime(new Date('2026-12-29T17:00:00.000Z'));
    await openHardestDueDialog(page, 'due-dialog-sizes-hardest@example.com');
    await expect.poll(() => readDueDialogLayout(page)).toMatchObject(laidOut);
    expect(await readDueDialogFrame(page)).toEqual(phoneFrame);
    expect(await isInsideScreen(page, dialog.getByText(endBeforeDue))).toBe(true);
    expect(await readPartsFit(dialog)).toEqual(fitting);
    expect(await hasDateButtonsInOneRow(page)).toBe(true);
    await expect
      .poll(() => isEachInside(dialog.getByRole('button', { name: 'Clear the date' }), dateField))
      .toBe(true);

    await dateField.fill('2027-05-10');
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await dueRow(page).click();
    await dateField.fill('');
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(emptyDate).toBeVisible();
    await expect.poll(() => isInsideScreen(page, emptyDate)).toBe(true);
    await expect
      .poll(() => readDueDialogLayout(page))
      .toMatchObject({
        isDialogOnScreen: true,
        isCalendarOnScreen: true,
        isTimeBesideDate: true,
        areDateAndTimeTextsUncut: true,
      });
    await expect.poll(() => readDueDialogFrame(page)).toEqual(phoneFrame);
  });
});
