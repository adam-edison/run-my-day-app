import { expect, type Locator, type Page } from '@playwright/test';

import { keptRunControls } from './kept-run';
import { scanAgain } from './library';
import { deleteMusicEntry, writeTaggedSong } from './music-folders';
import { addRoutine, addTask, startRoutine } from './routine-run';
import { checkScreen } from './screen-fit';

export async function checkShortMusicScreens(page: Page): Promise<void> {
  const bar = findMusicBar(page);

  await checkScreen(page, 'the Library with the music bar and one short track', async () => {
    await page.getByRole('button', { name: 'Play Go', exact: true }).click();
    await expect(bar.getByRole('button', { name: 'Pause the music' })).toBeVisible();
    await expect(bar.getByText('0:01')).toBeVisible();
  });

  await checkScreen(page, 'Home with the music bar', async () => {
    await page.getByRole('tab', { name: 'Home' }).click();
    await expect(bar.getByRole('button', { name: 'Pause the music' })).toBeVisible();
  });
  await page.getByRole('tab', { name: 'Music', exact: true }).click();
}

export async function checkLongMusicScreens(page: Page): Promise<void> {
  const bar = findMusicBar(page);
  const sheet = page.getByRole('dialog', { name: 'Now playing' });
  const nextTracks = sheet.getByRole('list', { name: 'Next tracks' }).getByRole('listitem');

  await checkScreen(page, 'Now playing with one next track', async () => {
    await bar.getByRole('button', { name: /^Open Now playing/ }).click();
    await expect(sheet.getByRole('button', { name: 'Track details' })).toBeEnabled();
  });
  await page.keyboard.press('Escape');

  for (let number = 1; number <= 5; number += 1) {
    await writeTaggedSong(page, `Music/next-${number}.flac`, {
      title: `Zz ${number} ${'Song About Every Morning '.repeat(6)}`,
      artist: 'The Very Long Named Orchestra Of The Northern Coast '.repeat(4),
      album: 'averylongalbumnamewithoutanyspaces'.repeat(4),
    });
  }
  await scanAgain(page);

  await checkScreen(page, 'the music bar with a very long title and artist', async () => {
    await page.getByRole('button', { name: /^Play Zebra Song/ }).click();
    await expect(bar.getByText('1:02:05')).toBeVisible();
    await expect(bar.getByRole('button', { name: 'Pause the music' })).toBeVisible();
  });

  await checkScreen(page, 'Now playing with five very long next tracks', async () => {
    await bar.getByRole('button', { name: /^Open Now playing/ }).click();
    await expect(nextTracks).toHaveCount(5);
  });
  await page.keyboard.press('Escape');

  for (let number = 1; number <= 5; number += 1) {
    await deleteMusicEntry(page, `Music/next-${number}.flac`);
  }
  await scanAgain(page);
}

export async function checkMusicDuringRunScreens(page: Page): Promise<void> {
  const tracks = page.getByRole('list', { name: 'Tracks' }).getByRole('listitem');

  await checkScreen(page, 'the Library above the bar of a running routine', async () => {
    const { minimize, runBar } = keptRunControls(page);
    await addRoutine(page, 'Morning routine', [await addTask(page, { title: 'Shower' })]);
    await startRoutine(page, 'Morning routine');
    await minimize.click();
    await page.getByRole('tab', { name: 'Music', exact: true }).click();
    await expect(tracks.first()).toBeVisible();
    await expect(runBar).toBeVisible();
    await expect(findMusicBar(page)).toBeVisible();
  });

  await checkScreen(page, 'the music bar, the bar of the run, and a message', async () => {
    await page.getByRole('tab', { name: 'Playlists' }).click();
    await page.getByRole('button', { name: 'Play Playlist 1', exact: true }).click();
    await expect(page.getByText('This playlist has no tracks.')).toBeVisible();
    await expect(findMusicBar(page)).toBeVisible();
  });
  await page.getByRole('tab', { name: 'Library' }).click();
}

function findMusicBar(page: Page): Locator {
  return page.getByRole('group', { name: 'Music bar' });
}
