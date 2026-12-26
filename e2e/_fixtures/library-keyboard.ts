import { expect, type Page } from '@playwright/test';

import { openLibrary, shownText } from './library';
import { chooseNextMusicFolder, writeMusicFile, writeTaggedSong } from './music-folders';
import { pressTabUntilFocused } from './repeat-count';

export async function useLibraryByKeyboard(page: Page): Promise<void> {
  await scanMusicFolder(page);
  await searchAndClearLibrary(page);
}

async function scanMusicFolder(page: Page): Promise<void> {
  const remove = page.getByRole('button', { name: 'Remove Music' });
  const add = page.getByRole('button', { name: 'Add folder' });
  const scan = page.getByRole('button', { name: 'Scan', exact: true });
  const notAdded = page.getByRole('link', { name: '1 file not added' });
  await writeTaggedSong(page, 'Music/one.flac', { title: 'Burning Heart' });
  await writeMusicFile(page, 'Music/live.flac', 'noLength');
  await page.getByRole('link', { name: /^Music library/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/settings/music-library');
  await chooseNextMusicFolder(page, 'Music');

  await add.focus();
  await page.keyboard.press('Enter');
  await expect(remove).toBeEnabled();
  await remove.focus();
  await page.keyboard.press('Tab');
  await expect(add).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(scan).toBeFocused();
  await page.keyboard.press('Space');
  await expect(shownText(page, '1 track')).toBeVisible();
  await scan.focus();
  await page.keyboard.press('Tab');
  await expect(notAdded).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('No length in its tags')).toBeVisible();
  await page.goBack();
  await expect(notAdded).toBeVisible();
}

async function searchAndClearLibrary(page: Page): Promise<void> {
  const search = page.getByRole('button', { name: 'Search tracks' });
  const more = page.getByRole('button', { name: 'More', exact: true });
  const sortSheet = page.getByRole('dialog', { name: 'Sort' });
  await openLibrary(page);

  await search.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('textbox', { name: 'Search tracks' })).toBeFocused();
  await page.keyboard.type('heart');
  await expect(page.getByText('Burning Heart')).toBeVisible();
  await page.getByRole('button', { name: 'Close search' }).focus();
  await page.keyboard.press('Enter');
  await expect(search).toBeFocused();

  await more.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Filter' })).toBeFocused();
  await page.getByRole('menuitem', { name: 'Sort' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menu')).toBeHidden();
  await pressTabUntilFocused(page, sortSheet.getByRole('button', { name: 'Add sort' }));
  await page.keyboard.press('Enter');
  await expect(sortSheet.getByRole('button', { name: /^Remove sort/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sortSheet).toBeHidden();
  await page.getByRole('button', { name: 'Clear', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(more).toBeFocused();
}
