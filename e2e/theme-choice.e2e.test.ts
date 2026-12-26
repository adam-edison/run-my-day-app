import { chooseFromAccountMenu, createAccount, fillSignIn } from './_fixtures/account';
import { openSignedInAppWithServiceWorker } from './_fixtures/service-worker';
import { expect, test } from './_fixtures/test-with-server';
import {
  darkBackground,
  lightBackground,
  readPageBackground,
  readThemeChoiceLayout,
} from './_fixtures/theme';

test.use({ viewport: { width: 393, height: 659 }, colorScheme: 'light' });

const laidOut = {
  isGroupOnScreen: true,
  areOptionsInsideGroup: true,
  areOptionsApart: true,
  isEachOptionOnOneLine: true,
  isPageInsideScreenWidth: true,
};

test.describe('theme choice', () => {
  test('chooses Dark, keeps it through an offline reload, and leaves a new browser at System', async ({
    page,
    context,
    browser,
    baseURL,
  }) => {
    await createAccount(page, 'theme-offline@example.com');
    await openSignedInAppWithServiceWorker(page);
    await chooseFromAccountMenu(page, 'Settings');
    const theme = page.getByRole('group', { name: 'Theme' });

    await expect(theme.getByRole('button', { name: 'System' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await expect(theme.getByRole('button', { name: 'Light' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    await expect(theme.getByRole('button', { name: 'Dark' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    expect(await readPageBackground(page)).toBe(lightBackground);
    expect(await readThemeChoiceLayout(page)).toEqual(laidOut);

    await theme.getByRole('button', { name: 'Dark' }).click();

    await expect(theme.getByRole('button', { name: 'Dark' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(await readPageBackground(page)).toBe(darkBackground);
    expect(await readThemeChoiceLayout(page)).toEqual(laidOut);

    await context.setOffline(true);
    await theme.getByRole('button', { name: 'Light' }).click();

    await expect.poll(() => readPageBackground(page)).toBe(lightBackground);

    await theme.getByRole('button', { name: 'Dark' }).click();
    await page.reload();

    await expect.poll(() => readPageBackground(page)).toBe(darkBackground);

    await context.setOffline(false);
    await page.reload();

    await expect(theme.getByRole('button', { name: 'Dark' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    const otherContext = await browser.newContext({
      baseURL,
      viewport: { width: 393, height: 659 },
      colorScheme: 'light',
    });
    const otherPage = await otherContext.newPage();
    await otherPage.goto('/sign-in');
    await fillSignIn(otherPage, {
      name: 'Ada',
      email: 'theme-offline@example.com',
      password: 'a-long-test-password',
    });
    await otherPage.getByRole('button', { name: 'Sign in' }).click();
    await chooseFromAccountMenu(otherPage, 'Settings');
    const otherTheme = otherPage.getByRole('group', { name: 'Theme' });

    await expect(otherTheme.getByRole('button', { name: 'System' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(await readPageBackground(otherPage)).toBe(lightBackground);

    await otherContext.close();
  });

  test('follows the device with System and keeps the device theme for the sign-in page and another account', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await createAccount(page, 'theme-system@example.com');
    await chooseFromAccountMenu(page, 'Settings');
    const theme = page.getByRole('group', { name: 'Theme' });

    await expect(theme.getByRole('button', { name: 'System' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(await readPageBackground(page)).toBe(darkBackground);

    await page.emulateMedia({ colorScheme: 'light' });

    await expect.poll(() => readPageBackground(page)).toBe(lightBackground);

    await theme.getByRole('button', { name: 'Dark' }).click();
    await page.getByRole('button', { name: 'Back' }).click();
    await chooseFromAccountMenu(page, 'Sign out');

    await expect(page.getByRole('form', { name: 'Sign in' })).toBeVisible();
    expect(await readPageBackground(page)).toBe(darkBackground);

    await createAccount(page, 'theme-second-account@example.com');

    expect(await readPageBackground(page)).toBe(darkBackground);
  });

  test('reads an unknown stored theme as System', async ({ page }) => {
    await createAccount(page, 'theme-unknown@example.com');
    await page.evaluate(() => localStorage.setItem('run-my-day-theme', 'sepia'));
    await page.reload();
    await chooseFromAccountMenu(page, 'Settings');

    const system = page.getByRole('group', { name: 'Theme' }).getByRole('button', {
      name: 'System',
    });
    await expect(system).toHaveAttribute('aria-pressed', 'true');
    expect(await readPageBackground(page)).toBe(lightBackground);
  });
});
