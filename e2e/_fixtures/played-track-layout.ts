import { expect, type Page } from '@playwright/test';
import type { PlayedTrack } from '@run-my-day/core/track-play';

import { checkScreen } from './screen-fit';

const COPY_ADDRESS = '**/rpc/deviceSync/readCopy';

export async function checkPlayedTrackScreen(page: Page, album: string): Promise<void> {
  const tracks = page.getByRole('list', { name: 'Tracks' }).getByRole('listitem');
  const details = page.getByRole('dialog', { name: 'Track details' });
  const track = {
    title: 'Zebra Song About Every Morning '.repeat(5).trim(),
    artist: 'The Very Long Named Orchestra Of The Northern Coast '.repeat(4).trim(),
    album,
    lengthInSeconds: 3725,
    fileName: 'b.flac',
  };
  await reloadWithPlays(page, [
    { track, playCount: 12_345, lastPlayedAt: '2019-09-28T17:00:00.000Z' },
  ]);

  await checkScreen(page, 'the details of a track with very long tags and many plays', async () => {
    await tracks
      .last()
      .getByText(/^Zebra Song/)
      .click({ button: 'right' });
    await expect(details.getByRole('group', { name: 'Plays' })).toHaveText('Plays12,345');
    await expect(details.getByRole('group', { name: 'Last played' })).toHaveText(
      'Last playedSep 28 2019'
    );
  });
  await page.unroute(COPY_ADDRESS);
  await page.keyboard.press('Escape');
  await expect(details).toBeHidden();
}

async function reloadWithPlays(page: Page, playedTracks: PlayedTrack[]): Promise<void> {
  await page.route(COPY_ADDRESS, async route => {
    const response = await route.fetch();
    const body = await response.json();
    await route.fulfill({ response, json: { ...body, json: { ...body.json, playedTracks } } });
  });
  const copy = page.waitForResponse(COPY_ADDRESS);
  await page.reload();
  await copy;
}
