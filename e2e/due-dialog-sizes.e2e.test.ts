import { createAccount } from './_fixtures/account';
import { dueDateDialog, openHardestDueDialog } from './_fixtures/due';
import { readDueDialogFrame, readDueDialogLayout } from './_fixtures/due-layout';
import { isInsideScreen } from './_fixtures/boxes';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

const endBeforeDue = 'Choose an end date after the due date.';

const desktopFrame = {
  isTitleOnScreen: true,
  isCloseOnScreen: true,
  isSetDateOnScreen: true,
  isFillingScreen: false,
  areRowGapsClosed: true,
};

const phoneFrame = { ...desktopFrame, isFillingScreen: true };

test.use({ viewport: { width: 390, height: 844 } });

test.describe('due date dialog at desktop and phone sizes', () => {
  test('fits the plain date dialog at 1280 by 800 and 393 by 659', async ({ page }) => {
    const dialog = dueDateDialog(page);

    await createAccount(page, 'due-dialog-sizes-plain@example.com');
    await addAndOpenTask(page, 'Call the bank');
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await expect(dialog).toBeVisible();
    await expect.poll(() => readDueDialogFrame(page)).toEqual(desktopFrame);
    expect(await isInsideScreen(page, dialog)).toBe(true);

    await page.setViewportSize({ width: 393, height: 659 });
    await expect.poll(() => readDueDialogFrame(page)).toEqual(phoneFrame);
    expect(await isInsideScreen(page, dialog)).toBe(true);
  });

  test('fits the date dialog with a repeat, an end date, and the end date error at 1280 by 800 and 393 by 659', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const laidOut = {
      isDialogOnScreen: true,
      isCalendarOnScreen: true,
      isTimeBesideDate: true,
      areDateAndTimeTextsUncut: true,
      areFieldsStacked: true,
    };

    await page.setViewportSize({ width: 1280, height: 800 });
    await openHardestDueDialog(page, 'due-dialog-sizes-hardest@example.com');
    await expect.poll(() => readDueDialogLayout(page)).toMatchObject(laidOut);
    expect(await readDueDialogFrame(page)).toEqual(desktopFrame);
    expect(await isInsideScreen(page, dialog.getByText(endBeforeDue))).toBe(true);

    await page.setViewportSize({ width: 393, height: 659 });
    await expect.poll(() => readDueDialogLayout(page)).toMatchObject(laidOut);
    expect(await readDueDialogFrame(page)).toEqual(phoneFrame);
    expect(await isInsideScreen(page, dialog.getByText(endBeforeDue))).toBe(true);
  });
});
