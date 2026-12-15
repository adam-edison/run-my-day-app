import { fillNewAccount, fillSignIn } from './_fixtures/account';
import { dayFromToday, toIsoDate, toShortWeekdayName } from './_fixtures/dates';
import { dueDateDialog } from './_fixtures/due';
import { chooseQuickAddDate, quickAddForm, readQuickAddLayout } from './_fixtures/quick-add';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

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
  test('adds tasks with a status, a priority, a date, and a repeat, and keeps the title focused', async ({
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

    await expect(title).toHaveAttribute('placeholder', 'Type here to create a task');
    await expect(form.getByRole('button', { name: 'Add task' })).toBeDisabled();
    await expect(form.getByRole('button', { name: 'Status, Inbox' })).toBeVisible();
    await expect(form.getByRole('button', { name: 'Date', exact: true })).toBeVisible();
    await expect(form.getByRole('button', { name: 'Repeat', exact: true })).toBeVisible();
    await expect(form.getByRole('button', { name: 'Priority', exact: true })).toHaveCount(0);

    await title.fill('Confirm catering');
    await expect(form.getByRole('button', { name: 'Add task' })).toBeEnabled();

    await form.getByRole('button', { name: 'Status, Inbox' }).click();
    await page.getByRole('menuitem', { name: 'Backlog' }).click();
    await expect(form.getByRole('button', { name: 'Status, Backlog' })).toBeVisible();

    await chooseQuickAddDate(form, page, toIsoDate(dueDay));
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    const dueText = `${toShortWeekdayName(dueDay)} 12:00`;
    await expect(form.getByRole('button', { name: `Date, ${dueText}` })).toBeVisible();

    await form.getByRole('button', { name: 'Repeat', exact: true }).click();
    const repeatField = dueDateDialog(page).getByRole('button', {
      name: 'Repeat, Does not repeat',
    });
    await expect(repeatField).toBeFocused();
    await repeatField.click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await expect(form.getByRole('button', { name: 'Repeat, Daily' })).toBeVisible();

    await form.getByRole('button', { name: 'More properties' }).click();
    await expect(form.getByRole('button', { name: 'More properties' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    await form.getByRole('button', { name: 'Priority', exact: true }).click();
    await page.getByRole('menuitem', { name: 'P2 - High' }).click();
    await expect(form.getByRole('button', { name: 'Priority, P2 - High' })).toBeVisible();

    await form.getByRole('button', { name: 'Add task' }).click();
    const row = page.getByRole('link', {
      name: 'Confirm catering, Priority 2, High',
      exact: true,
    });
    await expect(row).toBeVisible();
    await expect(row.getByText(dueText)).toBeVisible();
    await expect(row.getByRole('img', { name: 'Repeats daily' })).toBeVisible();
    await expect(title).toHaveValue('');
    await expect(form.getByRole('button', { name: 'Status, Inbox' })).toBeVisible();
    await expect(form.getByRole('button', { name: 'Date', exact: true })).toBeVisible();
    await expect(form.getByRole('button', { name: 'Repeat', exact: true })).toBeVisible();
    await expect(form.getByRole('button', { name: 'Priority', exact: true })).toBeVisible();
    await expect(title).toBeFocused();

    await page.keyboard.type('Water the plants');
    await page.keyboard.press('Enter');
    const plants = page.getByRole('link', { name: 'Water the plants', exact: true });
    await expect(plants).toBeVisible();
    await expect(title).toHaveValue('');
    await expect(title).toBeFocused();

    await row.click();
    await expect(page.getByRole('button', { name: 'Status, Backlog' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Priority, P2 - High' })).toBeVisible();
    await expect(page.getByLabel('Due', { exact: true })).toHaveValue(`${toIsoDate(dueDay)} 12:00`);
    await backToTasks.click();

    await plants.click();
    await expect(page.getByRole('button', { name: 'Status, Inbox' })).toBeVisible();
    await backToTasks.click();

    await title.fill('Pay rent');
    await form.getByRole('button', { name: 'Status, Inbox' }).click();
    await page.getByRole('menuitem', { name: 'Started' }).click();
    await form.getByRole('button', { name: 'Clear' }).click();
    await expect(title).toHaveValue('');
    await expect(form.getByRole('button', { name: 'Status, Inbox' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Pay rent', exact: true })).toHaveCount(0);

    await page.getByRole('button', { name: 'Quick capture a task' }).click();
    const capture = page.getByRole('dialog', { name: 'Capture a task' });
    await expect(capture.getByRole('button', { name: 'Status, Inbox' })).toBeVisible();
    await expect(capture.getByRole('button', { name: 'Repeat', exact: true })).toBeVisible();
    await capture.getByLabel('Task title').fill('Book car service');
    await capture.getByRole('button', { name: 'Add task' }).click();
    await expect(capture).toHaveCount(0);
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

    await page.setViewportSize({ width: 393, height: 659 });
    await expect.poll(() => readQuickAddLayout(page, form)).toEqual(laidOut);

    await form.getByLabel('Task title').fill(longTitle);
    await form.getByRole('button', { name: 'More properties' }).click();
    await form.getByRole('button', { name: 'Status, Inbox' }).click();
    await page.getByRole('menuitem', { name: 'Backlog' }).click();
    await chooseQuickAddDate(form, page, toIsoDate(dayFromToday(10)));
    await dueDateDialog(page).getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await form.getByLabel('Task title').fill(' ');
    await form.getByLabel('Task title').press('Enter');
    await expect(form.getByText('Enter a title.')).toBeVisible();

    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 393, height: 659 },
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
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(() => readQuickAddLayout(page, captureForm)).toEqual(laidOut);
  });

  test('keeps the chosen status and priority through an expired session, and adds two tasks with the same title', async ({
    page,
    context,
  }) => {
    const account = {
      name: 'Ada',
      email: 'quick-expiry@example.com',
      password: 'a-long-test-password',
    };
    const form = quickAddForm(page);
    const title = form.getByLabel('Task title');

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await title.fill('Call the bank');
    await form.getByRole('button', { name: 'More properties' }).click();
    await form.getByRole('button', { name: 'Status, Inbox' }).click();
    await page.getByRole('menuitem', { name: 'Backlog' }).click();
    await expect(page.getByRole('menu')).toHaveCount(0);
    await form.getByRole('button', { name: 'Priority', exact: true }).click();
    await page.getByRole('menuitem', { name: 'P1 - Urgent' }).click();
    await expect(page.getByRole('menu')).toHaveCount(0);

    await context.clearCookies();
    await title.press('Enter');
    await expect(page).toHaveURL('/sign-in');
    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(page).toHaveURL('/tasks');
    await expect(title).toHaveValue('Call the bank');
    await expect(form.getByRole('button', { name: 'Status, Backlog' })).toBeVisible();
    await expect(form.getByRole('button', { name: 'Priority, P1 - Urgent' })).toBeVisible();
    await title.press('Enter');
    const bank = page.getByRole('link', { name: 'Call the bank, Priority 1, Urgent', exact: true });
    await expect(bank).toBeVisible();
    await expect(bank.getByRole('img', { name: 'Backlog' })).toBeVisible();

    await title.fill('Pay rent');
    await title.press('Enter');
    await expect(title).toHaveValue('');
    await title.fill('Pay rent');
    await title.press('Enter');
    await expect(page.getByRole('link', { name: 'Pay rent', exact: true })).toHaveCount(2);
  });
});
