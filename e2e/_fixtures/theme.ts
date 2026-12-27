import { expect, type Locator, type Page } from '@playwright/test';

import { isPageInsideScreenWidth } from './boxes';
import { pageBackgrounds, readPageBackground } from './screenshots';

export function readBackground(locator: Locator): Promise<string> {
  return locator.evaluate(start => {
    const transparent = 'rgba(0, 0, 0, 0)';
    let element: Element | null = start;

    while (element !== null && getComputedStyle(element).backgroundColor === transparent) {
      element = element.parentElement;
    }

    return element === null ? transparent : getComputedStyle(element).backgroundColor;
  });
}

export async function expectDeviceThemes(page: Page): Promise<void> {
  for (const colorScheme of ['dark', 'light'] as const) {
    await page.emulateMedia({ colorScheme });
    await expect.poll(() => readPageBackground(page)).toBe(pageBackgrounds[colorScheme]);
  }
}

export async function chooseDarkForEveryPage(page: Page): Promise<void> {
  const theme = page.getByRole('group', { name: 'Theme' });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/settings/display');
  await theme.getByRole('button', { name: 'Dark' }).click();
  for (const path of ['/tasks', '/routines', '/history', '/library']) {
    await page.goto(path);
    await expect(page.getByRole('tablist', { name: 'Areas' })).toBeVisible();
    await expect.poll(() => readPageBackground(page)).toBe(pageBackgrounds.dark);
    expect(await isPageInsideScreenWidth(page)).toBe(true);
  }

  await page.goto('/settings/display');
  await theme.getByRole('button', { name: 'System' }).click();
  await expect.poll(() => readPageBackground(page)).toBe(pageBackgrounds.light);
  await page.goto('/settings');
}
