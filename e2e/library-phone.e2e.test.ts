import { createAccount } from './_fixtures/account';
import { isAbove } from './_fixtures/boxes';
import { bottomEdge } from './_fixtures/layout';
import { chooseInMenu, openLibrary, openMusicLibrary, scanMusicFolder } from './_fixtures/library';
import { keptRunControls } from './_fixtures/kept-run';
import { readTrackRowsLook } from './_fixtures/library-layout';
import {
  allowMusicFolders,
  pickMusicFolder,
  refuseMusicFolder,
  useMusicFolders,
  writeMusicFile,
  writeNumberedSongs,
  writeTaggedSong,
} from './_fixtures/music-folders';
import { laidOut, readPartsLayout } from './_fixtures/parts-layout';
import { addRoutine, addTask, startRoutine } from './_fixtures/routine-run';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { countWholeRows } from './_fixtures/task-list-rows';
import { closeSheet, openFilters, openSorts } from './_fixtures/task-view-tools';
import { expect, test } from './_fixtures/test-with-server';

const themes = [
  {
    colorScheme: 'light',
    rows: ['rgb(255, 253, 248)', 'rgb(249, 244, 233)'],
    notice: 'rgb(251, 238, 219)',
  },
  {
    colorScheme: 'dark',
    rows: ['rgb(51, 51, 51)', 'rgb(67, 67, 67)'],
    notice: 'rgb(72, 68, 59)',
  },
] as const;

test.describe('the phone design of the Library', () => {
  test('shows at least 9 striped rows of 50 pixels in both themes, and has only Filter, Sort, and Music folders in the menu', async ({
    page,
  }) => {
    await useMusicFolders(page, 'computer');
    await createAccount(page, 'library-phone-rows@example.com');
    await writeNumberedSongs(page, 'Music', 14);
    await scanMusicFolder(page, '14 tracks');
    await openLibrary(page);
    const list = page.getByRole('list', { name: 'Tracks' });
    const rows = list.getByRole('listitem');
    await expect(rows).toHaveCount(14);

    expect(
      await countWholeRows(list, page.getByRole('tablist', { name: 'Areas' }))
    ).toBeGreaterThanOrEqual(9);
    for (const { colorScheme, rows: colors } of themes) {
      await page.emulateMedia({ colorScheme });
      await expect(rows.first()).toHaveCSS('background-color', colors[0]);
      expect(await readTrackRowsLook(rows)).toEqual({
        heights: [50],
        colors: Array.from({ length: 7 }, () => [...colors]).flat(),
      });
    }

    await page.getByRole('button', { name: 'More', exact: true }).click();
    const menu = page.getByRole('menu', { name: 'More' });
    await expect(menu.getByRole('menuitem')).toHaveText(['Filter', 'Sort', 'Music folders']);
    await menu.getByRole('menuitem', { name: 'Music folders' }).click();
    await expect(page).toHaveURL('/settings/music-library');
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page).toHaveURL('/library');
  });

  test('opens the Sort sheet from "1 sort", and shows every track by title after Clear', async ({
    page,
  }, testInfo) => {
    await useMusicFolders(page, 'computer');
    await createAccount(page, 'library-phone-clear@example.com');
    await writeTaggedSong(page, 'Music/a.flac', { title: 'Burning Heart', artist: 'Survivor' });
    await writeTaggedSong(page, 'Music/b.flac', { title: 'Green Hour' });
    await writeTaggedSong(page, 'Music/c.flac', { title: 'Slow Kettle', artist: 'Ada' });
    await scanMusicFolder(page, '3 tracks');
    await openLibrary(page);
    const rows = page.getByRole('list', { name: 'Tracks' }).getByRole('listitem');
    const clear = page.getByRole('button', { name: 'Clear', exact: true });
    await expect(clear).toHaveCount(0);

    const filters = await openFilters(page);
    await filters.getByRole('button', { name: 'Add filter' }).click();
    await chooseInMenu(filters.getByRole('button', { name: /^Field/ }), 'Missing metadata');
    await filters.getByRole('button', { name: 'Genre', exact: true }).click();
    await expect(page.getByText('3 of 3 tracks match')).toBeVisible();
    await closeSheet(page);
    const sorts = await openSorts(page);
    await sorts.getByRole('button', { name: 'Add sort' }).click();
    await chooseInMenu(sorts.getByRole('button', { name: /^Sort field/ }), 'Artist');
    await chooseInMenu(sorts.getByRole('button', { name: /^Direction/ }), 'Descending');
    await closeSheet(page);

    await expect(rows).toHaveText(['Burning HeartSurvivor', 'Slow KettleAda', 'Green Hour']);
    const parts = [
      page.getByRole('button', { name: '1 filter' }),
      page.getByRole('button', { name: '1 sort' }),
      clear,
    ];
    expect(await readPartsLayout(page, parts)).toEqual(laidOut);
    await savePullRequestScreenshot(page, testInfo, '11-one-filter-and-one-sort');
    await page.getByRole('button', { name: '1 sort' }).click();
    await expect(page.getByRole('dialog', { name: 'Sort' })).toBeVisible();
    await closeSheet(page);

    await clear.click();

    await expect(rows).toHaveText(['Burning HeartSurvivor', 'Green Hour', 'Slow KettleAda']);
    await expect(clear).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'More', exact: true })).toBeFocused();
  });

  test('keeps the message about a listed folder when Allow is refused, and takes it away when the access is allowed', async ({
    page,
  }, testInfo) => {
    await useMusicFolders(page, 'computer');
    await createAccount(page, 'library-phone-allow@example.com');
    await writeMusicFile(page, 'Old phone/one.flac', 'song');
    await writeMusicFile(page, 'Music/two.flac', 'song');
    await openMusicLibrary(page);
    await pickMusicFolder(page, 'Old phone');
    await expect(page.getByRole('button', { name: 'Remove Old phone' })).toBeEnabled();
    await refuseMusicFolder(page, 'Old phone');
    await pickMusicFolder(page, 'Music');
    const message = page.getByRole('alert');
    const allow = page.getByRole('button', { name: 'Allow', exact: true });
    const add = page.getByRole('button', { name: 'Add folder' });
    const text = 'Allow access to "Old phone" to add another folder.';

    await expect(message).toHaveText(text);
    expect(await isAbove(message, page.getByRole('list', { name: 'Music folders' }))).toBe(true);
    for (const { colorScheme, notice } of themes) {
      await page.emulateMedia({ colorScheme });
      await expect(message.locator('..')).toHaveCSS('background-color', notice);
    }
    await page.emulateMedia({ colorScheme: 'light' });
    await savePullRequestScreenshot(page, testInfo, '12-allow-access-to-a-listed-folder');
    await allow.click();
    await expect(add).toBeEnabled();
    await expect(message).toHaveText(text);

    await allowMusicFolders(page);
    await allow.click();

    await expect(message).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Remove Music' })).toHaveCount(0);
    await pickMusicFolder(page, 'Music');
    await expect(page.getByRole('button', { name: 'Remove Music' })).toBeVisible();
  });

  test('shows Previous and Next in full above the bar of a running routine', async ({ page }) => {
    await useMusicFolders(page, 'computer');
    await createAccount(page, 'library-phone-run@example.com');
    const shower = await addTask(page, { title: 'Shower' });
    await addRoutine(page, 'Morning routine', [shower]);
    await writeNumberedSongs(page, 'Music', 14);
    await scanMusicFolder(page, '14 tracks');
    await startRoutine(page, 'Morning routine');
    const { minimize, runBar } = keptRunControls(page);
    await minimize.click();
    await page.getByRole('tab', { name: 'Music', exact: true }).click();
    await expect(page.getByText('Song 0001')).toBeVisible();

    await page.mouse.move(200, 300);
    await page.mouse.wheel(0, 5000);

    const runBarTop = (await runBar.boundingBox())?.y ?? 0;
    for (const name of ['Previous', 'Next']) {
      const button = page.getByRole('button', { name, exact: true });
      await expect.poll(() => bottomEdge(button)).toBeLessThanOrEqual(runBarTop);
    }
  });
});

test.describe('the Library without its device database', () => {
  test.use({ serviceWorkers: 'block' });

  test('shows Try again on both pages when the device database cannot be read', async ({
    page,
  }) => {
    await useMusicFolders(page, 'computer');
    await createAccount(page, 'library-phone-failed@example.com');
    await page.route('**/*.wasm', route => route.abort());

    await page.goto('/library');
    await expect(page.getByText('Your tracks could not be loaded.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();

    await page.goto('/settings/music-library');
    await expect(page.getByText('Your music folders could not be loaded.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  });
});
