import { fillNewAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.use({ timezoneId: 'America/New_York' });

test.describe('day and time settings', () => {
  test('changes "day starts at" from 4:00 to 6:00 and finds 6:00 after reloading', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'settings@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByRole('link', { name: 'Settings' }).click();

    const dayStartsAt = page.getByRole('button', { name: 'Day starts at' });

    await expect(dayStartsAt).toHaveText('4:00');
    await expect(page.getByRole('button', { name: 'Time zone' })).toHaveText(
      'Eastern Time - New York City'
    );

    await dayStartsAt.click();
    await page.getByRole('radio', { name: '6:00', exact: true }).click();

    await expect(dayStartsAt).toHaveText('6:00');
    await expect(page.getByText('Saving…')).toHaveCount(0);

    await page.reload();

    await expect(dayStartsAt).toHaveText('6:00');
  });
});
