import { createAccount } from './_fixtures/account';
import { isBoxAbove, isInsideScreen, readBox } from './_fixtures/boxes';
import { holdNextRequest } from './_fixtures/held-request';
import { expect, test } from './_fixtures/test-with-server';

test.describe('account menu', () => {
  test('shows the first letter of the name on the Account button, opens the menu under it, level with its right edge, inside a phone screen, and shows Signing out... until the sign-out request answers', async ({
    page,
  }) => {
    const accountButton = page.getByRole('button', { name: 'Account', exact: true });
    const menu = page.getByRole('menu', { name: 'Account' });
    await createAccount(page, 'account-menu@example.com');

    await expect(accountButton).toHaveText('A');

    await accountButton.click();

    await expect(menu).toBeVisible();
    await expect
      .poll(async () => isBoxAbove(await accountButton.boundingBox(), await menu.boundingBox()))
      .toBe(true);
    await expect.poll(() => isInsideScreen(page, menu)).toBe(true);
    const button = await readBox(accountButton);
    await expect
      .poll(async () => {
        const box = await readBox(menu);
        return Math.abs(box.x + box.width - button.x - button.width);
      })
      .toBeLessThanOrEqual(1);

    const releaseSignOut = await holdNextRequest(page, '**/api/auth/sign-out');
    await menu.getByRole('menuitem', { name: 'Sign out', exact: true }).click();

    await expect(menu.getByRole('menuitem', { name: 'Signing out...' })).toBeVisible();

    await releaseSignOut();

    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });
});
