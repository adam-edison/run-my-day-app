import { chooseFromAccountMenu, createAccount } from './_fixtures/account';
import { pageBackgrounds, readPageBackground, screenSizes } from './_fixtures/screenshots';
import { expect, test } from './_fixtures/test-with-server';

const themeSteps = screenSizes.flatMap(size =>
  (['light', 'dark'] as const).map(colorScheme => ({ size, colorScheme }))
);

test('follows eight rounds of device theme changes on the open settings screen at both sizes', async ({
  page,
}) => {
  await createAccount(page, 'theme-change@example.com');
  await chooseFromAccountMenu(page, 'Settings');
  await expect(page.getByRole('button', { name: 'Day starts at' })).toBeVisible();

  for (let round = 1; round <= 8; round += 1) {
    for (const { size, colorScheme } of themeSteps) {
      await page.setViewportSize(size);
      await page.emulateMedia({ colorScheme });

      await expect
        .poll(() => readPageBackground(page), { timeout: 3000 })
        .toBe(pageBackgrounds[colorScheme]);
    }
  }
});
