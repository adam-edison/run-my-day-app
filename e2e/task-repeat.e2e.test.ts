import { fillNewAccount } from './_fixtures/account';
import { dueDateDialog, dueTimeDialog, typeDueDate } from './_fixtures/due';
import { expect, test } from './_fixtures/test-with-server';

test.use({ timezoneId: 'America/New_York' });

test.describe('task repeats', () => {
  test('creates a weekly task, completes it, and finds its next due date a week later', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'weekly@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Take out recycling');

    await page.getByLabel('Task title').press('Enter');

    await page.getByRole('link', { name: 'Take out recycling', exact: true }).click();

    await typeDueDate(page, '2099-01-15');
    await page.getByRole('button', { name: 'Open the date picker' }).click();
    await page.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Weekly on Thursday' }).click();
    await page.getByRole('button', { name: 'Close the date picker' }).click();

    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.getByRole('button', { name: 'Back to tasks' }).click();

    const task = page.getByRole('listitem').filter({ hasText: 'Take out recycling' });

    await expect(task).toContainText('due 15 Jan 2099');
    await expect(task.getByLabel('Repeats weekly on Thursday')).toBeVisible();

    await task.getByRole('link', { name: 'Take out recycling', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Mark Take out recycling done' }).click();
    await page.getByRole('button', { name: 'Mark done' }).click();

    await expect(page.getByRole('textbox', { name: 'Due date' })).toHaveValue('2099-01-22');
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(
      page.getByRole('checkbox', { name: 'Mark Take out recycling done' })
    ).not.toBeChecked();

    await page.getByRole('button', { name: 'Back to tasks' }).click();

    await expect(task).toContainText('due 22 Jan 2099');

    await page.reload();

    await expect(task).toContainText('due 22 Jan 2099');
    await expect(task.getByRole('img', { name: 'Ready' })).toBeVisible();
  });

  test('sets tomorrow with the date picker, chooses Daily, and finds both after reloading', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'daily@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Stretch');

    await page.getByLabel('Task title').press('Enter');

    await page.getByRole('link', { name: 'Stretch', exact: true }).click();

    await page.getByRole('button', { name: 'Open the date picker' }).click();
    await page.getByRole('button', { name: 'Tomorrow' }).click();
    await page.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await page.getByRole('button', { name: 'Close the date picker' }).click();

    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.getByRole('button', { name: 'Back to tasks' }).click();

    const task = page
      .getByRole('list', { name: 'Tasks' })
      .getByRole('listitem')
      .filter({ hasText: 'Stretch' });

    await expect(task).toContainText('due tomorrow');

    await page.reload();

    await expect(task).toContainText('due tomorrow');
    await expect(task.getByLabel('Repeats daily')).toBeVisible();
    await expect(task).toContainText('daily ·');
  });

  test('opens each picker dialog on focus, moves with Tab, and closes with Escape or a click outside', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'tab@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Water plants');

    await page.getByLabel('Task title').press('Enter');

    await page.getByRole('link', { name: 'Water plants', exact: true }).click();

    await page.getByLabel('Due date', { exact: true }).focus();

    await expect(dueDateDialog(page).getByLabel('Date', { exact: true })).toBeFocused();

    await page.keyboard.press('Escape');

    await expect(dueDateDialog(page)).toBeHidden();
    await expect(page.getByLabel('Due date', { exact: true })).toBeFocused();

    await page.keyboard.press('Tab');

    await expect(dueTimeDialog(page).getByLabel('Time', { exact: true })).toBeFocused();

    await page.mouse.click(5, 5);

    await expect(dueTimeDialog(page)).toBeHidden();
    await expect(dueDateDialog(page)).toBeHidden();
  });

  test('chooses hour 17 on the clock, drags the hand to minute 47, presses Set time, and finds 17:47 after reloading', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'clock@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Call the bank');

    await page.getByLabel('Task title').press('Enter');

    await page.getByRole('link', { name: 'Call the bank', exact: true }).click();

    await typeDueDate(page, '2026-12-21');
    await page.getByRole('button', { name: 'Open the time picker' }).click();
    await dueTimeDialog(page).getByRole('radio', { name: '17', exact: true }).click();

    await expect(dueTimeDialog(page).getByLabel('Time', { exact: true })).toHaveValue('17:00');

    const face = await page.getByRole('radiogroup', { name: 'Minute' }).boundingBox();
    const centerX = (face?.x ?? 0) + (face?.width ?? 0) / 2;
    const centerY = (face?.y ?? 0) + (face?.height ?? 0) / 2;

    await page.mouse.move(centerX - 35, centerY + 20);
    await page.mouse.down();
    await page.mouse.move(centerX - 80, centerY - 17, { steps: 5 });
    await page.mouse.up();

    await expect(dueTimeDialog(page).getByLabel('Time', { exact: true })).toHaveValue('17:47');
    await page.getByRole('button', { name: 'Set time' }).click();

    await expect(dueTimeDialog(page)).toBeHidden();
    await expect(page.getByLabel('Due time', { exact: true })).toHaveValue('17:47');
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.reload();

    await expect(page.getByLabel('Due time', { exact: true })).toHaveValue('17:47');
  });

  test('changes a weekly repeat to Custom, opens the custom repeat page, and keeps Custom', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'custom@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Water plants');

    await page.getByLabel('Task title').press('Enter');

    await page.getByRole('link', { name: 'Water plants', exact: true }).click();

    await typeDueDate(page, '2099-01-15');
    await page.getByRole('button', { name: 'Open the date picker' }).click();
    await page.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Weekly on Thursday' }).click();

    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.getByRole('button', { name: 'Repeat, Weekly on Thursday' }).click();
    await page.getByRole('radio', { name: 'Custom' }).click();

    await expect(dueDateDialog(page).getByText('Custom repeat')).toBeVisible();

    await page.getByRole('button', { name: 'Back to the date picker' }).click();

    await expect(page.getByRole('button', { name: 'Repeat, Custom' })).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Repeat, Custom' })).toBeVisible();
  });

  test('fits the date picker with a daily repeat and an end date inside a 1280 by 600 window', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'fits@example.com', password: 'a-long-test-password' };

    await page.setViewportSize({ width: 1280, height: 600 });
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByLabel('Task title').fill('Stretch');
    await page.getByLabel('Task title').press('Enter');
    await page.getByRole('link', { name: 'Stretch', exact: true }).click();

    await typeDueDate(page, '2099-01-15');
    await page.getByRole('button', { name: 'Open the date picker' }).click();
    await page.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await page.getByRole('button', { name: 'Repeat ends, Endless' }).click();
    await page.getByRole('radio', { name: 'End by a date' }).click();

    await expect(page.getByRole('textbox', { name: 'End date' })).toBeVisible();

    const box = await dueDateDialog(page).boundingBox();

    expect(box?.y).toBeGreaterThanOrEqual(0);
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(600);
  });

  test('chooses January 31, 2099 on the end date calendar and finds it after reloading', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'end-date@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByLabel('Task title').fill('Stretch');
    await page.getByLabel('Task title').press('Enter');
    await page.getByRole('link', { name: 'Stretch', exact: true }).click();

    await typeDueDate(page, '2099-01-15');
    await page.getByRole('button', { name: 'Open the date picker' }).click();
    await page.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Weekly on Thursday' }).click();
    await page.getByRole('button', { name: 'Repeat ends, Endless' }).click();
    await page.getByRole('radio', { name: 'End by a date' }).click();
    await page.getByRole('textbox', { name: 'End date' }).fill('2099-01-20');
    await page.getByRole('button', { name: 'Open the end date picker' }).click();
    await page
      .getByRole('group', { name: 'End date calendar' })
      .getByRole('button', { name: 'January 31, 2099' })
      .click();

    await expect(page.getByRole('textbox', { name: 'End date' })).toHaveValue('2099-01-31');
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.reload();
    await page.getByRole('button', { name: 'Open the date picker' }).click();

    await expect(page.getByRole('textbox', { name: 'End date' })).toHaveValue('2099-01-31');
    await expect(page.getByRole('button', { name: 'Repeat, Weekly on Thursday' })).toBeVisible();
  });
});
