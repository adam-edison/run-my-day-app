import { fillNewAccount } from './_fixtures/account';
import { dueDateDialog, dueTimeDialog } from './_fixtures/due';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 1280, height: 600 } });

test.describe('due date and due time dialogs', () => {
  test('types a due date and a due time in the dialogs, closes them each way, and finds both after a reload', async ({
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

    const dueDate = page.getByLabel('Due date', { exact: true });
    const dueTime = page.getByLabel('Due time', { exact: true });

    await dueDate.click();
    await expect(dueDateDialog(page).getByText('Due date', { exact: true })).toBeVisible();
    await expect(dueDateDialog(page).getByRole('button', { name: 'Close' })).toBeVisible();
    const dialogBox = await dueDateDialog(page).boundingBox();
    expect(dialogBox?.y).toBeGreaterThanOrEqual(0);
    expect((dialogBox?.y ?? 0) + (dialogBox?.height ?? 0)).toBeLessThanOrEqual(600);
    await expect(dueDateDialog(page).getByLabel('Date', { exact: true })).toBeFocused();
    await page.keyboard.type('2099-01-15');
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();

    await expect(dueDateDialog(page)).toBeHidden();
    await expect(dueDate).toHaveValue('2099-01-15');
    await expect(dueDate).toBeFocused();
    await expect(dueDateDialog(page)).toBeHidden();

    await page.keyboard.press('Enter');
    await expect(dueDateDialog(page).getByLabel('Date', { exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dueDateDialog(page)).toBeHidden();
    await expect(dueDate).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(dueTimeDialog(page).getByLabel('Time', { exact: true })).toBeFocused();
    await page.keyboard.type('17:00');
    await page.keyboard.press('Enter');
    await expect(dueTimeDialog(page)).toBeHidden();
    await expect(dueTime).toHaveValue('17:00');
    await expect(dueTime).toBeFocused();

    await dueTime.click();
    await dueTimeDialog(page).getByLabel('Time', { exact: true }).fill('18:00');
    await page.keyboard.press('Escape');
    await expect(dueTime).toHaveValue('17:00');

    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await dueDateDialog(page).getByLabel('Date', { exact: true }).fill('2099-02-20');
    await page.mouse.click(5, 5);
    await expect(dueDateDialog(page)).toBeHidden();
    await expect(dueDate).toHaveValue('2099-01-15');

    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.reload();

    await expect(dueDate).toHaveValue('2099-01-15');
    await expect(dueTime).toHaveValue('17:00');
  });
});
