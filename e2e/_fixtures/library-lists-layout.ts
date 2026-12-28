import { expect, type Page } from '@playwright/test';

import { scanAgain } from './library';
import { deleteMusicEntry, writeTaggedSong } from './music-folders';
import { checkScreen } from './screen-fit';

export async function checkLibraryListScreens(page: Page): Promise<void> {
  const longArtist = 'The Very Long Named Orchestra Of The Northern Coast '.repeat(4);
  await writeTaggedSong(page, 'Music/c.flac', {
    title: 'Opening',
    artist: longArtist,
    album: 'Every Evening In The Harbor Of A Small Town '.repeat(4),
    albumartist: longArtist,
    date: '2020',
    discnumber: '1',
    tracknumber: '12',
  });
  await scanAgain(page);

  await checkScreen(page, 'the artists with a very long name and "No artist"', async () => {
    await page.getByRole('tab', { name: 'Artists' }).click();
    await expect(page.getByRole('link', { name: /^The Very Long.*, 2 albums/ })).toBeVisible();
    await expect(page.getByRole('link', { name: 'No artist, 1 album, 1 track' })).toBeVisible();
  });

  await checkScreen(page, 'a search without matches in the artists', async () => {
    await page.getByRole('button', { name: 'Search artists' }).click();
    await page.getByRole('textbox', { name: 'Search artists' }).fill('polka');
    await expect(page.getByText('No artists match.')).toBeVisible();
  });
  await page.getByRole('button', { name: 'Close search' }).click();

  await checkScreen(page, 'the page of an artist with two very long albums', async () => {
    await page.getByRole('link', { name: /^The Very Long.*, 2 albums/ }).click();
    await expect(page.getByRole('heading', { name: /^Every Evening.*, 2020$/ })).toBeVisible();
    await expect(page.getByText('2 tracks, 1 h 5 min')).toBeVisible();
  });
  await page.getByRole('button', { name: 'Back' }).click();

  await checkScreen(page, 'the albums with a short and a very long name', async () => {
    await page.getByRole('tab', { name: 'Albums' }).click();
    await expect(page.getByRole('link', { name: 'Dawn, 1 track' })).toBeVisible();
    await expect(
      page.getByRole('link', { name: /^Every Evening.*, 2020, 1 track$/ })
    ).toBeVisible();
  });

  await checkScreen(page, 'the page of an album with one short title', async () => {
    await page.getByRole('link', { name: 'Dawn, 1 track' }).click();
    await expect(page.getByText('1 track, 3 min')).toBeVisible();
  });
  await page.getByRole('button', { name: 'Back' }).click();

  await checkScreen(page, 'the genres with a very long name and "No genre"', async () => {
    await page.getByRole('tab', { name: 'Genres' }).click();
    await expect(page.getByRole('link', { name: /^Progressive electronic/ })).toBeVisible();
    await expect(page.getByRole('link', { name: 'No genre, 2 tracks' })).toBeVisible();
  });

  await checkScreen(page, 'the page of an artist without tracks', async () => {
    await page.goto(`/library/artist?name=${encodeURIComponent('Gone '.repeat(40).trim())}`);
    await expect(page.getByText(/^The library has no tracks for "Gone/)).toBeVisible();
  });
  await page.getByRole('button', { name: 'Back' }).click();

  await deleteMusicEntry(page, 'Music/c.flac');
  await scanAgain(page);
}
