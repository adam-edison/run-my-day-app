import { expect, type Page } from '@playwright/test';

import { isTextWholeOnOneLine } from './boxes';
import { scanAgain } from './library';
import { writeTaggedSong } from './music-folders';
import { checkScreen } from './screen-fit';
import { closeSheet, openSorts } from './task-view-tools';

export async function checkLongTrackScreen(page: Page, album: string): Promise<void> {
  const tracks = page.getByRole('list', { name: 'Tracks' }).getByRole('listitem');

  await checkScreen(page, 'a very long title and artist', async () => {
    await writeTaggedSong(page, 'Music/b.flac', {
      title: 'Zebra Song About Every Morning '.repeat(5),
      artist: 'The Very Long Named Orchestra Of The Northern Coast '.repeat(4),
      album,
      albumartist: 'The Very Long Named Orchestra Of The Northern Coast '.repeat(4),
      discnumber: '12',
      tracknumber: '128',
      genre: 'Progressive electronic dance music '.repeat(3),
      bpm: '128',
      lengthInSeconds: 3725,
    });
    await scanAgain(page);
    await expect(tracks).toHaveCount(2);
    expect(await isTextWholeOnOneLine(tracks.last().getByText('1:02:05'))).toBe(true);
  });
}

export async function checkTrackDetailsScreens(page: Page): Promise<void> {
  const tracks = page.getByRole('list', { name: 'Tracks' }).getByRole('listitem');
  const details = page.getByRole('dialog', { name: 'Track details' });

  await checkScreen(page, 'the details of a track with few tags', async () => {
    await tracks.first().getByText('Go', { exact: true }).click();
    await expect(details.getByRole('group', { name: 'BPM' })).toHaveText('BPMNone');
    await expect(details.getByRole('group', { name: 'Plays' })).toHaveText('Plays0');
  });
  await page.keyboard.press('Escape');
  await expect(details).toBeHidden();

  await checkScreen(page, 'the details of a track with very long tags', async () => {
    await tracks
      .last()
      .getByText(/^Zebra Song/)
      .click({ button: 'right' });
    await expect(details.getByRole('group', { name: 'BPM' })).toHaveText('BPM128');
  });
  await page.keyboard.press('Escape');
  await expect(details).toBeHidden();
}

export async function checkSortedRowsScreen(page: Page): Promise<void> {
  const tracks = page.getByRole('list', { name: 'Tracks' }).getByRole('listitem');
  const sorts = page.getByLabel('Sorts', { exact: true });

  await checkScreen(page, 'rows that also show a short and a very long value', async () => {
    await openSorts(page);
    for (let count = 0; count < 7; count += 1) {
      await sorts.getByRole('button', { name: 'Add sort' }).click();
    }
    await closeSheet(page);
    await expect(tracks.first()).toHaveText('GoDawn3:20');
    await expect(tracks.last()).toHaveText(/· 128 BPM1:02:05$/);
  });
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
}
