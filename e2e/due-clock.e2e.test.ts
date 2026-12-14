import { fillNewAccount } from './_fixtures/account';
import { dragClockHandTo, dueTimeDialog, typeDueDate } from './_fixtures/due';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 1280, height: 600 } });

test.describe('due time clock dial', () => {
  test('chooses hour 17 on the dial, drags the hand to minute 47, presses Set time, and finds 17:47 after a reload', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'due-clock@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByLabel('Task title').fill('Call the bank');
    await page.getByLabel('Task title').press('Enter');
    await page.getByRole('link', { name: 'Call the bank', exact: true }).click();
    await typeDueDate(page, '2099-01-15');

    await page.getByRole('button', { name: 'Open the due time dialog' }).click();
    await dueTimeDialog(page).getByRole('radio', { name: '17', exact: true }).click();
    await expect(dueTimeDialog(page).getByLabel('Time', { exact: true })).toHaveValue('17:00');
    await dragClockHandTo(page, -80, -17);

    await expect(dueTimeDialog(page).getByLabel('Time', { exact: true })).toHaveValue('17:47');
    await expect(page.getByLabel('Due time', { exact: true })).toHaveValue('');
    await dueTimeDialog(page).getByRole('button', { name: 'Set time' }).click();

    await expect(dueTimeDialog(page)).toBeHidden();
    await expect(page.getByLabel('Due time', { exact: true })).toHaveValue('17:47');
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.reload();

    await expect(page.getByLabel('Due time', { exact: true })).toHaveValue('17:47');
  });

  test('chooses hour 08 on the dial, presses Escape, and keeps the due time empty', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'due-clock-escape@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByLabel('Task title').fill('Call the bank');
    await page.getByLabel('Task title').press('Enter');
    await page.getByRole('link', { name: 'Call the bank', exact: true }).click();
    await typeDueDate(page, '2099-01-15');

    await page.getByRole('button', { name: 'Open the due time dialog' }).click();
    await dueTimeDialog(page).getByRole('radio', { name: '08', exact: true }).click();
    await expect(dueTimeDialog(page).getByLabel('Time', { exact: true })).toHaveValue('08:00');
    await page.keyboard.press('Escape');

    await expect(dueTimeDialog(page)).toBeHidden();
    await expect(page.getByLabel('Due time', { exact: true })).toHaveValue('');
  });
});
