import { expect, type Locator, type Page } from '@playwright/test';

import { chooseFromAccountMenu } from './account';
import { pickMusicFolder } from './music-folders';

const SCAN_TIMEOUT_MILLISECONDS = 60_000;

export async function scanMusicFolder(page: Page, countText: string): Promise<void> {
  await chooseFromAccountMenu(page, 'Settings');
  await pickMusicFolder(page, 'Music');
  const scan = page.getByRole('button', { name: 'Scan', exact: true });
  await expect(scan).toBeEnabled();
  await scan.click();
  await expect(page.getByText(countText, { exact: true })).toBeVisible({
    timeout: SCAN_TIMEOUT_MILLISECONDS,
  });
}

export async function openLibrary(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('tab', { name: 'Music', exact: true }).click();
  await expect(page).toHaveURL('/library');
}

export async function scanAgain(page: Page): Promise<void> {
  await chooseFromAccountMenu(page, 'Settings');
  const scan = page.getByRole('button', { name: 'Scan', exact: true });
  await scan.click();
  await expect(scan).toBeEnabled();
  await openLibrary(page);
}

export async function chooseInMenu(button: Locator, item: string): Promise<void> {
  await button.click();
  await button.page().getByRole('menuitem', { name: item, exact: true }).click();
}
