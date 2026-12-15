import { fillNewAccount } from './_fixtures/account';
import {
  dayFromToday,
  toDayLabel,
  toIsoDate,
  toMonthLabel,
  toShortDayLabel,
} from './_fixtures/dates';
import {
  chooseRepeatEnds,
  chooseTodayAndDaily,
  dueDateDialog,
  endDateDialog,
  pressCalendarDay,
  repeatCountDialog,
  repeatEndsBox,
} from './_fixtures/due';
import { isInsideScreen } from './_fixtures/boxes';
import { addAndOpenTask, completeAllSteps, openHistory, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('repeat ends', () => {
  test('ends a daily repeat by a repeat count and by an end date chosen in their pickers, refuses an end before a moved due date, notes the last time, undoes and redoes the end, and fits at phone width', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'repeat-ends@example.com',
      password: 'a-long-test-password',
    };
    const today = dayFromToday(0);
    const lastMonthMiddle = new Date(today.getFullYear(), today.getMonth() - 1, 15);
    const tomorrow = dayFromToday(1);
    const dialog = dueDateDialog(page);
    const dueDate = page.getByLabel('Due', { exact: true });
    const endCalendar = endDateDialog(page);
    const countPanel = repeatCountDialog(page);
    const timesLeft = countPanel.getByRole('textbox', { name: 'Times left' });
    const lastTime = dialog.getByText('This will be the last time this task comes due.');
    const saved = page.getByText('All changes saved');

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByLabel('Task title')).toBeVisible();

    await addAndOpenTask(page, 'Take antibiotics');
    await expect(dueDate).toHaveValue('');

    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await dialog.getByRole('button', { name: toDayLabel(today) }).click();
    await expect(dialog.getByRole('button', { name: 'Repeat, Does not repeat' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: /^Repeat ends, / })).toHaveCount(0);

    await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await expect(repeatEndsBox(page, 'Never')).toBeVisible();

    await repeatEndsBox(page, 'Never').click();
    await expect(
      page.getByRole('radiogroup', { name: 'Repeat ends' }).getByRole('radio')
    ).toHaveText(['Endless', 'End by a date', 'End by a repeat count']);

    await page.getByRole('radio', { name: 'End by a repeat count' }).click();
    await expect(timesLeft).toBeFocused();
    await expect(timesLeft).toHaveValue('');
    await expect(timesLeft).toHaveAttribute('enterkeyhint', 'done');

    await timesLeft.fill('0');
    await countPanel.getByRole('button', { name: 'Set', exact: true }).click();
    await expect(
      countPanel.getByText('Enter the times left as a number from 1 to 999.')
    ).toBeVisible();

    await timesLeft.fill('1');
    await countPanel.getByRole('button', { name: 'Set', exact: true }).click();
    await expect(countPanel).toBeHidden();
    await expect(repeatEndsBox(page, 'Ends after 1 time')).toBeVisible();
    await expect(lastTime).toBeVisible();

    await chooseRepeatEnds(page, 'Ends after 1 time', 'End by a repeat count');
    await expect(timesLeft).toBeFocused();
    await expect(timesLeft).toHaveValue('1');
    await timesLeft.fill('2');
    await timesLeft.press('Enter');
    await expect(countPanel).toBeHidden();
    await expect(repeatEndsBox(page, 'Ends after 2 times')).toBeVisible();
    await expect(lastTime).toBeHidden();

    await chooseRepeatEnds(page, 'Ends after 2 times', 'End by a repeat count');
    await expect(timesLeft).toBeFocused();
    await timesLeft.fill('7');
    await countPanel.getByRole('button', { name: 'Close' }).click();
    await expect(countPanel).toBeHidden();
    await expect(repeatEndsBox(page, 'Ends after 2 times')).toBeVisible();

    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(dialog).toBeHidden();
    await expect(dueDate).toHaveValue(toIsoDate(today));
    await expect(saved).toBeVisible();

    await page.reload();
    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await expect(dialog.getByRole('button', { name: 'Repeat, Daily' })).toBeVisible();
    await expect(repeatEndsBox(page, 'Ends after 2 times')).toBeVisible();

    await chooseRepeatEnds(page, 'Ends after 2 times', 'Endless');
    await expect(repeatEndsBox(page, 'Never')).toBeVisible();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await expect(repeatEndsBox(page, 'Ends after 2 times')).toBeVisible();

    await dialog.getByRole('button', { name: 'Close' }).click();
    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(dueDate).toHaveValue(toIsoDate(tomorrow));

    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await expect(repeatEndsBox(page, 'Ends after 1 time')).toBeVisible();

    await dialog.getByRole('button', { name: 'Close' }).click();
    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await expect(dueDate).toHaveValue(toIsoDate(tomorrow));
    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await expect(dialog.getByRole('button', { name: 'Repeat, Does not repeat' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close' }).click();

    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(dueDate).toHaveValue(toIsoDate(tomorrow));
    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await expect(dialog.getByRole('button', { name: 'Repeat, Daily' })).toBeVisible();
    await expect(repeatEndsBox(page, 'Ends after 1 time')).toBeVisible();
    await dialog.getByRole('button', { name: 'Close' }).click();

    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await expect(dialog.getByRole('button', { name: 'Repeat, Does not repeat' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(saved).toBeVisible();

    await openHistory(page);
    await expect(
      page.getByRole('listitem').filter({ hasText: 'Repeat ended' }).filter({
        hasText: 'Take antibiotics',
      })
    ).toBeVisible();

    await openPlan(page);
    await addAndOpenTask(page, 'Water the garden');
    await chooseTodayAndDaily(page, today);
    await expect(repeatEndsBox(page, 'Never')).toBeVisible();

    await chooseRepeatEnds(page, 'Never', 'End by a date');
    await expect(endCalendar).toBeVisible();
    await expect(
      endCalendar.getByText(`Choose a date on or after ${toShortDayLabel(today)}`)
    ).toBeVisible();
    await expect(endCalendar.getByText(toMonthLabel(today))).toBeVisible();
    await endCalendar.getByRole('button', { name: 'Show the previous month' }).click();
    await expect(
      endCalendar.getByRole('button', { name: toDayLabel(lastMonthMiddle) })
    ).toBeDisabled();
    await endCalendar.getByRole('button', { name: 'Show this month' }).click();
    await expect(endCalendar.getByText(toMonthLabel(today))).toBeVisible();

    await endCalendar.getByRole('button', { name: toDayLabel(today) }).click();
    await expect(endCalendar).toBeHidden();
    await expect(repeatEndsBox(page, `Ends ${toShortDayLabel(today)}`)).toBeVisible();
    await expect(lastTime).toBeVisible();

    await pressCalendarDay(dialog.getByRole('group', { name: 'Calendar' }), tomorrow);
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(dialog.getByText('Choose an end date after the due date.')).toBeVisible();
    await expect(dueDate).toHaveValue('');

    await pressCalendarDay(dialog.getByRole('group', { name: 'Calendar' }), today);
    await expect(dialog.getByText('Choose an end date after the due date.')).toBeHidden();
    await chooseRepeatEnds(page, `Ends ${toShortDayLabel(today)}`, 'End by a date');
    await pressCalendarDay(endCalendar, tomorrow);
    await expect(repeatEndsBox(page, `Ends ${toShortDayLabel(tomorrow)}`)).toBeVisible();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(dialog).toBeHidden();
    await expect(saved).toBeVisible();

    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(dueDate).toHaveValue(toIsoDate(tomorrow));

    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await expect(dialog.getByRole('button', { name: 'Repeat, Does not repeat' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(saved).toBeVisible();
    await openHistory(page);
    await expect(
      page.getByRole('listitem').filter({ hasText: 'Repeat ended' }).filter({
        hasText: 'Water the garden',
      })
    ).toBeVisible();

    await openPlan(page);
    await addAndOpenTask(page, 'Stretch');
    await chooseTodayAndDaily(page, today);
    await chooseRepeatEnds(page, 'Never', 'End by a repeat count');
    expect(await isInsideScreen(page, countPanel)).toBe(true);
    expect(await isInsideScreen(page, timesLeft)).toBe(true);
  });
});
