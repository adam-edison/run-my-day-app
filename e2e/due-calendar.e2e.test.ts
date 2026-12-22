import { fillNewAccount } from './_fixtures/account';
import { dueDateDialog } from './_fixtures/due';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow } from './_fixtures/detail-rows';

test.use({ viewport: { width: 1280, height: 600 }, timezoneId: 'America/New_York' });

test.describe('due date calendar', () => {
  test('chooses tomorrow, December 19, on the calendar and finds it after a reload', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'due-calendar@example.com',
      password: 'a-long-test-password',
    };
    await page.clock.setFixedTime(new Date('2026-12-18T15:00:00.000Z'));

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByLabel('Task title').fill('Renew passport');
    await page.getByLabel('Task title').press('Enter');
    await page.getByRole('link', { name: 'Renew passport', exact: true }).click();

    const dueDate = dueRow(page);
    await dueRow(page).click();
    await expect(dueDateDialog(page).getByText('December 2026')).toBeVisible();
    const dialogBox = await dueDateDialog(page).boundingBox();
    expect(dialogBox?.y).toBeGreaterThanOrEqual(0);
    expect((dialogBox?.y ?? 0) + (dialogBox?.height ?? 0)).toBeLessThanOrEqual(600);
    await dueDateDialog(page).getByRole('button', { name: 'December 19, 2026' }).click();
    await expect(dueDateDialog(page).getByLabel('Date', { exact: true })).toHaveValue('2026-12-19');
    await expect(dueDate).toHaveAccessibleName('Due, No due date');
    await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();

    await expect(dueDateDialog(page)).toBeHidden();
    await expect(dueDate).toHaveAccessibleName('Due, Sat, Dec 19');
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page.getByText('Tomorrow', { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByText('Tomorrow', { exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Renew passport', exact: true }).click();
    await expect(dueDate).toHaveAccessibleName('Due, Sat, Dec 19');
  });
});
