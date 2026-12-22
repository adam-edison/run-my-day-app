import { fillNewAccount } from './_fixtures/account';
import { dueDateDialog } from './_fixtures/due';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow } from './_fixtures/detail-rows';

test.use({ viewport: { width: 1280, height: 600 } });

test.describe('due date dialog', () => {
  test('types a due date and a due time in the date dialog, closes it each way, and finds both after a reload', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'due-dialogs@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByLabel('Task title').fill('Renew passport');
    await page.getByLabel('Task title').press('Enter');
    await page.getByRole('link', { name: 'Renew passport', exact: true }).click();

    const dueDate = dueRow(page);
    const timeField = dueDateDialog(page).getByLabel('Time', { exact: true });

    await dueDate.click();
    await expect(dueDateDialog(page).getByText('Due', { exact: true })).toBeVisible();
    await expect(dueDateDialog(page).getByRole('button', { name: 'Close' })).toBeVisible();
    const dialogBox = await dueDateDialog(page).boundingBox();
    expect(dialogBox?.y).toBeGreaterThanOrEqual(0);
    expect((dialogBox?.y ?? 0) + (dialogBox?.height ?? 0)).toBeLessThanOrEqual(600);
    await expect(dueDateDialog(page).getByLabel('Date', { exact: true })).toBeFocused();
    await page.keyboard.type('2099-01-15');
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();

    await expect(dueDateDialog(page)).toBeHidden();
    await expect(dueDate).toHaveAccessibleName('Due, Thu, Jan 15, 2099');
    await expect(dueDate).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(dueDateDialog(page).getByLabel('Date', { exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dueDateDialog(page)).toBeHidden();
    await expect(dueDate).toBeFocused();

    await page.keyboard.press('Enter');
    await timeField.fill('17:00');
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
    await expect(dueDateDialog(page)).toBeHidden();
    await expect(dueDate).toHaveAccessibleName('Due, Thu, Jan 15, 2099, 17:00');
    await expect(dueDate).toBeFocused();

    await dueDate.click();
    await timeField.fill('18:00');
    await page.keyboard.press('Escape');
    await expect(dueDate).toHaveAccessibleName('Due, Thu, Jan 15, 2099, 17:00');

    await dueRow(page).click();
    await dueDateDialog(page).getByLabel('Date', { exact: true }).fill('2099-02-20');
    await page.mouse.click(5, 5);
    await expect(dueDateDialog(page)).toBeHidden();
    await expect(dueDate).toHaveAccessibleName('Due, Thu, Jan 15, 2099, 17:00');

    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.reload();

    await expect(dueDate).toHaveAccessibleName('Due, Thu, Jan 15, 2099, 17:00');
  });
});
