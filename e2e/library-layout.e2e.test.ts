import { createAccount } from './_fixtures/account';
import { isTextWholeOnOneLine } from './_fixtures/boxes';
import { checkBraveScreens } from './_fixtures/brave-layout';
import {
  checkManyChangedTracksScreen,
  checkOneChangedTrackScreen,
  writeChangedSong,
} from './_fixtures/changed-tracks-layout';
import {
  chooseInMenu,
  openLibrary,
  openMusicLibrary,
  openTrackSearch,
  scanMusicFolder,
} from './_fixtures/library';
import {
  allowMusicFolders,
  deleteMusicEntry,
  pickMusicFolder,
  refuseMusicFolder,
  useMusicFolders,
  writeMusicFile,
  writeTaggedSong,
} from './_fixtures/music-folders';
import { checkLibraryListScreens } from './_fixtures/library-lists-layout';
import {
  checkLongMusicScreens,
  checkMissingFileScreen,
  checkMusicDuringRunScreens,
  checkShortMusicScreens,
} from './_fixtures/music-layout';
import { checkMusicSettingScreens } from './_fixtures/music-setting-layout';
import { checkPlayedTrackScreen } from './_fixtures/played-track-layout';
import { checkEmptyPlaylistScreens, checkFullPlaylistScreens } from './_fixtures/playlist-layout';
import { checkEmptyRangeScreen, checkLongRangesScreen } from './_fixtures/range-layout';
import { waitForRequestsLeft } from './_fixtures/request-limit';
import {
  checkClearLibraryScreens,
  checkScanOfManyFolders,
  checkScanScreens,
} from './_fixtures/scan-layout';
import { checkScreen } from './_fixtures/screen-fit';
import { checkSoundScreens } from './_fixtures/sounds-layout';
import { closeSheet, openFilters, openSorts } from './_fixtures/task-view-tools';
import { expect, test } from './_fixtures/test-with-server';
import {
  checkLongTrackScreen,
  checkSortedRowsScreen,
  checkTrackDetailsScreens,
} from './_fixtures/track-details-layout';

test('nothing in the Library, in its filters and sorts, in the playlists, in the sounds, or on the pages for music folders is cut off, overlaps, or lies under a bar', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const longName = 'Workout mixes from the summer of 2019 with every spin class playlist';
  const longAlbum = 'averylongalbumnamewithoutanyspaces'.repeat(4);
  const longFile = `${'averylongfilenamewithoutanyspaces'.repeat(4)}.flac`;
  const rows = page.getByRole('list', { name: 'Tracks' }).getByRole('listitem');
  const pager = page.getByRole('group', { name: 'Track pages' });
  const filters = page.getByLabel('Filters', { exact: true });
  const values = page.getByRole('dialog', { name: 'Album' });
  const sorts = page.getByLabel('Sorts', { exact: true });
  const scan = page.getByRole('button', { name: 'Scan', exact: true });
  await useMusicFolders(page, 'computer');
  await createAccount(page, 'library-layout@example.com');

  await checkScreen(page, 'the Library without tracks', async () => {
    await page.goto('/library');
    await expect(page.getByText('No tracks yet. Add a music folder and scan it.')).toBeVisible();
  });

  await checkScreen(page, 'the Library with one short title', async () => {
    await writeTaggedSong(page, 'Music/a.flac', { title: 'Go', album: 'Dawn' });
    await scanMusicFolder(page, '1 track');
    await openLibrary(page);
    await expect(rows).toHaveText(['Go3:20']);
  });

  await checkShortMusicScreens(page);
  await checkLongTrackScreen(page, longAlbum);
  await checkLongMusicScreens(page);
  await checkTrackDetailsScreens(page);
  await checkPlayedTrackScreen(page, longAlbum);
  await checkSoundScreens(page);
  await waitForRequestsLeft(page, 110);
  await checkLibraryListScreens(page);
  await checkSortedRowsScreen(page);
  await checkEmptyPlaylistScreens(page);
  await checkOneChangedTrackScreen(page);
  await checkFullPlaylistScreens(page);
  await checkMusicSettingScreens(page);

  await checkScreen(page, 'the menu of the Library', async () => {
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await expect(page.getByRole('menuitem', { name: 'Music folders' })).toBeVisible();
  });
  await page.keyboard.press('Escape');

  await checkEmptyRangeScreen(page);

  await checkScreen(page, 'three levels of filters', async () => {
    await openFilters(page);
    await filters.getByRole('button', { name: 'Add group' }).click();
    const outerGroup = filters.getByLabel('Filter group').first();
    await outerGroup.getByRole('button', { name: 'Add group' }).click();
    for (const field of await filters.getByRole('button', { name: /^Field/ }).all()) {
      await chooseInMenu(field, 'Missing metadata');
    }
    const deepestCondition = filters.getByRole('button', { name: /^Condition/ }).last();
    await chooseInMenu(deepestCondition, 'is none of');
    expect(await isTextWholeOnOneLine(deepestCondition)).toBe(true);
  });

  await checkScreen(page, 'the list of values with a short and a very long album', async () => {
    await chooseInMenu(filters.getByRole('button', { name: /^Field/ }).last(), 'Album');
    await filters.getByRole('button', { name: 'Add Album' }).click();
    await values.getByRole('checkbox', { name: 'Dawn' }).click();
    await values.getByRole('checkbox', { name: longAlbum }).click();
    await expect(values.getByRole('checkbox', { checked: true })).toHaveCount(2);
  });

  await checkScreen(page, 'a search without matches in the list of values', async () => {
    await values.getByRole('textbox', { name: 'Search values' }).fill('polka'.repeat(20));
    await expect(values.getByText(/^No value matches/)).toBeVisible();
  });
  await values.getByRole('button', { name: 'Close' }).click();

  await checkScreen(page, 'a short and a very long chosen value in the deepest group', async () => {
    await expect(filters.getByRole('button', { name: longAlbum })).toBeVisible();
    await expect(filters.getByRole('button', { name: 'Dawn' })).toBeVisible();
  });

  await checkLongRangesScreen(page);
  await closeSheet(page);

  await checkScreen(page, 'all eleven sorts', async () => {
    await openSorts(page);
    for (let count = 0; count < 11; count += 1) {
      await sorts.getByRole('button', { name: 'Add sort' }).click();
    }
    await expect(sorts.getByRole('button', { name: 'Add sort' })).toHaveCount(0);
  });
  await closeSheet(page);

  await checkScreen(page, 'the line that counts the filters and the sorts', async () => {
    await expect(page.getByRole('button', { name: '11 sorts' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Clear', exact: true })).toBeVisible();
  });

  await checkScreen(page, 'a search without matches', async () => {
    const search = await openTrackSearch(page);
    await search.fill('polka');
    await expect(page.getByText('No tracks match the search and filters.')).toBeVisible();
  });
  await page.getByRole('button', { name: 'Close search' }).click();
  await page.getByRole('button', { name: 'Clear', exact: true }).click();

  await checkMissingFileScreen(page);
  await writeChangedSong(page);
  await checkScanScreens(page);
  await checkManyChangedTracksScreen(page);
  await checkClearLibraryScreens(page);

  await checkScreen(page, 'the end of the last page of 1,102 tracks', async () => {
    const range = pager.getByText('1,001–1,102 of 1,102');
    await openLibrary(page);
    await chooseInMenu(page.getByRole('button', { name: /^Tracks per page/ }), '500 per page');
    await pager.getByRole('button', { name: 'Next' }).click();
    await pager.getByRole('button', { name: 'Next' }).click();
    await expect(range).toBeAttached();
    expect(await isTextWholeOnOneLine(range)).toBe(true);
  });

  await checkMusicDuringRunScreens(page);

  await checkScreen(page, 'the message about a folder that needs access', async () => {
    await openMusicLibrary(page);
    for (let number = 1; number <= 18; number += 1) {
      const folder = `${number} ${longName}`;
      await writeMusicFile(page, `${folder}/${longFile}`, 'noLength');
      await pickMusicFolder(page, folder);
      await expect(page.getByRole('button', { name: `Remove ${folder}` })).toBeEnabled();
    }
    await writeMusicFile(page, `19 ${longName}/${longFile}`, 'noLength');
    await refuseMusicFolder(page, `1 ${longName}`);
    await pickMusicFolder(page, `19 ${longName}`);
    await expect(page.getByRole('button', { name: 'Allow', exact: true })).toBeVisible();
  });

  await checkScreen(page, '20 folders', async () => {
    await allowMusicFolders(page);
    await page.getByRole('button', { name: 'Allow', exact: true }).click();
    await expect(page.getByRole('alert')).toHaveCount(0);
    await pickMusicFolder(page, `19 ${longName}`);
    await expect(page.getByRole('button', { name: `Remove 19 ${longName}` })).toBeEnabled();
  });

  await checkScanOfManyFolders(page);

  await checkScreen(page, '20 folders, both marks, and the message about the limit', async () => {
    await deleteMusicEntry(page, `1 ${longName}`);
    await refuseMusicFolder(page, `2 ${longName}`);
    await deleteMusicEntry(page, 'Music/go.flac');
    await writeTaggedSong(page, 'Music/go again.flac', { title: 'Go', album: 'Dawn' });
    await scan.click();
    await expect(page.getByText('Not found')).toBeAttached({ timeout: 30_000 });
    await expect(page.getByText('No access')).toBeAttached();
    await expect(page.getByRole('link', { name: '1 playlist track changed' })).toBeAttached();
    await pickMusicFolder(page, null);
    await expect(page.getByRole('alert')).toHaveText('You can add up to 20 music folders.');
  });

  await checkScreen(page, 'the files that were not added', async () => {
    await page.getByRole('link', { name: '17 files not added' }).click();
    await expect(
      page.getByRole('list', { name: 'Files not added' }).getByRole('listitem')
    ).toHaveCount(17);
  });

  await checkBraveScreens(page);
});
