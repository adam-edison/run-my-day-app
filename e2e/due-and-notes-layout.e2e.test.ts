import { isAbove, isInsideScreen, readBox } from './_fixtures/boxes';
import { checkEndDateMonths } from './_fixtures/calendar-months';
import {
  chooseCustom,
  chooseInField,
  everyField,
  repeatByBox,
  setRepeatButton,
  unitBox,
} from './_fixtures/custom-repeat';
import { dayFromToday, toIsoDate } from './_fixtures/dates';
import { dueRow, repeatRow } from './_fixtures/detail-rows';
import {
  chooseRepeatEnds,
  dueDateDialog,
  dueTimeDialog,
  endDateDialog,
  openHardestDueDialog,
  repeatCountDialog,
} from './_fixtures/due';
import { checkTimeZoneAndTimeErrorInDueDialog } from './_fixtures/due-time-field';
import { checkDueTimeAfterZoneChange } from './_fixtures/due-time-zone';
import {
  hasDateButtonsInOneRow,
  isShownInDialogMiddle,
  readDueDialogScroll,
} from './_fixtures/due-layout';
import {
  commentField,
  commentRows,
  notesField,
  openNotesPage,
  writeComment,
} from './_fixtures/notes-page';
import { addImagesToNotesAndComment, editNotesWhereTheyAreClicked } from './_fixtures/notes-steps';
import { checkScreen } from './_fixtures/screen-fit';
import { chooseStatus, completeAllSteps } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

const noScroll = {
  isMiddleScrolling: false,
  isTopShadowShown: false,
  isBottomShadowShown: false,
  isScrollArrowShown: false,
};

test.use({ timezoneId: 'Etc/UTC' });

test('nothing in the dialogs for due dates and repeats or on the Notes page is cut off, overlaps, or lies under a bar', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const dialog = dueDateDialog(page);
  const datesError = dialog.getByText('Choose at least one date.');

  await checkScreen(page, 'the due dialog with an end date before the due date', async () => {
    await openHardestDueDialog(page, 'due-layout@example.com');
    const error = dialog.getByText('Choose an end date after the due date.');
    await expect.poll(() => isShownInDialogMiddle(error)).toBe(true);
  });

  await checkTimeZoneAndTimeErrorInDueDialog(page);

  await checkScreen(page, 'the three choices for a missed due date', async () => {
    await dialog.getByRole('button', { name: 'If you miss one, Keep them all' }).click();
    await expect(page.getByRole('menuitem', { name: /^Keep them all, / })).toBeFocused();
  });
  await page.getByRole('menuitem', { name: /^Keep just one, / }).click();

  await checkScreen(page, 'the calendar for the end date', async () => {
    await dialog.getByRole('button', { name: /^Repeat ends, / }).click();
    await page.getByRole('menuitem', { name: 'End by a date' }).click();
    await expect(endDateDialog(page)).toBeVisible();
  });
  await checkEndDateMonths(page);
  await page.keyboard.press('Escape');

  await checkScreen(page, 'the window for the number of times', async () => {
    await chooseRepeatEnds(page, 'On May 30 2038', 'End by a repeat count');
    await expect(repeatCountDialog(page)).toBeVisible();
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'the clock', async () => {
    await dialog.getByRole('button', { name: 'Open the clock' }).click();
    await expect(dueTimeDialog(page)).toBeVisible();
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'the due dialog on a month of six weeks, without scrolling', async () => {
    await dialog.getByRole('button', { name: /^Repeat, / }).click();
    await page.getByRole('menuitem', { name: "Doesn't repeat" }).click();
    await expect.poll(() => readDueDialogScroll(page)).toEqual(noScroll);
    expect(await hasDateButtonsInOneRow(page)).toBe(true);
  });

  await checkScreen(page, 'the two choices for a one-time task that is missed', async () => {
    await dialog.getByRole('button', { name: 'If you miss it, Keep it overdue' }).click();
    await expect(page.getByRole('menuitem', { name: /^Keep it overdue, / })).toBeFocused();
  });
  await page.getByRole('menuitem', { name: /^Move it to the next day, / }).click();

  await checkScreen(page, 'a custom repeat of 7 days that skips weekends', async () => {
    await chooseCustom(page, "Doesn't repeat");
    await everyField(page).fill('7');
    await dialog.getByRole('switch', { name: 'Skip weekends' }).click();
    await setRepeatButton(page).click();
    await expect(dialog.getByText(/always lands on the same day of the week/)).toBeVisible();
    expect(await readDueDialogScroll(page, repeatByBox(page, 'By due dates'))).toEqual(noScroll);
  });
  await dialog.getByRole('switch', { name: 'Skip weekends' }).click();

  await checkScreen(page, 'a custom repeat on no day of the week', async () => {
    await chooseInField(page, unitBox(page, 'Days'), 'Weeks');
    await dialog.getByRole('checkbox', { checked: true }).click();
    await setRepeatButton(page).click();
    await expect(dialog.getByText('Choose at least one day.')).toBeVisible();
    expect(await readDueDialogScroll(page, repeatByBox(page, 'By due dates'))).toEqual(noScroll);
  });

  await checkScreen(page, 'a custom repeat of 0 months', async () => {
    await chooseInField(page, unitBox(page, 'Weeks'), 'Months');
    await everyField(page).fill('0');
    await setRepeatButton(page).click();
    await expect(dialog.getByText(/^Enter how often it repeats/)).toBeVisible();
    expect(await readDueDialogScroll(page, repeatByBox(page, 'By due dates'))).toEqual(noScroll);
  });

  await checkScreen(page, 'a custom repeat of years', async () => {
    await chooseInField(page, unitBox(page, 'Month'), 'Year');
    await expect(unitBox(page, 'Year')).toBeVisible();
  });
  await chooseInField(page, unitBox(page, 'Year'), 'Month');

  await checkScreen(page, 'a custom repeat by specific dates', async () => {
    await chooseInField(page, repeatByBox(page, 'By due dates'), 'By specific dates');
    await setRepeatButton(page).click();
    await expect(datesError).toBeVisible();
    expect(await readDueDialogScroll(page, repeatByBox(page, 'By specific dates'))).toEqual(
      noScroll
    );
  });

  await checkScreen(page, 'a custom repeat of 999 months after completion', async () => {
    await chooseInField(page, repeatByBox(page, 'By specific dates'), 'By completion date');
    await everyField(page).fill('999');
    await expect(dialog.getByText('999 months after completion', { exact: true })).toBeVisible();
  });

  await checkScreen(page, 'the task with its last completion under its repeat', async () => {
    await everyField(page).fill('1');
    await setRepeatButton(page).click();
    await dialog.getByLabel('Date', { exact: true }).fill(toIsoDate(dayFromToday(0)));
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await completeAllSteps(page, 'Ready');
    await page.getByRole('status').getByRole('button', { name: 'Close' }).click();
    const lastDone = page.getByRole('group', { name: /^Last done, / });
    await expect(lastDone).toBeVisible();
    const missed = page.getByRole('button', { name: 'If missed, Move it to the next day' });
    expect(await isAbove(repeatRow(page), missed)).toBe(true);
    expect(await isAbove(missed, lastDone)).toBe(true);
    expect(await isAbove(dueRow(page), repeatRow(page))).toBe(true);
  });

  await checkScreen(page, 'the due dialog with a repeat but no date', async () => {
    const error = dialog.getByText(/^A repeating task needs a due date\./);
    await dueRow(page).click();
    await dialog.getByLabel('Date', { exact: true }).fill('');
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect.poll(() => isShownInDialogMiddle(error)).toBe(true);
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'the question before a recurring task is canceled', async () => {
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await chooseStatus(page, 'Ready', 'Canceled');
    await expect(page.getByRole('dialog', { name: 'Cancel this recurring task?' })).toBeVisible();
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'the Notes page with long notes and long comments', async () => {
    await openNotesPage(page);
    await notesField(page).fill('Transfer the deposit from checking. '.repeat(60));
    await writeComment(page, 'x'.repeat(2000));
    await writeComment(page, 'Valve ordered');
    await expect(commentRows(page)).toHaveCount(2);
  });

  await checkScreen(page, 'a new comment that is saved while its box is open', async () => {
    await page.getByRole('button', { name: 'Add comment', exact: true }).click();
    const saved = page.waitForResponse('**/rpc/taskComments/add');
    await commentField(page).pressSequentially('The new valve');
    await saved;
  });

  await checkScreen(page, 'the question before that comment is deleted', async () => {
    await page.getByRole('button', { name: 'Delete comment' }).first().click();
    await expect(page.getByRole('dialog', { name: 'Delete this comment?' })).toBeVisible();
  });
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(commentRows(page)).toHaveCount(2);

  await test.step('a click in the notes puts the cursor there', () =>
    editNotesWhereTheyAreClicked(page));

  await checkScreen(page, 'images in the notes and in a comment after a reload', () =>
    addImagesToNotesAndComment(page)
  );

  await test.step('the message about a comment that is not saved yet', async () => {
    const message = page.getByText('Your comment is not saved yet. Trying again…');
    await page.route('**/rpc/taskComments/**', route => route.abort('internetdisconnected'));
    await commentRows(page).getByText('Valve ordered').click();
    await commentField(page).fill('Valve arrives Friday');
    await commentField(page).press('Escape');
    await expect.poll(() => isInsideScreen(page, message)).toBe(true);
    const back = await readBox(page.getByRole('button', { name: 'Back to the task' }));
    expect((await readBox(message)).y).toBeGreaterThanOrEqual(back.y + back.height);
  });

  await test.step('a due time in Tokyo keeps its moment when the time zone in settings changes', async () => {
    await page.unroute('**/rpc/taskComments/**');
    await checkDueTimeAfterZoneChange(page);
  });
});
