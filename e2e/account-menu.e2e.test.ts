import { createAccount } from './_fixtures/account';
import { isBoxAbove, isInsideScreen } from './_fixtures/boxes';
import { holdNextRequest } from './_fixtures/held-request';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('account menu', () => {
  test('shows the first letter of the name on the Account button, opens the menu under it inside a phone screen, and shows Signing out... until the sign-out request answers', async ({
    page,
  }) => {
    const accountButton = page.getByRole('button', { name: 'Account', exact: true });
    const menu = page.getByRole('menu', { name: 'Account' });
    await page.setViewportSize({ width: 393, height: 659 });
    await createAccount(page, 'account-menu@example.com');

    await expect(accountButton).toHaveText('A');

    await accountButton.click();

    await expect(menu).toBeVisible();
    await expect
      .poll(async () => isBoxAbove(await accountButton.boundingBox(), await menu.boundingBox()))
      .toBe(true);
    await expect.poll(() => isInsideScreen(page, menu)).toBe(true);

    const releaseSignOut = await holdNextRequest(page, '**/api/auth/sign-out');
    await menu.getByRole('menuitem', { name: 'Sign out', exact: true }).click();

    await expect(menu.getByRole('menuitem', { name: 'Signing out...' })).toBeVisible();

    await releaseSignOut();

    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });
});
