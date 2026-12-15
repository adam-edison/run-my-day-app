import { hasNoOverlaps, isInsideScreen, isPageInsideScreenWidth } from './_fixtures/boxes';
import {
  backToDateDialog,
  chooseCustom,
  chooseInField,
  everyField,
  openDateDialogOnNewTask,
  repeatByBox,
} from './_fixtures/custom-repeat';
import { dueDateDialog } from './_fixtures/due';
import { readCheckboxLayout, readDueDialogScroll } from './_fixtures/due-layout';
import { expect, test } from './_fixtures/test-with-server';

const sameWeekday =
  'Every 7 days, or any multiple of 7, always lands on the same day of the week. ' +
  'Turn off Skip weekends or change the number.';

const noScroll = {
  isMiddleScrolling: false,
  isTopShadowShown: false,
  isBottomShadowShown: false,
  isScrollArrowShown: false,
};

test.describe('custom repeat page fit', () => {
  for (const size of [
    { width: 1280, height: 800 },
    { width: 390, height: 844 },
  ]) {
    test(`shows every 1 day by due dates with no scrolling and no overlaps at ${size.width} by ${size.height}`, async ({
      page,
    }) => {
      const dialog = dueDateDialog(page);
      const repeatBy = dialog.getByRole('button', { name: 'Repeat by, By due dates' });
      const parts = [
        backToDateDialog(page),
        repeatBy,
        everyField(page),
        dialog.getByRole('button', { name: 'Unit, Day' }),
        dialog.getByRole('checkbox', { name: 'Skip weekends' }),
      ];

      await page.setViewportSize(size);
      await openDateDialogOnNewTask(page, `custom-fit-${size.width}@example.com`, '2027-01-14');
      await chooseCustom(page, 'Does not repeat');

      expect(await readDueDialogScroll(page, repeatBy)).toEqual(noScroll);
      expect(await isPageInsideScreenWidth(page)).toBe(true);
      for (const part of parts) {
        expect(await isInsideScreen(page, part)).toBe(true);
      }
      expect(hasNoOverlaps(await Promise.all(parts.map(part => part.boundingBox())))).toBe(true);
    });
  }

  for (const size of [
    { width: 360, height: 680 },
    { width: 375, height: 660 },
  ]) {
    test(`shows the month choice with its hint and an error, then a six-week month of specific dates with its error, with no scrolling at ${size.width} by ${size.height}`, async ({
      page,
    }) => {
      const dialog = dueDateDialog(page);
      const intervalError = dialog.getByText(
        'Enter how often it repeats as a number from 1 to 999.'
      );
      const datesError = dialog.getByText('Choose at least one date.');

      await page.setViewportSize(size);
      await openDateDialogOnNewTask(page, `custom-fit-${size.width}@example.com`, '2027-05-10');
      await chooseCustom(page, 'Does not repeat');
      await chooseInField(page, dialog.getByRole('button', { name: 'Unit, Day' }), 'Month');
      await everyField(page).fill('0');
      await backToDateDialog(page).click();
      await expect(intervalError).toBeVisible();

      expect(await readDueDialogScroll(page, repeatByBox(page, 'By due dates'))).toEqual(noScroll);
      expect(await isInsideScreen(page, backToDateDialog(page))).toBe(true);
      expect(await isInsideScreen(page, intervalError)).toBe(true);
      expect(await isPageInsideScreenWidth(page)).toBe(true);

      await chooseInField(page, repeatByBox(page, 'By due dates'), 'By specific dates');
      await backToDateDialog(page).click();
      await expect(datesError).toBeVisible();

      await expect(dialog.getByRole('button', { name: /^June 6, 2027/ })).toBeVisible();
      expect(await readDueDialogScroll(page, repeatByBox(page, 'By specific dates'))).toEqual(
        noScroll
      );
      expect(await isInsideScreen(page, backToDateDialog(page))).toBe(true);
      expect(await isInsideScreen(page, datesError)).toBe(true);
      expect(
        await isInsideScreen(page, dialog.getByRole('button', { name: /^June 6, 2027/ }))
      ).toBe(true);
    });

    test(`shows the Skip weekends checkbox with its label beside the box, its hint, and the same-weekday error with no scrolling at ${size.width} by ${size.height}`, async ({
      page,
    }) => {
      const dialog = dueDateDialog(page);
      const skipWeekends = dialog.getByRole('checkbox', { name: 'Skip weekends' });
      const hint = dialog.getByText('Saturday and Sunday dates are dropped, and counting goes on.');
      const error = dialog.getByText(sameWeekday);

      await page.setViewportSize(size);
      await openDateDialogOnNewTask(page, `custom-skip-${size.width}@example.com`, '2027-05-10');
      await chooseCustom(page, 'Does not repeat');
      await everyField(page).fill('7');
      await skipWeekends.click();
      await backToDateDialog(page).click();
      await expect(error).toBeVisible();

      await expect(skipWeekends).toHaveAttribute('aria-checked', 'true');
      expect(await readDueDialogScroll(page, repeatByBox(page, 'By due dates'))).toEqual(noScroll);
      expect(await readCheckboxLayout(skipWeekends)).toEqual({
        isBoxSquare: true,
        isLabelBesideBox: true,
      });
      for (const part of [skipWeekends, hint, error]) {
        expect(await isInsideScreen(page, part)).toBe(true);
      }
      expect(await isPageInsideScreenWidth(page)).toBe(true);
    });

    test(`keeps every part of 12 months after completion inside the dialog at ${size.width} by ${size.height}`, async ({
      page,
    }) => {
      const dialog = dueDateDialog(page);
      const parts = [
        everyField(page),
        dialog.getByRole('button', { name: 'Unit, Months' }),
        dialog.getByText('after completion', { exact: true }),
      ];

      await page.setViewportSize(size);
      await openDateDialogOnNewTask(page, `custom-gap-${size.width}@example.com`, '2027-05-10');
      await chooseCustom(page, 'Does not repeat');
      await chooseInField(page, repeatByBox(page, 'By due dates'), 'By completion date');
      await everyField(page).fill('12');
      await chooseInField(page, dialog.getByRole('button', { name: 'Unit, Days' }), 'Months');

      expect(await readDueDialogScroll(page, repeatByBox(page, 'By completion date'))).toEqual(
        noScroll
      );
      expect(await isPageInsideScreenWidth(page)).toBe(true);
      for (const part of parts) {
        expect(await isInsideScreen(page, part)).toBe(true);
      }
      expect(hasNoOverlaps(await Promise.all(parts.map(part => part.boundingBox())))).toBe(true);
    });

    test(`wraps the seven day pills inside the dialog with the no-day error at ${size.width} by ${size.height}`, async ({
      page,
    }) => {
      const dialog = dueDateDialog(page);
      const days = dialog.getByRole('group', { name: 'On days' });
      const error = dialog.getByText('Choose at least one day.');

      await page.setViewportSize(size);
      await openDateDialogOnNewTask(page, `custom-days-${size.width}@example.com`, '2027-05-10');
      await chooseCustom(page, 'Does not repeat');
      await chooseInField(page, dialog.getByRole('button', { name: 'Unit, Day' }), 'Week');
      await dialog.getByRole('checkbox', { name: 'Monday' }).click();
      await backToDateDialog(page).click();
      await expect(error).toBeVisible();

      expect(
        await readDueDialogScroll(page, dialog.getByRole('button', { name: /^Repeat by, / }))
      ).toEqual(noScroll);
      expect(await isInsideScreen(page, days)).toBe(true);
      expect(await isInsideScreen(page, error)).toBe(true);
      expect(await isPageInsideScreenWidth(page)).toBe(true);
      expect(
        hasNoOverlaps(
          await Promise.all(
            (await days.getByRole('checkbox').all()).map(pill => pill.boundingBox())
          )
        )
      ).toBe(true);
    });
  }
});
