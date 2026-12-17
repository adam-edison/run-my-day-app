import {
  backToDateDialog,
  chooseCustom,
  chooseInField,
  everyField,
  openDateDialogOnNewTask,
  repeatByBox,
  unitBox,
} from './_fixtures/custom-repeat';
import { dueDateDialog } from './_fixtures/due';
import { expect, test } from './_fixtures/test-with-server';

const sameWeekday =
  'Every 7 days, or any multiple of 7, always lands on the same day of the week. ' +
  'Turn off Skip weekends or change the number.';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('custom repeat page', () => {
  test('sets a custom repeat by due dates with each unit, refuses invalid drafts, goes back, sets it, and finds it after a reload', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);
    const skipWeekends = dialog.getByRole('checkbox', { name: 'Skip weekends' });

    await openDateDialogOnNewTask(page, 'custom-repeat@example.com', '2027-01-14');
    await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await expect(page.getByRole('radio')).toHaveText([
      'Daily',
      'Weekly on Thursday',
      'Every weekday',
      'Monthly on the 14th',
      'Yearly on January 14',
      'Custom',
    ]);
    await page.getByRole('radio', { name: 'Custom', exact: true }).click();
    await expect(backToDateDialog(page)).toBeFocused();

    await expect(dialog.getByRole('button', { name: 'Repeat by, By due dates' })).toBeVisible();
    await expect(
      dialog.getByText('Due dates keep the rhythm. Completion date keeps the gap.')
    ).toHaveCount(0);
    await expect(everyField(page)).toHaveValue('1');
    await expect(skipWeekends).toHaveAttribute('aria-checked', 'false');
    await expect(dialog.getByRole('button', { name: 'Set date' })).toHaveCount(0);

    await everyField(page).fill('3');
    await chooseInField(page, unitBox(page, 'Days'), 'Days');
    await expect(everyField(page)).toHaveValue('3');

    await skipWeekends.click();
    await expect(skipWeekends).toHaveAttribute('aria-checked', 'true');
    await skipWeekends.getByText('Skip weekends').click();
    await expect(skipWeekends).toHaveAttribute('aria-checked', 'false');

    await everyField(page).fill('7');
    await skipWeekends.click();
    await backToDateDialog(page).click();
    await expect(dialog.getByText(sameWeekday)).toBeVisible();

    await everyField(page).fill('0');
    await backToDateDialog(page).click();
    await expect(
      dialog.getByText('Enter how often it repeats as a number from 1 to 999.')
    ).toBeVisible();

    await everyField(page).fill('2');
    await skipWeekends.click();
    await chooseInField(page, unitBox(page, 'Days'), 'Weeks');
    await expect(skipWeekends).toHaveCount(0);
    await expect(dialog.getByRole('checkbox', { name: 'Thursday' })).toHaveAttribute(
      'aria-checked',
      'true'
    );
    await dialog.getByRole('checkbox', { name: 'Tuesday' }).click();
    await dialog.getByRole('checkbox', { name: 'Thursday' }).click();
    await dialog.getByRole('checkbox', { name: 'Tuesday' }).click();
    await backToDateDialog(page).click();
    await expect(dialog.getByText('Choose at least one day.')).toBeVisible();
    await dialog.getByRole('checkbox', { name: 'Friday' }).click();
    await backToDateDialog(page).click();
    await expect(
      dialog.getByRole('button', { name: 'Repeat, Every 2 weeks on Friday' })
    ).toBeFocused();
    await expect(dialog.getByRole('button', { name: 'Repeat ends, Never' })).toBeVisible();

    await chooseCustom(page, 'Every 2 weeks on Friday');
    await chooseInField(page, unitBox(page, 'Weeks'), 'Months');
    await expect(everyField(page)).toHaveValue('2');
    await expect(
      dialog.getByText('A month without this day, such as the 31st in April, is skipped.')
    ).toBeVisible();
    await dialog.getByRole('button', { name: 'On, On the 14th' }).click();
    await expect(page.getByRole('radio')).toHaveText([
      'On the 14th',
      'On the 2nd Thursday',
      'On the last day',
    ]);
    await page.getByRole('radio', { name: 'On the 2nd Thursday' }).click();
    await backToDateDialog(page).click();
    await expect(
      dialog.getByRole('button', { name: 'Repeat, Every 2 months on the 2nd Thursday' })
    ).toBeVisible();

    await chooseCustom(page, 'Every 2 months on the 2nd Thursday');
    await chooseInField(page, unitBox(page, 'Months'), 'Years');
    await backToDateDialog(page).click();
    await expect(
      dialog.getByRole('button', { name: 'Repeat, Every 2 years on January 14' })
    ).toBeVisible();

    await chooseCustom(page, 'Every 2 years on January 14');
    await chooseInField(page, unitBox(page, 'Years'), 'Weeks');
    await backToDateDialog(page).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    const repeatText = page.getByRole('img', { name: 'Repeats every 2 weeks on Friday' });
    await expect(repeatText).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.reload();

    await expect(repeatText).toBeVisible();
    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await chooseCustom(page, 'Every 2 weeks on Friday');
    await expect(everyField(page)).toHaveValue('2');
    await expect(unitBox(page, 'Weeks')).toBeVisible();
    await expect(dialog.getByRole('checkbox', { name: 'Friday' })).toHaveAttribute(
      'aria-checked',
      'true'
    );
  });

  test('sets a repeat by completion date and by specific dates, keeps nothing after the X, and removes the repeat with the due date', async ({
    page,
  }) => {
    const dialog = dueDateDialog(page);

    await openDateDialogOnNewTask(page, 'custom-repeat-types@example.com', '2027-01-14');
    await chooseCustom(page, 'Does not repeat');
    await everyField(page).fill('2');
    await chooseInField(page, dialog.getByRole('button', { name: 'Unit, Days' }), 'Years');
    await chooseInField(page, repeatByBox(page, 'By due dates'), 'By completion date');
    await expect(everyField(page)).toHaveValue('2');
    await expect(dialog.getByRole('button', { name: 'Unit, Years' })).toBeVisible();
    await chooseInField(page, dialog.getByRole('button', { name: 'Unit, Years' }), 'Days');
    await expect(dialog.getByRole('checkbox', { name: 'Skip weekends' })).toHaveCount(0);
    await expect(dialog.getByText('after completion', { exact: true })).toBeVisible();
    await expect(dialog.getByText('Every', { exact: true })).toHaveCount(0);
    await backToDateDialog(page).click();
    await expect(
      dialog.getByRole('button', { name: 'Repeat, 2 days after completion' })
    ).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Repeat ends, Never' })).toBeVisible();

    await chooseCustom(page, '2 days after completion');
    await chooseInField(page, repeatByBox(page, 'By completion date'), 'By specific dates');
    await expect(dialog.getByText('Press each date the task is due on.')).toBeVisible();
    await expect(dialog.getByRole('button', { name: /^January 14, 2027/ })).toBeDisabled();
    await expect(dialog.getByRole('button', { name: /^January 13, 2027/ })).toBeDisabled();
    await backToDateDialog(page).click();
    await expect(dialog.getByText('Choose at least one date.')).toBeVisible();
    await dialog.getByRole('button', { name: /^January 20, 2027/ }).click();
    await dialog.getByRole('button', { name: /^January 28, 2027/ }).click();
    await dialog.getByRole('button', { name: /^January 20, 2027/ }).click();
    await dialog.getByRole('button', { name: 'Show the next month' }).click();
    await dialog.getByRole('button', { name: /^February 3, 2027/ }).click();
    await backToDateDialog(page).click();
    await expect(dialog.getByRole('button', { name: 'Repeat, On 2 specific dates' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: /^Repeat ends, / })).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(page.getByRole('img', { name: 'Repeats on 2 specific dates' })).toBeVisible();

    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await chooseCustom(page, 'On 2 specific dates');
    await chooseInField(page, repeatByBox(page, 'By specific dates'), 'By due dates');
    await backToDateDialog(page).click();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('img', { name: 'Repeats on 2 specific dates' })).toBeVisible();

    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await dialog.getByLabel('Date', { exact: true }).fill('');
    await chooseCustom(page, 'On 2 specific dates');
    await backToDateDialog(page).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.reload();

    await expect(page.getByLabel('Due', { exact: true })).toHaveValue('');
    await expect(page.getByRole('img', { name: /^Repeats / })).toHaveCount(0);
  });
});
