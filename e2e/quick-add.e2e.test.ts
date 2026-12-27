import { createAccount } from './_fixtures/account';
import { dayFromToday, toIsoDate, toShortWeekdayName } from './_fixtures/dates';
import { dueDateDialog } from './_fixtures/due';
import { chooseQuickAddDate, quickAddForm, readQuickAddLayout } from './_fixtures/quick-add';
import { waitForSettledScreen } from './_fixtures/screenshots';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow, toDueRowName } from './_fixtures/detail-rows';
import { openAddWindow } from './_fixtures/tasks';

const laidOut = {
  isFormOnScreen: true,
  arePartsInsideForm: true,
  arePartsApart: true,
  isCloseInTitleRow: true,
  isSendAtEnd: true,
  isTitleAboveChips: true,
  isEachChipOnOneLine: true,
  isDateTextWhole: true,
  isPageInsideScreenWidth: true,
};

test.use({ timezoneId: 'America/New_York' });

test.describe('the add window', () => {
  test('adds a task with a status, a priority, a date, and a repeat, then starts empty for the next task', async ({
    page,
  }) => {
    const dueDay = dayFromToday(3);
    const form = quickAddForm(page);
    const title = form.getByLabel('Task title');
    const add = form.getByRole('button', { name: 'Add task' });
    const addAndOpen = form.getByRole('button', { name: 'Add and open the editor' });

    await createAccount(page, 'quick-add@example.com');
    await openAddWindow(page);

    await expect(title).toHaveAttribute('placeholder', 'Name a task');
    await expect(add).toBeDisabled();
    await expect(addAndOpen).toBeDisabled();
    await expect(form.getByRole('button', { name: 'Status, Inbox' })).toBeVisible();
    await expect(form.getByRole('button', { name: 'Date', exact: true })).toBeVisible();
    await expect(form.getByRole('button', { name: 'Repeat', exact: true })).toBeVisible();
    await expect(form.getByRole('button', { name: 'Priority', exact: true })).toBeVisible();

    await title.fill('Confirm catering');
    await expect(add).toBeEnabled();
    await expect(addAndOpen).toBeEnabled();

    await form.getByRole('button', { name: 'Status, Inbox' }).click();
    await page.getByRole('menuitem', { name: 'Started' }).click();
    await expect(form.getByRole('button', { name: 'Status, Started' })).toBeVisible();

    await chooseQuickAddDate(form, page, toIsoDate(dueDay));
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    const dueText = `${toShortWeekdayName(dueDay)} 12:00`;
    await expect(form.getByRole('button', { name: `Date, ${dueText}` })).toBeVisible();

    await form.getByRole('button', { name: 'Repeat', exact: true }).click();
    const repeatField = dueDateDialog(page).getByRole('button', {
      name: "Repeat, Doesn't repeat",
    });
    await waitForSettledScreen(page);
    await expect(repeatField).toBeFocused();
    await repeatField.click();
    await page.getByRole('menuitem', { name: 'Daily' }).click();
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await expect(form.getByRole('button', { name: 'Repeat, Daily' })).toBeVisible();

    await form.getByRole('button', { name: 'Priority', exact: true }).click();
    await page.getByRole('menuitem', { name: 'P2 - High' }).click();
    await expect(form.getByRole('button', { name: 'Priority, P2 - High' })).toBeVisible();

    await add.click();
    await expect(form).toBeHidden();
    const row = page.getByRole('link', { name: `Confirm catering, ${dueText}`, exact: true });
    await expect(row.getByText(dueText)).toBeVisible();

    await openAddWindow(page);
    await expect(title).toHaveValue('');
    await expect(form.getByRole('button', { name: 'Status, Inbox' })).toBeVisible();
    await expect(form.getByRole('button', { name: 'Date', exact: true })).toBeVisible();
    await expect(form.getByRole('button', { name: 'Repeat', exact: true })).toBeVisible();
    await expect(form.getByRole('button', { name: 'Priority', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');

    await row.click();
    await expect(page.getByRole('button', { name: 'Status, Started' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Priority, P2 - High' })).toBeVisible();
    await expect(dueRow(page)).toHaveAccessibleName(toDueRowName(dueDay, '12:00'));
    await expect(page.getByRole('button', { name: 'Repeat, Daily', exact: true })).toBeVisible();
  });

  test('keeps the typed title after a press outside, and drops it with the X in the title field', async ({
    page,
  }) => {
    const form = quickAddForm(page);
    const title = form.getByLabel('Task title');

    await createAccount(page, 'quick-add-kept@example.com');
    await openAddWindow(page);
    await title.fill('Pay rent');
    await form.getByRole('button', { name: 'Status, Inbox' }).click();
    await page.getByRole('menuitem', { name: 'Started' }).click();
    await page.mouse.click(200, 600);
    await expect(form).toBeHidden();

    await openAddWindow(page);
    await expect(title).toHaveValue('Pay rent');
    await expect(form.getByRole('button', { name: 'Status, Started' })).toBeVisible();

    await form.getByRole('button', { name: 'Clear' }).click();
    await expect(title).toHaveValue('');
    await expect(title).toBeFocused();
    await expect(form.getByRole('button', { name: 'Status, Inbox' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByText('No tasks yet.')).toBeVisible();
  });

  test('adds a task with the pencil and opens it in the editor', async ({ page }) => {
    const dialog = page.getByRole('dialog', { name: 'Add a task' });

    await createAccount(page, 'quick-add-pencil@example.com');
    await openAddWindow(page);
    await dialog.getByLabel('Task title').fill('Plan the trip');
    await dialog.getByRole('button', { name: 'Add and open the editor' }).click();

    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole('form', { name: 'Edit task' }).getByLabel('Title', { exact: true })
    ).toHaveValue('Plan the trip');

    await page.getByRole('button', { name: 'Back to tasks', exact: true }).click();
    await expect(page.getByRole('link', { name: 'Plan the trip', exact: true })).toBeVisible();
  });

  test('fits the add window when it is empty, and with every choice at its longest and an error', async ({
    page,
  }) => {
    const form = quickAddForm(page);

    await page.clock.setFixedTime(new Date('2026-12-29T17:00:00.000Z'));
    await createAccount(page, 'quick-fit@example.com');
    await openAddWindow(page);
    await expect.poll(() => readQuickAddLayout(page, form)).toEqual(laidOut);

    await form.getByRole('button', { name: 'Status, Inbox' }).click();
    await page.getByRole('menuitem', { name: 'Started' }).click();
    await chooseQuickAddDate(form, page, '2026-12-30');
    await dueDateDialog(page).getByLabel('Time', { exact: true }).fill('23:59');
    await dueDateDialog(page).getByRole('button', { name: "Repeat, Doesn't repeat" }).click();
    await page.getByRole('menuitem', { name: 'Every weekday' }).click();
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await form.getByRole('button', { name: 'Priority', exact: true }).click();
    await page.getByRole('menuitem', { name: 'P3 - Medium' }).click();
    await expect(page.getByRole('menu')).toHaveCount(0);
    await form.getByLabel('Task title').fill(' ');
    await form.getByLabel('Task title').press('Enter');
    await expect(form.getByText('Enter a title.')).toBeVisible();
    await expect(
      form.getByRole('button', { name: 'Date, Tomorrow (Wed 30th) 23:59' })
    ).toBeVisible();

    await expect.poll(() => readQuickAddLayout(page, form)).toEqual(laidOut);
  });
});
