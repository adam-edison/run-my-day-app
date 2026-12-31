import { expect, type Page } from '@playwright/test';

import { addPlaylist, archivePlaylist } from './playlists';
import { checkScreen } from './screen-fit';

const longName = 'averylongplaylistnamewithoutanyspaces'.repeat(5);

export async function checkEmptyPlaylistScreens(page: Page): Promise<void> {
  const picker = page.getByRole('dialog', { name: 'Add to a playlist' });
  const newPlaylist = page.getByRole('dialog', { name: 'New playlist' });

  await checkScreen(page, 'the sheet for a playlist when there is none', async () => {
    await page.getByRole('button', { name: 'Add Go to a playlist' }).click();
    await expect(picker.getByText('No playlists yet.')).toBeVisible();
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'the Playlists page without playlists', async () => {
    await page.getByRole('tab', { name: 'Playlists' }).click();
    await expect(page.getByText('No playlists yet.').filter({ visible: true })).toBeVisible();
  });

  await checkScreen(page, 'the window for a new playlist with its error', async () => {
    await page.getByRole('button', { name: 'New playlist' }).click();
    await newPlaylist.getByRole('button', { name: 'Add playlist' }).click();
    await expect(newPlaylist.getByText('Enter a name.')).toBeVisible();
  });

  await checkScreen(page, 'the Playlists page with one playlist', async () => {
    await newPlaylist.getByRole('textbox', { name: 'Playlist name' }).fill('Kitchen');
    await newPlaylist.getByRole('button', { name: 'Add playlist' }).click();
    await expect(page.getByRole('link', { name: 'Kitchen, 0 tracks' })).toBeVisible();
  });

  await checkScreen(page, 'a playlist without tracks', async () => {
    await page.getByRole('link', { name: 'Kitchen, 0 tracks' }).click();
    await expect(page.getByText('No tracks yet.')).toBeVisible();
  });

  await checkScreen(page, 'the sheet that adds tracks', async () => {
    await page.getByRole('button', { name: 'Add tracks' }).click();
    const sheet = page.getByRole('dialog', { name: 'Add tracks' });
    await expect(sheet.getByRole('listitem')).toHaveCount(2);
    await sheet.getByRole('button', { name: 'Add Go' }).click();
    await sheet.getByRole('status').getByRole('button', { name: 'Close' }).click();
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'a playlist with one track', async () => {
    await expect(page.getByText('1 track, 3 min')).toBeVisible();
  });
}

export async function checkFullPlaylistScreens(page: Page): Promise<void> {
  const tracks = Array.from({ length: 201 }, (_, index) => ({
    title: (index === 0 ? 'Missing Song About Every Morning ' : 'Zebra Song About Every Morning ')
      .repeat(5)
      .trim(),
    artist: 'The Very Long Named Orchestra Of The Northern Coast '.repeat(4).trim(),
    album: 'averylongalbumnamewithoutanyspaces'.repeat(4),
    lengthInSeconds: 5999,
    fileName: `${index + 1}.flac`,
  }));
  const longId = await addPlaylist(page, longName, tracks);
  const archivedId = await addPlaylist(page, `Archived ${longName}`, tracks.slice(0, 40));
  await archivePlaylist(page, archivedId);
  for (let number = 1; number <= 18; number += 1) {
    await addPlaylist(page, `Playlist ${number}`);
  }

  await checkScreen(page, 'the Playlists page with 20 playlists and a very long name', async () => {
    await page.goto('/playlists');
    await expect(page.getByRole('heading', { name: '20 playlists' })).toBeVisible();
  });

  await checkScreen(page, 'the menu of the Playlists page', async () => {
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await expect(page.getByRole('menuitem', { name: 'Archived playlists' })).toBeVisible();
  });

  await checkScreen(page, 'the archived playlists', async () => {
    await page.getByRole('menuitem', { name: 'Archived playlists' }).click();
    await expect(page.getByRole('link', { name: /^Archived avery/ })).toBeVisible();
  });

  await checkScreen(page, 'an archived playlist', async () => {
    await page.getByRole('link', { name: /^Archived avery/ }).click();
    await expect(page.getByText('Archived, read-only')).toBeVisible();
  });

  await checkScreen(page, 'a long track without a file above 200 long tracks', async () => {
    await page.goto(`/playlists/${longId}`);
    await expect(page.getByRole('img', { name: 'File missing' })).toHaveCount(1);
  });

  await checkScreen(page, '201 long tracks, a name error, and the selection bar', async () => {
    await page.getByRole('textbox', { name: 'Name' }).fill('');
    await expect(page.getByText('Enter a name.')).toBeVisible();
    await page.getByRole('button', { name: 'Select', exact: true }).click();
    await page.getByRole('checkbox').first().click();
    await expect(page.getByText('1 selected')).toBeVisible();
  });
  await page.getByRole('textbox', { name: 'Name' }).fill(longName);
  await expect(page.getByText('All changes saved')).toBeVisible();

  await checkScreen(page, 'the sheet for a playlist with 20 playlists', async () => {
    await page.goto('/library');
    await page.getByRole('button', { name: /^Add Zebra Song/ }).click();
    const picker = page.getByRole('dialog', { name: 'Add to a playlist' });
    await expect(picker.getByRole('listitem')).toHaveCount(20);
  });
  await page.keyboard.press('Escape');
}
