import type { Page, TestInfo } from '@playwright/test';

import type { ScreenSize } from './screenshots.domain';

export const screenSizes: ScreenSize[] = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'android', width: 412, height: 915 },
];

export const pageBackgrounds = {
  light: 'rgb(251, 247, 239)',
  dark: 'rgb(61, 61, 61)',
};

export async function saveThemeScreenshots(
  page: Page,
  testInfo: TestInfo,
  screenName: string
): Promise<void> {
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await page.waitForFunction(hasPageBackground, pageBackgrounds[colorScheme]);
    await waitForSettledScreen(page);

    const path = testInfo.outputPath(`${screenName}-${colorScheme}.png`);
    await page.screenshot({ path, fullPage: true });
  }
}

export async function savePullRequestScreenshot(
  page: Page,
  testInfo: TestInfo,
  fileName: string
): Promise<void> {
  await waitForSettledScreen(page);
  await page.screenshot({ path: testInfo.outputPath('pr-screenshots', `${fileName}.png`) });
}

export async function readPageBackground(page: Page): Promise<string> {
  return page.evaluate(() => {
    const backgrounds = document
      .elementsFromPoint(2, window.innerHeight - 2)
      .map(element => getComputedStyle(element).backgroundColor);
    return backgrounds.find(background => background.startsWith('rgb(')) ?? 'transparent';
  });
}

export async function waitForSettledScreen(page: Page): Promise<void> {
  await page.waitForFunction(isEveryDialogVisible);
  await page.evaluate(async () => {
    await document.fonts.ready;
    const endingAnimations = document
      .getAnimations()
      .filter(animation => animation.effect?.getTiming().iterations !== Infinity);
    await Promise.all(endingAnimations.map(animation => animation.finished));
  });
}

function isEveryDialogVisible(): boolean {
  const dialogs = Array.from(document.querySelectorAll('[role="dialog"]'));
  return dialogs.every(dialog => dialog.checkVisibility({ opacityProperty: true }));
}

function hasPageBackground(background: string): boolean {
  const elements = Array.from(document.querySelectorAll('div'));
  return elements.some(element => getComputedStyle(element).backgroundColor === background);
}
