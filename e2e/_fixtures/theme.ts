import { expect, type Locator, type Page } from '@playwright/test';

import { isPageInsideScreenWidth } from './boxes';
import { pageBackgrounds, readPageBackground } from './screenshots';
import type { ThemeQueryPage } from './theme.domain';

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

export async function recordSharedThemeQueries(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const themePage = window as unknown as ThemeQueryPage;
    const matches = Object.getOwnPropertyDescriptor(MediaQueryList.prototype, 'matches');
    const readQueries = new Set<MediaQueryList>();
    themePage.sharedThemeQueries = new Set();
    Object.defineProperty(MediaQueryList.prototype, 'matches', {
      get(this: MediaQueryList) {
        const isThemeQuery = this.media.includes('prefers-color-scheme');

        if (isThemeQuery && readQueries.has(this)) {
          themePage.sharedThemeQueries.add(this);
        }

        readQueries.add(this);
        return matches?.get?.call(this);
      },
    });
  });
}

export async function expectThemesWhileQueryIsRead(page: Page): Promise<void> {
  expect(await startReadingSharedThemeQueries(page)).toBe(1);
  for (let round = 1; round <= 4; round += 1) {
    await expectDeviceThemes(page);
  }

  await page.evaluate(() => {
    (window as unknown as ThemeQueryPage).isReadingThemeQueries = false;
  });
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

function startReadingSharedThemeQueries(page: Page): Promise<number> {
  return page.evaluate(() => {
    const themePage = window as unknown as ThemeQueryPage;
    const { port1, port2 } = new MessageChannel();
    themePage.isReadingThemeQueries = true;
    port1.onmessage = () => {
      const matches = [...themePage.sharedThemeQueries].map(query => query.matches);

      if (themePage.isReadingThemeQueries) {
        port2.postMessage(matches);
      }
    };
    port2.postMessage([]);
    return themePage.sharedThemeQueries.size;
  });
}
