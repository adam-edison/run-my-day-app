import { dueDateDialog, openDueDialogOnDate, openHardestDueDialog } from './_fixtures/due';
import { isShownInDialogMiddle, readDueDialogScroll } from './_fixtures/due-layout';
import { isInsideScreen } from './_fixtures/boxes';
import { expect, test } from './_fixtures/test-with-server';

const endBeforeDue = 'Choose an end date after the due date.';

test.describe('due date dialog fit on phones', () => {
  test('shows a six-week month, the Optional switch, and the Repeat field with no scrolling at 393 by 659', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const noScroll = {
      isMiddleScrolling: false,
      isTopShadowShown: false,
      isBottomShadowShown: false,
      isScrollArrowShown: false,
    };

    await page.setViewportSize({ width: 393, height: 659 });
    await openDueDialogOnDate(page, 'due-dialog-fit@example.com', '2027-05-10');

    await expect(dialog.getByRole('switch', { name: 'Optional' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Repeat, Does not repeat' })).toBeVisible();
    expect(await readDueDialogScroll(page)).toEqual(noScroll);
    expect(await isInsideScreen(page, dialog.getByRole('button', { name: /^May 31, 2027/ }))).toBe(
      true
    );
    expect(await isInsideScreen(page, dialog.getByRole('button', { name: 'Set date' }))).toBe(true);
  });

  test('shows the hidden-content shadows and the scroll arrow on a 360 by 640 screen, scrolls the end date error into view after Set date, and reaches every part by scrolling', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const arrow = dialog.getByRole('button', { name: 'Scroll to the bottom' });
    const dateField = dialog.getByLabel('Date', { exact: true });

    await page.setViewportSize({ width: 360, height: 640 });
    await openHardestDueDialog(page, 'due-dialog-scroll@example.com');

    await expect.poll(() => isShownInDialogMiddle(dialog.getByText(endBeforeDue))).toBe(true);
    await expect
      .poll(() => readDueDialogScroll(page))
      .toEqual({
        isMiddleScrolling: true,
        isTopShadowShown: true,
        isBottomShadowShown: false,
        isScrollArrowShown: false,
      });

    await dialog.getByRole('group', { name: 'Calendar' }).hover();
    await page.mouse.wheel(0, -1000);
    await expect.poll(() => isShownInDialogMiddle(dateField)).toBe(true);
    await expect
      .poll(() => readDueDialogScroll(page))
      .toEqual({
        isMiddleScrolling: true,
        isTopShadowShown: false,
        isBottomShadowShown: true,
        isScrollArrowShown: true,
      });
    await expect.poll(() => isShownInDialogMiddle(dialog.getByText(endBeforeDue))).toBe(false);

    await arrow.click();
    await expect.poll(() => isShownInDialogMiddle(dialog.getByText(endBeforeDue))).toBe(true);
    await expect
      .poll(() => isShownInDialogMiddle(dialog.getByRole('button', { name: /^Repeat ends, / })))
      .toBe(true);
    await expect(arrow).toHaveCount(0);
    expect(await isInsideScreen(page, dialog.getByRole('button', { name: 'Set date' }))).toBe(true);
  });
});
