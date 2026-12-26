import { expect, type Locator, type Page } from '@playwright/test';

import { chooseFromAccountMenu } from './account';
import { pickMusicFolder } from './music-folders';

const SCAN_TIMEOUT_MILLISECONDS = 60_000;

export function shownText(page: Page, text: string): Locator {
  return page.getByText(text, { exact: true }).filter({ visible: true });
}

export async function openMusicLibrary(page: Page): Promise<void> {
  await chooseFromAccountMenu(page, 'Settings');
  await page.getByRole('link', { name: /^Music library/ }).click();
  await expect(page).toHaveURL('/settings/music-library');
}

export async function leaveMusicLibrary(page: Page): Promise<void> {
  const back = page.getByRole('button', { name: 'Back' });
  await back.click();
  await expect(page).toHaveURL('/settings');
  await back.click();
}

export async function openTrackSearch(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Search tracks' }).click();
  return page.getByRole('textbox', { name: 'Search tracks' });
}

export async function scanMusicFolder(page: Page, countText: string): Promise<void> {
  await openMusicLibrary(page);
  await pickMusicFolder(page, 'Music');
  const scan = page.getByRole('button', { name: 'Scan', exact: true });
  await expect(scan).toBeEnabled();
  await scan.click();
  await expect(shownText(page, countText)).toBeVisible({
    timeout: SCAN_TIMEOUT_MILLISECONDS,
  });
}

export async function openLibrary(page: Page): Promise<void> {
  await leaveMusicLibrary(page);
  await page.getByRole('tab', { name: 'Music', exact: true }).click();
  await expect(page).toHaveURL('/library');
}

export async function scanAgain(page: Page): Promise<void> {
  await openMusicLibrary(page);
  const scan = page.getByRole('button', { name: 'Scan', exact: true });
  await scan.click();
  await expect(scan).toBeEnabled();
  await openLibrary(page);
}

export async function chooseInMenu(button: Locator, item: string): Promise<void> {
  await button.click();
  await button.page().getByRole('menuitem', { name: item, exact: true }).click();
}
