import { fillNewAccount } from './_fixtures/account';
import { dayFromToday, toIsoDate, toShortWeekdayName, toWeekdayName } from './_fixtures/dates';
import { dueDateDialog } from './_fixtures/due';
import { readDueDialogFrame } from './_fixtures/due-layout';
import { quickAddForm, readQuickAddLayout } from './_fixtures/quick-add';
import { addAndOpenTask, openAddWindow, openPlan } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow, toDueRowName } from './_fixtures/detail-rows';

const frame = {
  isTitleOnScreen: true,
  isCloseOnScreen: true,
  isSetDateOnScreen: true,
  isFillingScreen: true,
  areRowGapsClosed: true,
};

test.describe('choosing a repeat before a date', () => {
  test('makes a new task due today from the Repeat chip, removes the repeat when the date is cleared, and adds a daily task due today', async ({
    page,
  }) => {
    const today = dayFromToday(0);
    const form = quickAddForm(page);
    const dialog = dueDateDialog(page);
    const dateField = dialog.getByLabel('Date', { exact: true });
    const repeatChip = form.getByRole('button', { name: 'Repeat', exact: true });

    await page.goto('/create-account');
    await fillNewAccount(page, {
      name: 'Ada',
      email: 'repeat-before-date@example.com',
      password: 'a-long-test-password',
    });
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await openAddWindow(page);
    await form.getByLabel('Task title').fill('Call the plumber');

    await expect(repeatChip).toBeEnabled();
    await repeatChip.click();
    await expect(dateField).toHaveValue('');
    const repeatField = dialog.getByRole('button', { name: "Repeat, Doesn't repeat" });
    await expect(repeatField).toBeFocused();
    expect(await readDueDialogFrame(page)).toEqual(frame);

    await repeatField.click();
    await page.getByRole('menuitem', { name: 'Weekly' }).click();
    await expect(dateField).toHaveValue(toIsoDate(today));
    await expect(
      dialog.getByRole('button', { name: `Repeat, Weekly on ${toWeekdayName(today)}` })
    ).toBeVisible();
    expect(await readDueDialogFrame(page)).toEqual(frame);

    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(form.getByRole('button', { name: 'Date, Today' })).toBeVisible();
    await expect(
      form.getByRole('button', { name: `Repeat, ${toShortWeekdayName(today)}` })
    ).toBeVisible();
    expect(await readQuickAddLayout(page, form)).toMatchObject({
      isFormOnScreen: true,
      arePartsInsideForm: true,
      arePartsApart: true,
      isEachChipOnOneLine: true,
    });

    await form.getByRole('button', { name: 'Date, Today' }).click();
    await expect(dateField).toHaveValue(toIsoDate(today));
    await expect(
      dialog.getByRole('button', { name: `Repeat, Weekly on ${toWeekdayName(today)}` })
    ).toBeVisible();

    await dialog.getByRole('button', { name: 'Clear the date' }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(form.getByRole('button', { name: 'Date', exact: true })).toBeVisible();
    await expect(repeatChip).toBeEnabled();

    await repeatChip.click();
    await dialog.getByRole('button', { name: "Repeat, Doesn't repeat" }).click();
    await page.getByRole('menuitem', { name: 'Daily' }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await form.getByRole('button', { name: 'Add task' }).click();

    const row = page.getByRole('link', { name: 'Call the plumber, Today', exact: true });
    await expect(row.getByText('Today')).toBeVisible();
    await row.click();
    await expect(page.getByRole('button', { name: 'Repeat, Daily', exact: true })).toBeVisible();
  });

  test('makes a new task due today from a custom repeat chosen with no date', async ({ page }) => {
    const today = dayFromToday(0);
    const form = quickAddForm(page);
    const dialog = dueDateDialog(page);

    await page.goto('/create-account');
    await fillNewAccount(page, {
      name: 'Ada',
      email: 'custom-before-date@example.com',
      password: 'a-long-test-password',
    });
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await openAddWindow(page);
    await form.getByLabel('Task title').fill('Water the plants');

    await form.getByRole('button', { name: 'Repeat', exact: true }).click();
    await dialog.getByRole('button', { name: "Repeat, Doesn't repeat" }).click();
    await page.getByRole('menuitem', { name: 'Custom' }).click();
    await dialog.getByRole('button', { name: 'Set repeat' }).click();

    await expect(dialog.getByLabel('Date', { exact: true })).toHaveValue(toIsoDate(today));
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(form.getByRole('button', { name: 'Date, Today' })).toBeVisible();
    await expect(form.getByRole('button', { name: /^Repeat, / })).toBeVisible();
  });

  test('chooses a repeat before a date by keyboard alone', async ({ page }) => {
    const today = dayFromToday(0);
    const form = quickAddForm(page);
    const dialog = dueDateDialog(page);

    await page.goto('/create-account');
    await fillNewAccount(page, {
      name: 'Ada',
      email: 'repeat-keyboard@example.com',
      password: 'a-long-test-password',
    });
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await openAddWindow(page);
    await form.getByLabel('Task title').fill('Stretch');

    await form.getByRole('button', { name: 'Repeat', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(dialog.getByRole('button', { name: "Repeat, Doesn't repeat" })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: "Doesn't repeat" })).toBeFocused();
    await page.getByRole('menuitem', { name: 'Daily' }).focus();
    await page.keyboard.press('Enter');
    await expect(dialog.getByLabel('Date', { exact: true })).toHaveValue(toIsoDate(today));
    await expect(dialog.getByRole('button', { name: 'Repeat, Daily' })).toBeFocused();
    await dialog.getByRole('button', { name: 'Set date' }).focus();
    await page.keyboard.press('Enter');

    await expect(form.getByRole('button', { name: 'Date, Today' })).toBeVisible();
    await expect(form.getByRole('button', { name: 'Repeat, Daily' })).toBeVisible();
  });

  test('makes a task due today in the task editor when a repeat is chosen with no due date, and one Undo takes both back', async ({
    page,
  }) => {
    const today = dayFromToday(0);
    const dialog = dueDateDialog(page);

    await page.goto('/create-account');
    await fillNewAccount(page, {
      name: 'Ada',
      email: 'editor-repeat-before-date@example.com',
      password: 'a-long-test-password',
    });
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addAndOpenTask(page, 'Pay rent');

    await dueRow(page).click();
    await dialog.getByRole('button', { name: "Repeat, Doesn't repeat" }).click();
    await page.getByRole('menuitem', { name: 'Monthly' }).click();
    await expect(dialog.getByLabel('Date', { exact: true })).toHaveValue(toIsoDate(today));
    await dialog.getByRole('button', { name: 'Set date' }).click();

    await expect(dueRow(page)).toHaveAccessibleName(toDueRowName(today));
    await expect(page.getByRole('button', { name: /^Repeat, Monthly on the / })).toBeVisible();

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(dueRow(page)).toHaveAccessibleName('Due, No due date');
    await expect(page.getByRole('button', { name: /^Repeat, Monthly on the / })).toHaveCount(0);
  });
});
