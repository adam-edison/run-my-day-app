import { createAccount } from './_fixtures/account';
import { isTextWholeOnOneLine } from './_fixtures/boxes';
import {
  chooseInMenu,
  openLibrary,
  openMusicLibrary,
  openTrackSearch,
  scanMusicFolder,
  shownText,
} from './_fixtures/library';
import {
  holdMusicFiles,
  releaseMusicFiles,
  useMusicFolders,
  writeTaggedSong,
} from './_fixtures/music-folders';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { openSignedInAppWithServiceWorker } from './_fixtures/service-worker';
import { closeSheet, openFilters, openSorts } from './_fixtures/task-view-tools';
import { expect, test } from './_fixtures/test-with-server';

test.describe('library', () => {
  test('opens empty, lists the scanned tracks by title, updates when a scan ends, lists them offline, and is empty again after the folder is removed', async ({
    page,
    context,
  }, testInfo) => {
    await useMusicFolders(page, 'computer');
    await createAccount(page, 'library@example.com');
    const areas = page.getByRole('tablist', { name: 'Areas' });
    const rows = page.getByRole('list', { name: 'Tracks' }).getByRole('listitem');
    await writeTaggedSong(page, 'Music/03_eye-of-the-tiger.flac', { artist: 'Survivor' });
    await writeTaggedSong(page, 'Music/b.flac', {
      title: 'Burning Heart',
      artist: 'Survivor',
      mood: 'energizing',
      lengthInSeconds: 231,
    });

    await areas.getByRole('tab', { name: 'Music' }).click();

    await expect(page.getByText('No tracks yet. Add a music folder and scan it.')).toBeVisible();
    await expect(areas.getByRole('tab', { name: 'Music' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    await savePullRequestScreenshot(page, testInfo, '01-empty-library');
    await page.getByRole('button', { name: 'Open music folders' }).click();
    await expect(page.getByRole('heading', { name: 'Music library' })).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).click();
    await areas.getByRole('tab', { name: 'Progress' }).click();
    await expect(page).toHaveURL('/history');

    await scanMusicFolder(page, '2 tracks');
    await openLibrary(page);

    await expect(rows).toHaveText(['Burning HeartSurvivor', 'Eye Of The TigerSurvivor']);
    await expect(page.getByText('Tracks', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '1 sort' })).toHaveCount(0);

    await writeTaggedSong(page, 'Music/c.flac', { title: 'Calm Water' });
    await openMusicLibrary(page);
    await holdMusicFiles(page);
    await page.getByRole('button', { name: 'Scan', exact: true }).click();
    await expect(page.getByText('0 / 3 files')).toBeVisible();
    await openLibrary(page);
    await expect(rows).toHaveCount(2);
    await releaseMusicFiles(page);

    await expect(rows).toHaveCount(3);
    await expect(rows.nth(1)).toHaveText('Calm Water');

    await openSignedInAppWithServiceWorker(page);
    await page.goto('/library');
    await expect(rows).toHaveCount(3);
    await context.setOffline(true);
    await page.reload();

    await expect(rows).toHaveCount(3);

    await context.setOffline(false);
    await openMusicLibrary(page);
    await page.getByRole('button', { name: 'Remove Music' }).click();
    await expect(shownText(page, 'No tracks yet')).toBeVisible();
    await openLibrary(page);

    await expect(page.getByText('No tracks yet. Add a music folder and scan it.')).toBeVisible();
    await expect(rows).toHaveCount(0);
  });

  test('searches the title, artist, and album but not the genre or mood, filters by missing metadata and by an Or group, and sorts by artist with blanks last', async ({
    page,
  }, testInfo) => {
    await useMusicFolders(page, 'computer');
    await createAccount(page, 'library-find@example.com');
    await writeTaggedSong(page, 'Music/01 - first coffee.flac', {});
    await writeTaggedSong(page, 'Music/b.flac', {
      title: 'Burning Heart',
      artist: 'Survivor',
      mood: 'energizing',
    });
    await writeTaggedSong(page, 'Music/c.flac', {
      title: 'Slow Kettle',
      artist: 'Ada',
      album: 'Morning',
    });
    await writeTaggedSong(page, 'Music/d.flac', {
      title: 'Green Hour',
      genre: 'Jazz',
      mood: 'calm',
    });
    await scanMusicFolder(page, '4 tracks');
    await openLibrary(page);
    const titles = page.getByText(/^(First Coffee|Burning Heart|Slow Kettle|Green Hour)$/);
    const filters = page.getByLabel('Filters', { exact: true });
    const sorts = page.getByLabel('Sorts', { exact: true });
    await expect(titles).toHaveText(['Burning Heart', 'First Coffee', 'Green Hour', 'Slow Kettle']);
    await savePullRequestScreenshot(page, testInfo, '02-tracks-by-title');

    const search = await openTrackSearch(page);
    for (const [text, title] of [
      ['first', 'First Coffee'],
      ['survivor', 'Burning Heart'],
      ['morning', 'Slow Kettle'],
    ] as const) {
      await search.fill(text);
      await expect(titles).toHaveText([title]);
    }
    await savePullRequestScreenshot(page, testInfo, '03-search');
    for (const text of ['jazz', 'calm']) {
      await search.fill(text);
      await expect(page.getByText('No tracks match the search and filters.')).toBeVisible();
    }
    await page.getByRole('button', { name: 'Close search' }).click();
    await expect(titles).toHaveCount(4);
    await expect(page.getByRole('button', { name: 'Search tracks' })).toBeFocused();

    await openFilters(page);
    await filters.getByRole('button', { name: 'Add filter' }).click();
    await chooseInMenu(filters.getByRole('button', { name: /^Field/ }), 'Missing metadata');
    await expect(titles).toHaveCount(4);
    await filters.getByRole('button', { name: 'Artist', exact: true }).click();
    await expect(titles).toHaveText(['First Coffee', 'Green Hour']);
    await filters.getByRole('button', { name: 'Mood', exact: true }).click();
    await expect(titles).toHaveText(['First Coffee', 'Green Hour', 'Slow Kettle']);
    await expect(page.getByText('3 of 4 tracks match')).toBeVisible();
    const condition = filters.getByRole('button', { name: /^Condition/ });
    expect(await isTextWholeOnOneLine(condition)).toBe(true);
    await savePullRequestScreenshot(page, testInfo, '04-missing-metadata');
    await chooseInMenu(condition, 'is none of');
    expect(await isTextWholeOnOneLine(condition)).toBe(true);
    await expect(titles).toHaveText(['Burning Heart']);

    await filters.getByRole('button', { name: 'Add group' }).click();
    await filters.getByLabel('Filter group').getByLabel('Value').fill('kettle');
    await expect(titles).toHaveCount(0);
    await chooseInMenu(filters.getByRole('button', { name: /^And or Or/ }), 'Or');
    await expect(titles).toHaveText(['Burning Heart', 'Slow Kettle']);
    await filters.getByRole('button', { name: 'Clear' }).click();
    await expect(titles).toHaveCount(4);

    await closeSheet(page);
    await openSorts(page);
    await sorts.getByRole('button', { name: 'Add sort' }).click();
    await chooseInMenu(sorts.getByRole('button', { name: /^Sort field/ }), 'Artist');
    const artistOrder = ['Slow Kettle', 'Burning Heart', 'First Coffee', 'Green Hour'];
    await expect(titles).toHaveText(artistOrder);
    await savePullRequestScreenshot(page, testInfo, '05-sorted-by-artist');
    await chooseInMenu(sorts.getByRole('button', { name: /^Direction/ }), 'Descending');
    await expect(titles).toHaveText(['Burning Heart', 'Slow Kettle', 'First Coffee', 'Green Hour']);
    await sorts.getByRole('button', { name: 'Remove sort Artist' }).click();
    await expect(titles).toHaveText(['Burning Heart', 'First Coffee', 'Green Hour', 'Slow Kettle']);
  });
});
