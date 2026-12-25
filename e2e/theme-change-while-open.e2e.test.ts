import { chooseFromAccountMenu, createAccount } from './_fixtures/account';
import { pageBackgrounds, readPageBackground } from './_fixtures/screenshots';
import { expect, test } from './_fixtures/test-with-server';

const themeSteps = [
  { height: 240, colorScheme: 'light' },
  { height: 659, colorScheme: 'dark' },
] as const;

test('follows eight rounds of device theme changes on the open settings screen, each right after the screen height changes', async ({
  page,
}) => {
  await createAccount(page, 'theme-change@example.com');
  await chooseFromAccountMenu(page, 'Settings');
  await expect(page.getByRole('button', { name: 'Day starts at' })).toBeVisible();

  for (let round = 1; round <= 8; round += 1) {
    for (const { height, colorScheme } of themeSteps) {
      await page.setViewportSize({ width: 393, height });
      await page.emulateMedia({ colorScheme });

      await expect
        .poll(() => readPageBackground(page), { timeout: 3000 })
        .toBe(pageBackgrounds[colorScheme]);
    }
  }
});
