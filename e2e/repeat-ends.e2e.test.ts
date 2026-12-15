import { fillNewAccount } from './_fixtures/account';
import { dayFromToday, toDayLabel, toIsoDate, toMonthLabel } from './_fixtures/dates';
import {
  chooseRepeatEnds,
  chooseTodayAndDaily,
  dueDateDialog,
  pressCalendarDay,
} from './_fixtures/due';
import { rightEdge } from './_fixtures/layout';
import { addAndOpenTask, completeAllSteps, openHistory, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('repeat ends', () => {
  test('ends a daily repeat by a repeat count and by an end date, refuses ends that never come due, undoes and redoes the end, and fits at phone width', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'repeat-ends@example.com',
      password: 'a-long-test-password',
    };
    const yesterday = dayFromToday(-1);
    const today = dayFromToday(0);
    const tomorrow = dayFromToday(1);
    const dialog = dueDateDialog(page);
    const dueDate = page.getByLabel('Due date', { exact: true });
    const timesLeft = dialog.getByRole('textbox', { name: 'Times left' });
    const endDate = dialog.getByRole('textbox', { name: 'End date' });
    const endCalendar = page.getByRole('dialog', { name: 'Choose the end date' });
    const neverDue = dialog.getByText('This task would never come due again.');
    const saved = page.getByText('All changes saved');

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByLabel('Task title')).toBeVisible();

    await addAndOpenTask(page, 'Take antibiotics');
    await expect(dueDate).toHaveValue('');
    await expect(page.getByLabel('Due time', { exact: true })).toHaveValue('');

    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await dialog.getByRole('button', { name: toDayLabel(today) }).click();
    await expect(dialog.getByRole('button', { name: 'Repeat, Does not repeat' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: /^Repeat ends, / })).toHaveCount(0);

    await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await expect(dialog.getByRole('button', { name: 'Repeat ends, Endless' })).toBeVisible();

    await dialog.getByRole('button', { name: 'Repeat ends, Endless' }).click();
    await expect(
      page.getByRole('radiogroup', { name: 'Repeat ends' }).getByRole('radio')
    ).toHaveText(['Endless', 'End by a date', 'End by a repeat count']);

    await page.getByRole('radio', { name: 'End by a repeat count' }).click();
    await expect(timesLeft).toHaveValue('');

    await timesLeft.fill('1');
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(neverDue).toBeVisible();
    await expect(dialog).toBeVisible();
    await expect(dueDate).toHaveValue('');

    await timesLeft.fill('2');
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(dialog).toBeHidden();
    await expect(dueDate).toHaveValue(toIsoDate(today));
    await expect(saved).toBeVisible();

    await page.reload();
    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await expect(dialog.getByRole('button', { name: 'Repeat, Daily' })).toBeVisible();
    await expect(
      dialog.getByRole('button', { name: 'Repeat ends, End by a repeat count' })
    ).toBeVisible();
    await expect(timesLeft).toHaveValue('2');

    await chooseRepeatEnds(page, 'End by a repeat count', 'Endless');
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await expect(
      dialog.getByRole('button', { name: 'Repeat ends, End by a repeat count' })
    ).toBeVisible();
    await expect(timesLeft).toHaveValue('2');

    await dialog.getByRole('button', { name: 'Close' }).click();
    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(dueDate).toHaveValue(toIsoDate(tomorrow));

    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await expect(timesLeft).toHaveValue('1');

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
    await expect(timesLeft).toHaveValue('1');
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
    await expect(dialog.getByRole('button', { name: 'Repeat ends, Endless' })).toBeVisible();

    await chooseRepeatEnds(page, 'Endless', 'End by a date');
    await expect(endDate).toHaveValue('');
    await expect(dialog.getByRole('button', { name: 'Open the end date calendar' })).toBeVisible();

    await endDate.fill(toIsoDate(yesterday));
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(dialog.getByText('Choose an end date after the due date.')).toBeVisible();
    await expect(dueDate).toHaveValue('');

    await dialog.getByRole('button', { name: 'Open the end date calendar' }).click();
    await expect(endCalendar.getByText(toMonthLabel(today))).toBeVisible();

    await endCalendar.getByRole('button', { name: toDayLabel(today) }).click();
    await expect(endCalendar).toBeHidden();
    await expect(endDate).toHaveValue(toIsoDate(today));

    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(neverDue).toBeVisible();
    await expect(dueDate).toHaveValue('');

    await dialog.getByRole('button', { name: 'Open the end date calendar' }).click();
    await pressCalendarDay(endCalendar, tomorrow);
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
    await chooseRepeatEnds(page, 'Endless', 'End by a repeat count');
    const dialogBox = await dialog.boundingBox();
    const dialogRight = await rightEdge(dialog);
    expect(dialogBox?.x).toBeGreaterThanOrEqual(0);
    expect(dialogBox?.y).toBeGreaterThanOrEqual(0);
    expect(dialogRight).toBeLessThanOrEqual(390);
    expect((dialogBox?.y ?? 0) + (dialogBox?.height ?? 0)).toBeLessThanOrEqual(844);
    const repeatEndsButton = dialog.getByRole('button', {
      name: 'Repeat ends, End by a repeat count',
    });
    expect(await rightEdge(repeatEndsButton)).toBeLessThanOrEqual(dialogRight);
    expect(await rightEdge(timesLeft)).toBeLessThanOrEqual(dialogRight);
  });
});
