import { chooseFromAccountMenu, fillNewAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('music folders', () => {
  test('shows the empty Music Library section from the device catalog after a reload', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'music-folders@example.com',
      password: 'a-long-test-password',
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await chooseFromAccountMenu(page, 'Settings');

    await expect(page.getByRole('heading', { name: 'Music Library' })).toBeVisible();
    await expect(page.getByText('No tracks yet')).toBeVisible();

    await page.reload();

    await expect(page.getByText('No tracks yet')).toBeVisible();
  });
});
