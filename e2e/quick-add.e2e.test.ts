import { fillNewAccount } from './_fixtures/account';
import { dayFromToday, toIsoDate, toShortWeekdayName } from './_fixtures/dates';
import { dueDateDialog } from './_fixtures/due';
import { openAllTasks, openInbox } from './_fixtures/inbox-tasks';
import { chooseQuickAddDate, quickAddForm, readQuickAddLayout } from './_fixtures/quick-add';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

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
    const back = page.getByRole('button', { name: 'Back', exact: true });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(title).toHaveAttribute('placeholder', 'Type here to create a task');
    await expect(form.getByRole('button', { name: 'Add task' })).toBeDisabled();
    await expect(form.getByRole('button', { name: 'Status, Inbox' })).toBeVisible();
    await expect(form.getByRole('button', { name: 'Date', exact: true })).toBeVisible();
    await expect(form.getByRole('button', { name: 'Repeat, choose a date first' })).toBeDisabled();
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

    await expect(form.getByRole('button', { name: 'Repeat', exact: true })).toBeEnabled();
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
    await expect(form.getByRole('button', { name: 'Repeat, choose a date first' })).toBeDisabled();
    await expect(form.getByRole('button', { name: 'Priority', exact: true })).toBeVisible();
    await expect(title).toBeFocused();

    await page.keyboard.type('Water the plants');
    await page.keyboard.press('Enter');
    const plants = page.getByRole('link', { name: 'Water the plants', exact: true });
    await expect(title).toHaveValue('');
    await expect(title).toBeFocused();
    await expect(plants).toHaveCount(0);

    await row.click();
    await expect(page.getByRole('button', { name: 'Status, Backlog' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Priority, P2 - High' })).toBeVisible();
    await expect(page.getByLabel('Due', { exact: true })).toHaveValue(`${toIsoDate(dueDay)} 12:00`);
    await back.click();

    await openInbox(page);
    await plants.click();
    await expect(page.getByRole('button', { name: 'Status, Inbox' })).toBeVisible();
    await back.click();
    await openAllTasks(page);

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
    await expect(
      capture.getByRole('button', { name: 'Repeat, choose a date first' })
    ).toBeDisabled();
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
    await page.getByRole('radio', { name: 'Every weekday' }).click();
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await form.getByRole('button', { name: 'Priority', exact: true }).click();
    await page.getByRole('menuitem', { name: 'P3 - Medium' }).click();
    await expect(page.getByRole('menu')).toHaveCount(0);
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
    await dueDateDialog(page).getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Every weekday' }).click();
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await captureForm.getByRole('button', { name: 'More properties' }).click();
    await captureForm.getByRole('button', { name: 'Priority', exact: true }).click();
    await page.getByRole('menuitem', { name: 'P3 - Medium' }).click();
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect.poll(() => readQuickAddLayout(page, captureForm)).toEqual(laidOut);
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(() => readQuickAddLayout(page, captureForm)).toEqual(laidOut);
  });
});
