import { fillNewAccount } from './_fixtures/account';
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

    await page.getByLabel('Due date').fill('2099-01-15');
    await page.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Weekly on Thursday' }).click();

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

  test('opens each picker sheet on focus, moves with Tab, and closes with Escape or a click outside', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'tab@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Water plants');

    await page.getByLabel('Task title').press('Enter');

    await page.getByRole('link', { name: 'Water plants', exact: true }).click();

    await page.getByLabel('Due date').focus();

    await expect(page.getByRole('group', { name: 'Date' })).toBeVisible();
    await expect(page.getByRole('toolbar', { name: 'Task actions' })).toBeHidden();

    await page.getByLabel('Due date').press('Tab');

    await expect(page.getByLabel('Due time')).toBeFocused();
    await expect(page.getByRole('group', { name: 'Time' })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Date' })).toBeHidden();

    await page.keyboard.press('Escape');

    await expect(page.getByRole('group', { name: 'Time' })).toBeHidden();
    await expect(page.getByRole('toolbar', { name: 'Task actions' })).toBeVisible();

    await page.getByLabel('Due date').focus();
    await page
      .getByRole('group', { name: 'Date' })
      .getByRole('button', { name: 'Tomorrow' })
      .click();

    await expect(page.getByRole('group', { name: 'Date' })).toBeVisible();

    await page.getByRole('textbox', { name: 'Title' }).click();

    await expect(page.getByRole('group', { name: 'Date' })).toBeHidden();
    await expect(page.getByRole('toolbar', { name: 'Task actions' })).toBeVisible();
  });

  test('chooses hour 17 on the clock, drags the hand to minute 47, and finds 17:47 after reloading', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'clock@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Call the bank');

    await page.getByLabel('Task title').press('Enter');

    await page.getByRole('link', { name: 'Call the bank', exact: true }).click();

    await page.getByLabel('Due date').fill('2026-12-21');
    await page.getByLabel('Due time').focus();
    await page.getByRole('radio', { name: '17', exact: true }).click();

    await expect(page.getByLabel('Due time')).toHaveValue('17:00');

    const face = await page.getByRole('radiogroup', { name: 'Minute' }).boundingBox();
    const centerX = (face?.x ?? 0) + (face?.width ?? 0) / 2;
    const centerY = (face?.y ?? 0) + (face?.height ?? 0) / 2;

    await page.mouse.move(centerX - 35, centerY + 20);
    await page.mouse.down();
    await page.mouse.move(centerX - 80, centerY - 17, { steps: 5 });
    await page.mouse.up();

    await expect(page.getByLabel('Due time')).toHaveValue('17:47');
    await expect(page.getByRole('group', { name: 'Time' })).toBeHidden();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.reload();

    await expect(page.getByLabel('Due time')).toHaveValue('17:47');
  });

  test('changes a weekly repeat to Custom and keeps Custom after saving', async ({ page }) => {
    const account = { name: 'Ada', email: 'custom@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Water plants');

    await page.getByLabel('Task title').press('Enter');

    await page.getByRole('link', { name: 'Water plants', exact: true }).click();

    await page.getByLabel('Due date').fill('2099-01-15');
    await page.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Weekly on Thursday' }).click();

    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.getByRole('button', { name: 'Repeat, Weekly on Thursday' }).click();
    await page.getByRole('radio', { name: 'Custom' }).click();

    await expect(page.getByRole('button', { name: 'Repeat, Custom' })).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Repeat, Custom' })).toBeVisible();
  });
});
