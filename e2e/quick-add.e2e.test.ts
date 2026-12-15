import { fillNewAccount } from './_fixtures/account';
import { dayFromToday, toIsoDate, toShortWeekdayName } from './_fixtures/dates';
import { dueDateDialog } from './_fixtures/due';
import { chooseQuickAddDate, quickAddForm, readQuickAddLayout } from './_fixtures/quick-add';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 390, height: 844 } });

const laidOut = {
  isFormOnScreen: true,
  arePartsInsideForm: true,
  arePartsApart: true,
  isCloseInTitleRow: true,
  areChipsInOneRow: true,
  isTitleAboveChips: true,
  isEachChipOnOneLine: true,
  isDateTextWhole: true,
  isPageInsideScreenWidth: true,
};

test.describe('Quick add', () => {
  test('adds tasks with a status and a date, keeps the title focused, and opens the editor', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'quick-add@example.com',
      password: 'a-long-test-password',
    };
    const dueDay = dayFromToday(3);
    const form = quickAddForm(page);
    const title = form.getByLabel('Task title');
    const backToTasks = page.getByRole('button', { name: 'Back to tasks' });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(form.getByRole('button', { name: 'Add task' })).toBeDisabled();
    await expect(form.getByRole('button', { name: 'Add with all details' })).toBeDisabled();
    await expect(form.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(form.getByRole('button', { name: 'Date', exact: true })).toBeVisible();

    await title.fill('Confirm catering');
    await expect(form.getByRole('button', { name: 'Add task' })).toBeEnabled();
    await expect(form.getByRole('button', { name: 'Add with all details' })).toBeEnabled();

    await form.getByRole('button', { name: 'Status, Ready' }).click();
    await page.getByRole('menuitem', { name: 'Backlog' }).click();
    await expect(form.getByRole('button', { name: 'Status, Backlog' })).toBeVisible();

    await chooseQuickAddDate(form, page, toIsoDate(dueDay));
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    const dueText = `${toShortWeekdayName(dueDay)} 12:00`;
    await expect(form.getByRole('button', { name: `Date, ${dueText}` })).toBeVisible();

    await form.getByRole('button', { name: 'Add task' }).click();
    const row = page.getByRole('link', { name: 'Confirm catering', exact: true });
    await expect(row).toBeVisible();
    await expect(row.getByText(dueText)).toBeVisible();
    await expect(title).toHaveValue('');
    await expect(form.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(form.getByRole('button', { name: 'Date', exact: true })).toBeVisible();
    await expect(title).toBeFocused();

    await page.keyboard.type('Water the plants');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('link', { name: 'Water the plants', exact: true })).toBeVisible();
    await expect(title).toHaveValue('');
    await expect(title).toBeFocused();

    await row.click();
    await expect(page.getByRole('button', { name: 'Status, Backlog' })).toBeVisible();
    await expect(page.getByLabel('Due', { exact: true })).toHaveValue(`${toIsoDate(dueDay)} 12:00`);
    await backToTasks.click();

    await title.fill('Call the dentist');
    await form.getByRole('button', { name: 'Add with all details' }).click();
    const editor = page.getByRole('form', { name: 'Edit task' });
    await expect(editor.getByLabel('Title')).toHaveValue('Call the dentist');
    await expect(editor.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await backToTasks.click();

    await title.fill('Pay rent');
    await form.getByRole('button', { name: 'Status, Ready' }).click();
    await page.getByRole('menuitem', { name: 'Started' }).click();
    await form.getByRole('button', { name: 'Clear' }).click();
    await expect(title).toHaveValue('');
    await expect(form.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Pay rent', exact: true })).toHaveCount(0);

    await page.getByRole('button', { name: 'Quick capture a task' }).click();
    const capture = page.getByRole('dialog', { name: 'Capture a task' });
    await expect(capture.getByRole('button', { name: 'Status, Inbox' })).toBeVisible();
    await capture.getByLabel('Task title').fill('Book car service');
    await capture.getByRole('button', { name: 'Add with all details' }).click();
    await expect(capture).toHaveCount(0);
    await expect(editor.getByLabel('Title')).toHaveValue('Book car service');
    await expect(editor.getByRole('button', { name: 'Status, Inbox' })).toBeVisible();
  });

  test('fits the quick add box on desktop and phone screens', async ({ page }) => {
    const account = {
      name: 'Ada',
      email: 'quick-fit@example.com',
      password: 'a-long-test-password',
    };
    const form = quickAddForm(page);
    const longTitle = 'Confirm the catering order and the seating plan for the team offsite';

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(form.getByLabel('Task title')).toBeVisible();
    await expect.poll(() => readQuickAddLayout(page, form)).toEqual(laidOut);

    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => readQuickAddLayout(page, form)).toEqual(laidOut);

    await form.getByLabel('Task title').fill(longTitle);
    await form.getByRole('button', { name: 'Status, Ready' }).click();
    await page.getByRole('menuitem', { name: 'Backlog' }).click();
    await chooseQuickAddDate(form, page, toIsoDate(dayFromToday(10)));
    await dueDateDialog(page).getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await form.getByLabel('Task title').fill(' ');
    await form.getByLabel('Task title').press('Enter');
    await expect(form.getByText('Enter a title.')).toBeVisible();

    for (const viewport of [
      { width: 360, height: 680 },
      { width: 375, height: 660 },
    ]) {
      await page.setViewportSize(viewport);
      await expect.poll(() => readQuickAddLayout(page, form)).toEqual(laidOut);
    }

    await page.getByRole('button', { name: 'Quick capture a task' }).click();
    const capture = page.getByRole('dialog', { name: 'Capture a task' });
    const captureForm = quickAddForm(capture);
    await captureForm.getByLabel('Task title').fill(longTitle);
    await captureForm.getByRole('button', { name: 'Status, Inbox' }).click();
    await page.getByRole('menuitem', { name: 'Backlog' }).click();
    await chooseQuickAddDate(captureForm, page, `${new Date().getFullYear() + 1}-12-18`);
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await expect.poll(() => readQuickAddLayout(page, captureForm)).toEqual(laidOut);
    await page.setViewportSize({ width: 360, height: 680 });
    await expect.poll(() => readQuickAddLayout(page, captureForm)).toEqual(laidOut);
  });
});
