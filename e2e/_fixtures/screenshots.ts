import type { Page, TestInfo } from '@playwright/test';

import type { ScreenSize } from './screenshots.domain';

export const screenSizes: ScreenSize[] = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'android', width: 412, height: 915 },
];

export async function saveThemeScreenshots(
  page: Page,
  testInfo: TestInfo,
  screenName: string
): Promise<void> {
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    const path = testInfo.outputPath(`${screenName}-${colorScheme}.png`);
    await page.screenshot({ path, fullPage: true });
  }
}
