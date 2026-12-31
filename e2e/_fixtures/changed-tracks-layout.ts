import { expect, type Page } from '@playwright/test';

import { deleteMusicEntry, writeTaggedSong } from './music-folders';
import { checkScreen } from './screen-fit';

export async function checkOneChangedTrackScreen(page: Page): Promise<void> {
  const rows = page.getByRole('list', { name: 'Changed playlist tracks' }).getByRole('listitem');

  await expect(page.getByText('All changes saved')).toBeVisible();

  await checkScreen(page, 'the changed playlist tracks with one new file name', async () => {
    await deleteMusicEntry(page, 'Music/a.flac');
    await writeTaggedSong(page, 'Music/go.flac', { title: 'Go', album: 'Dawn' });
    await page.goto('/settings/music-library');
    await page.getByRole('button', { name: 'Scan', exact: true }).click();
    await page.getByRole('link', { name: '1 playlist track changed' }).click();
    await expect(rows).toHaveText(['GoIn KitchenFile namea.flacgo.flac']);
  });
}

export async function writeChangedSong(page: Page): Promise<void> {
  await writeTaggedSong(page, 'Music/b.flac', {
    title: 'Zebra Song About Every Evening '.repeat(5),
    artist: 'The Very Long Named Orchestra Of The Southern Coast '.repeat(4),
    album: 'anotherlongalbumnamewithoutanyspaces'.repeat(4),
    lengthInSeconds: 3726,
  });
}

export async function checkManyChangedTracksScreen(page: Page): Promise<void> {
  const rows = page.getByRole('list', { name: 'Changed playlist tracks' }).getByRole('listitem');

  await checkScreen(page, '200 changed playlist tracks with very long details', async () => {
    await page.getByRole('link', { name: '200 playlist tracks changed' }).click();
    await expect(rows.first().getByText('1:02:06')).toBeVisible();
    expect(await rows.count()).toBeLessThan(60);
  });
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page).toHaveURL('/settings/music-library');
}
