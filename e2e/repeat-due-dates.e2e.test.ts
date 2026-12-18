import { createAccount } from './_fixtures/account';
import {
  backToDateDialog,
  chooseCustom,
  chooseInField,
  everyField,
  repeatByBox,
  unitBox,
} from './_fixtures/custom-repeat';
import {
  dayFromToday,
  dayFromUserToday,
  toHistoryDayText,
  toIsoDate,
  toShortWeekdayName,
} from './_fixtures/dates';
import { historyField, historyRow } from './_fixtures/history';
import { chooseDueDateWithRepeat, dueDateDialog } from './_fixtures/due';
import { addAndOpenTask, completeAllSteps } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('due dates of a repeating task', () => {
  test('moves a daily task due 3 days ago to 2 days ago when completed, keeps it overdue, and records its due date and repeat in History', async ({
    page,
  }) => {
    const threeDaysAgo = dayFromToday(-3);
    const twoDaysAgo = dayFromToday(-2);
    const due = page.getByLabel('Due', { exact: true });
    const row = page.getByRole('link', { name: /^Take vitamins/ });

    await createAccount(page, 'repeat-owed-dates@example.com');
    await addAndOpenTask(page, 'Take vitamins');
    await chooseDueDateWithRepeat(page, toIsoDate(threeDaysAgo), 'Daily');
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await completeAllSteps(page, 'Ready');
    await expect(due).toHaveValue(toIsoDate(twoDaysAgo));
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.getByRole('button', { name: 'Back' }).click();
    await expect(
      row.getByRole('img', { name: `${toShortWeekdayName(twoDaysAgo)}, overdue`, exact: true })
    ).toBeVisible();

    await page
      .getByRole('tablist', { name: 'Areas' })
      .getByRole('tab', { name: 'Progress' })
      .click();
    await historyRow(page, { title: 'Take vitamins', change: 'Edited' }).last().click();
    const entry = page.getByRole('dialog', { name: 'Take vitamins' });
    await expect(historyField(entry, 'Due')).toContainText(
      `After${toHistoryDayText(threeDaysAgo)}`
    );
    await expect(historyField(entry, 'Repeat')).toContainText('AfterRepeats daily');
  });

  test('keeps a saved Monthly on the 31st when the due date moves to April 30 and completes it to May 31, lists the presets of April 30, and moves Monthly on the 30th to May 30 when completed', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const due = page.getByLabel('Due', { exact: true });

    await createAccount(page, 'repeat-month-end@example.com');
    await addAndOpenTask(page, 'Pay rent');
    await chooseDueDateWithRepeat(page, '2027-03-31', 'Monthly on the 31st');
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await dialog.getByLabel('Date', { exact: true }).fill('2027-04-30');
    await dialog.getByLabel('Date', { exact: true }).blur();
    await expect(dialog.getByRole('button', { name: 'Repeat, Monthly on the 31st' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(due).toHaveValue('2027-04-30');
    await completeAllSteps(page, 'Ready');
    await expect(due).toHaveValue('2027-05-31');

    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(due).toHaveValue('2027-04-30');
    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await dialog.getByRole('button', { name: 'Repeat, Monthly on the 31st' }).click();
    await expect(page.getByRole('radio')).toHaveText([
      'Daily',
      'Weekly on Friday',
      'Every weekday',
      'Monthly on the 30th',
      'Yearly on April 30',
      'Custom',
    ]);
    await page.getByRole('radio', { name: 'Monthly on the 30th', exact: true }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await completeAllSteps(page, 'Ready');
    await expect(due).toHaveValue('2027-05-30');
  });

  test('moves a task that repeats 7 days after completion to 7 days from today when completed', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const due = page.getByLabel('Due', { exact: true });

    await createAccount(page, 'repeat-after-completion@example.com');
    await addAndOpenTask(page, 'Clean the fridge');
    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await dialog.getByLabel('Date', { exact: true }).fill(toIsoDate(dayFromUserToday(-1)));
    await dialog.getByLabel('Date', { exact: true }).blur();
    await chooseCustom(page, 'Does not repeat');
    await everyField(page).fill('7');
    await chooseInField(page, unitBox(page, 'Days'), 'Days');
    await chooseInField(page, repeatByBox(page, 'By due dates'), 'By completion date');
    await backToDateDialog(page).click();
    await expect(
      dialog.getByRole('button', { name: 'Repeat, 7 days after completion' })
    ).toBeVisible();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await completeAllSteps(page, 'Ready');
    await expect(due).toHaveValue(toIsoDate(dayFromUserToday(7)));
  });
});
