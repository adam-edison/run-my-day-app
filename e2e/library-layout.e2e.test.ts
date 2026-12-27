import { createAccount } from './_fixtures/account';
import { isTextWholeOnOneLine } from './_fixtures/boxes';
import { keptRunControls } from './_fixtures/kept-run';
import {
  chooseInMenu,
  openLibrary,
  openMusicLibrary,
  openTrackSearch,
  scanAgain,
  scanMusicFolder,
  shownText,
} from './_fixtures/library';
import {
  allowMusicFolders,
  deleteMusicEntry,
  holdMusicFiles,
  pickMusicFolder,
  refuseMusicFolder,
  releaseMusicFiles,
  useMusicFolders,
  writeMusicFile,
  writeNumberedSongs,
  writeTaggedSong,
} from './_fixtures/music-folders';
import { checkEmptyPlaylistScreens, checkFullPlaylistScreens } from './_fixtures/playlist-layout';
import { addRoutine, addTask, startRoutine } from './_fixtures/routine-run';
import { checkEmptyRangeScreen, checkLongRangesScreen } from './_fixtures/range-layout';
import { checkScreen } from './_fixtures/screen-fit';
import { closeSheet, openFilters, openSorts } from './_fixtures/task-view-tools';
import { expect, test } from './_fixtures/test-with-server';

test('nothing in the Library, in its filters and sorts, in the playlists, or on the pages for music folders is cut off, overlaps, or lies under a bar', async ({
  page,
}) => {
  test.setTimeout(120_000);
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

  await checkScreen(page, 'a very long title and artist', async () => {
    await writeTaggedSong(page, 'Music/b.flac', {
      title: 'Zebra Song About Every Morning '.repeat(5),
      artist: 'The Very Long Named Orchestra Of The Northern Coast '.repeat(4),
      album: longAlbum,
      lengthInSeconds: 3725,
    });
    await scanAgain(page);
    await expect(rows).toHaveCount(2);
    expect(await isTextWholeOnOneLine(rows.last().getByText('1:02:05'))).toBe(true);
  });

  await checkEmptyPlaylistScreens(page);
  await checkFullPlaylistScreens(page);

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

  await checkScreen(page, 'a scan with its time left', async () => {
    await writeNumberedSongs(page, 'Music', 1100);
    await openMusicLibrary(page);
    await holdMusicFiles(page);
    await scan.click();
    await expect(page.getByText('0 / 1,102 files')).toBeVisible();
    await page.waitForTimeout(1100);
    await releaseMusicFiles(page);
    await expect(page.getByText(/min left$/)).toBeVisible();
    await holdMusicFiles(page);
  });
  await releaseMusicFiles(page);
  await expect(shownText(page, '1,102 tracks')).toBeVisible({ timeout: 30_000 });

  await checkScreen(page, 'the end of the last page of 1,102 tracks', async () => {
    const range = pager.getByText('1,001–1,102 of 1,102');
    await openLibrary(page);
    await chooseInMenu(page.getByRole('button', { name: /^Tracks per page/ }), '500 per page');
    await pager.getByRole('button', { name: 'Next' }).click();
    await pager.getByRole('button', { name: 'Next' }).click();
    await expect(range).toBeAttached();
    expect(await isTextWholeOnOneLine(range)).toBe(true);
  });

  await checkScreen(page, 'the Library above the bar of a running routine', async () => {
    const { minimize, runBar } = keptRunControls(page);
    await addRoutine(page, 'Morning routine', [await addTask(page, { title: 'Shower' })]);
    await startRoutine(page, 'Morning routine');
    await minimize.click();
    await page.getByRole('tab', { name: 'Music', exact: true }).click();
    await expect(rows.first()).toBeVisible();
    await expect(runBar).toBeVisible();
  });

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

  await checkScreen(page, '20 folders, both marks, and the message about the limit', async () => {
    await allowMusicFolders(page);
    await page.getByRole('button', { name: 'Allow', exact: true }).click();
    await expect(page.getByRole('alert')).toHaveCount(0);
    await pickMusicFolder(page, `19 ${longName}`);
    await expect(page.getByRole('button', { name: `Remove 19 ${longName}` })).toBeEnabled();
    await deleteMusicEntry(page, `1 ${longName}`);
    await refuseMusicFolder(page, `2 ${longName}`);
    await scan.click();
    await expect(page.getByText('Not found')).toBeAttached({ timeout: 30_000 });
    await expect(page.getByText('No access')).toBeAttached();
    await pickMusicFolder(page, null);
    await expect(page.getByRole('alert')).toHaveText('You can add up to 20 music folders.');
  });

  await checkScreen(page, 'the files that were not added', async () => {
    await page.getByRole('link', { name: '17 files not added' }).click();
    await expect(
      page.getByRole('list', { name: 'Files not added' }).getByRole('listitem')
    ).toHaveCount(17);
  });

  await checkScreen(page, 'the notice for Brave', async () => {
    await useMusicFolders(page, 'brave');
    await page.goto('/settings/music-library');
    await expect(page.getByRole('link', { name: 'Show me how' })).toBeVisible();
  });

  await checkScreen(page, 'the instructions for Brave', async () => {
    await page.goto('/brave-music-folders');
    await expect(page.getByRole('heading', { name: 'Music folders in Brave' })).toBeVisible();
    await expect(page.getByRole('listitem')).toHaveCount(4);
  });
});
