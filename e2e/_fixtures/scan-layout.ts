import { expect, type Page } from '@playwright/test';

import { openMusicLibrary, shownText } from './library';
import { holdMusicFiles, releaseMusicFiles, writeNumberedSongs } from './music-folders';
import type { MusicFolderPage } from './music-folders.domain';
import { checkScreen } from './screen-fit';

export async function checkScanScreens(page: Page): Promise<void> {
  const scan = page.getByRole('button', { name: 'Scan', exact: true });
  await writeNumberedSongs(page, 'Music', 1100);
  await openMusicLibrary(page);

  await checkScreen(page, 'a scan that looks for files', async () => {
    await holdMusicFolders(page);
    await scan.click();
    await expect(page.getByText('0 / 1 folders')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Stop', exact: true })).toBeVisible();
  });

  await checkScreen(page, 'a scan with its time left', async () => {
    await holdMusicFiles(page);
    await releaseMusicFolders(page);
    await expect(page.getByText('0 / 1,102 files')).toBeVisible();
    await page.waitForTimeout(1100);
    await releaseMusicFiles(page);
    await expect(page.getByText(/min left$/)).toBeVisible();
    await holdMusicFiles(page);
  });
  await releaseMusicFiles(page);
  await expect(shownText(page, '1,102 tracks')).toBeVisible({ timeout: 30_000 });
}

export async function checkClearLibraryScreens(page: Page): Promise<void> {
  const clear = page.getByRole('menuitem', { name: 'Clear library' });
  const question = page.getByRole('dialog', { name: 'Clear your library?' });

  await checkScreen(page, 'the menu of the Music library page', async () => {
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await expect(clear).toBeVisible();
  });

  await checkScreen(page, 'the question before the library is cleared', async () => {
    await clear.click();
    await expect(question.getByText(/^This removes all 1,102 tracks/)).toBeVisible();
  });
  await question.getByRole('button', { name: 'Cancel' }).click();
  await expect(question).toBeHidden();
}

export async function checkScanOfManyFolders(page: Page): Promise<void> {
  await checkScreen(page, 'a scan of 20 folders with long names', async () => {
    await holdMusicFiles(page);
    await page.getByRole('button', { name: 'Scan', exact: true }).click();
    await expect(page.getByText(/^0 \/ [\d,]+ files$/)).toBeAttached();
  });
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await releaseMusicFiles(page);
  await expect(page.getByRole('button', { name: 'Scan', exact: true })).toBeEnabled();
}

async function holdMusicFolders(page: Page): Promise<void> {
  await page.evaluate(() => {
    const musicPage = window as unknown as MusicFolderPage;
    musicPage.heldMusicFolders = new Promise(resolve => {
      musicPage.releaseMusicFolders = resolve;
    });
  });
}

async function releaseMusicFolders(page: Page): Promise<void> {
  await page.evaluate(() => (window as unknown as MusicFolderPage).releaseMusicFolders());
}
