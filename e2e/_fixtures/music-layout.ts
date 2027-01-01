import { expect, type Locator, type Page } from '@playwright/test';

import { keptRunControls } from './kept-run';
import { addRoutine, addTask, startRoutine } from './routine-run';
import { deleteMusicEntry } from './music-folders';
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
  const details = page.getByRole('dialog', { name: 'Track details' });

  await checkScreen(page, 'the music bar with a very long title and artist', async () => {
    await page.getByRole('button', { name: /^Play Zebra Song/ }).click();
    await expect(bar.getByText('1:02:05')).toBeVisible();
    await expect(bar.getByRole('button', { name: 'Pause the music' })).toBeVisible();
  });

  await checkScreen(page, 'the details of a very long track from the music bar', async () => {
    await bar.getByRole('button', { name: /^Open Track details, Zebra Song/ }).click();
    await expect(details.getByRole('group', { name: 'Length' })).toHaveText('Length1:02:05');
  });
  await page.keyboard.press('Escape');
  await expect(details).toBeHidden();
}

export async function checkMissingFileScreen(page: Page): Promise<void> {
  const tracks = page.getByRole('list', { name: 'Tracks' });

  await checkScreen(page, 'the Library with a very long track without its file', async () => {
    await deleteMusicEntry(page, 'Music/b.flac');
    await page.getByRole('button', { name: /^Play Zebra Song/ }).click();
    await expect(tracks.getByRole('img', { name: 'File missing' })).toHaveCount(1);
    await expect(page.getByText(/can't play, because its file/)).toBeVisible();
  });
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'Play Go', exact: true }).click();
  await findMusicBar(page).getByRole('button', { name: 'Pause the music' }).click();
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
    const message = page.getByText(
      "You can't play music from the library while a routine is running."
    );
    await expect(message.filter({ visible: true })).toHaveCount(1);
    await expect(findMusicBar(page)).toBeVisible();
  });
  await page.getByRole('tab', { name: 'Library' }).click();
}

function findMusicBar(page: Page): Locator {
  return page.getByRole('group', { name: 'Music bar' });
}
