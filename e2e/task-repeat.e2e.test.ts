import { fillNewAccount } from './_fixtures/account';
import { dueDateDialog } from './_fixtures/due';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow, toDueRowName } from './_fixtures/detail-rows';

test.use({ viewport: { width: 1280, height: 600 } });

test.describe('repeating tasks', () => {
  test('chooses a weekly repeat, completes the task, finds its next due date with its step back at Ready, and undoes the move', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'repeat@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByLabel('Task title').fill('Take out recycling');
    await page.getByLabel('Task title').press('Enter');
    await page.getByRole('link', { name: 'Take out recycling', exact: true }).click();
    await dueRow(page).click();
    const dialog = dueDateDialog(page);
    await dialog.getByLabel('Date', { exact: true }).fill('2026-12-14');
    await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Weekly on Monday' }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.reload();

    await page
      .getByRole('form', { name: 'Edit task' })
      .getByRole('button', { name: 'Status, Inbox' })
      .click();
    await page.getByRole('menuitem', { name: 'Done' }).click();
    await page.getByRole('button', { name: 'Complete all steps' }).click();

    const dueDate = dueRow(page);
    await expect(dueDate).toHaveAccessibleName(
      new RegExp(`^${toDueRowName(new Date(2026, 11, 21))}`)
    );
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(
      page.getByRole('checkbox', { name: 'Mark Take out recycling done' })
    ).not.toBeChecked();

    await page.getByRole('button', { name: 'Undo', exact: true }).click();

    await expect(dueDate).toHaveAccessibleName(
      new RegExp(`^${toDueRowName(new Date(2026, 11, 14))}`)
    );

    await page.reload();

    await expect(dueDate).toHaveAccessibleName(
      new RegExp(`^${toDueRowName(new Date(2026, 11, 14))}`)
    );
  });

  test('chooses a weekly repeat and finds its repeat text in the editor after Set date, after the save, and after a reload', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'repeat-text@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByLabel('Task title').fill('Water plants');
    await page.getByLabel('Task title').press('Enter');
    await page.getByRole('link', { name: 'Water plants', exact: true }).click();
    await dueRow(page).click();
    const dialog = dueDateDialog(page);
    await dialog.getByLabel('Date', { exact: true }).fill('2026-12-14');
    await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Weekly on Monday' }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();

    const repeatText = page.getByRole('button', { name: 'Repeat, Weekly on Monday' });
    await expect(repeatText).toContainText('Weekly on Monday');
    await expect(page.getByText('All changes saved')).toBeVisible();
    await expect(repeatText).toContainText('Weekly on Monday');

    await page.reload();

    await expect(repeatText).toContainText('Weekly on Monday');
  });
});
