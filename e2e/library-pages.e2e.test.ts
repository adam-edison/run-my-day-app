import { createAccount } from './_fixtures/account';
import { isPageInsideScreenWidth, isTextWholeOnOneLine, readBox } from './_fixtures/boxes';
import { bottomEdge } from './_fixtures/layout';
import {
  chooseInMenu,
  openLibrary,
  openMusicLibrary,
  openTrackSearch,
  scanMusicFolder,
  shownText,
} from './_fixtures/library';
import {
  pickMusicFolder,
  useMusicFolders,
  writeNumberedSongs,
  writeTaggedSong,
} from './_fixtures/music-folders';
import { laidOut, readPartsLayout } from './_fixtures/parts-layout';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { expect, test } from './_fixtures/test-with-server';

test.describe('library pages', () => {
  test('pages through 5,000 tracks, returns to the first page after a search, and keeps 50 tracks per page after a reload', async ({
    page,
  }, testInfo) => {
    test.setTimeout(120_000);
    await useMusicFolders(page, 'computer');
    await createAccount(page, 'library-pages@example.com');
    await writeNumberedSongs(page, 'Music', 5000);
    await scanMusicFolder(page, '5,000 tracks');
    await openLibrary(page);
    const list = page.getByRole('list', { name: 'Tracks' });
    const pager = page.getByRole('group', { name: 'Track pages' });
    const next = pager.getByRole('button', { name: 'Next' });
    const previous = pager.getByRole('button', { name: 'Previous' });
    const perPage = page.getByRole('button', { name: /^Tracks per page/ });
    await expect(list.getByText('Song 0001')).toBeVisible();

    await pager.scrollIntoViewIfNeeded();

    await expect(pager).toContainText('1–100 of 5,000');
    await expect(previous).toBeDisabled();
    await page.mouse.move(200, 300);
    await page.mouse.wheel(0, 10_000);
    const areas = page.getByRole('tablist', { name: 'Areas' });
    await expect(areas).toBeVisible();
    const barTop = (await areas.boundingBox())?.y ?? 0;
    expect(await bottomEdge(next)).toBeLessThanOrEqual(barTop);
    await savePullRequestScreenshot(page, testInfo, '06-end-of-the-first-page');

    await next.click();

    await expect(list.getByText('Song 0101')).toBeInViewport();
    await next.click();
    await expect(list.getByText('Song 0201')).toBeInViewport();

    const search = await openTrackSearch(page);
    await search.fill('song 4');

    await expect(pager).toContainText('1–100 of 1,000');

    await search.fill('song 499');
    await expect(pager).toContainText('1–10 of 10');
    await expect(next).toBeDisabled();
    await page.getByRole('button', { name: 'Close search' }).click();

    await chooseInMenu(perPage, '50 per page');
    await expect(pager).toContainText('1–50 of 5,000');
    await next.click();
    await expect(list.getByText('Song 0051')).toBeInViewport();
    await page.reload();
    await expect(pager).toContainText('1–50 of 5,000');

    await openMusicLibrary(page);

    await expect(perPage).toHaveAccessibleName('Tracks per page, 50');
    await savePullRequestScreenshot(page, testInfo, '07-tracks-per-page-in-settings');

    await chooseInMenu(perPage, '200 per page');
    await openLibrary(page);
    await expect(pager).toContainText('1–200 of 5,000');
  });

  test('fits the pages of 12,000 tracks with 500 per page, and a long title and artist, at the end of the list', async ({
    page,
  }, testInfo) => {
    test.setTimeout(120_000);
    await useMusicFolders(page, 'computer');
    await createAccount(page, 'library-phone-many@example.com');
    await writeNumberedSongs(page, 'Music', 11_999);
    await writeTaggedSong(page, 'Music/z.flac', {
      title: 'Zebra Song About Every Morning '.repeat(5),
      artist: 'The Very Long Named Orchestra Of The Northern Coast '.repeat(4),
    });
    await openMusicLibrary(page);
    await pickMusicFolder(page, 'Music');
    await page.getByRole('button', { name: 'Scan', exact: true }).click();
    const timeLeft = page.getByText(/min left$/);
    await expect(timeLeft).toBeVisible({ timeout: 30_000 });
    const progress = page.getByRole('progressbar', { name: 'Scan progress' });
    expect(await readPartsLayout(page, [progress, timeLeft])).toEqual(laidOut);
    expect((await readBox(progress)).width).toBeGreaterThanOrEqual(48);
    await savePullRequestScreenshot(page, testInfo, '14-scan-with-its-time-left');
    await expect(shownText(page, '12,000 tracks')).toBeVisible({ timeout: 60_000 });
    await openLibrary(page);
    const pager = page.getByRole('group', { name: 'Track pages' });
    const rows = page.getByRole('list', { name: 'Tracks' }).getByRole('listitem');
    await chooseInMenu(page.getByRole('button', { name: /^Tracks per page/ }), '500 per page');
    await page.mouse.move(200, 300);

    for (let pageNumber = 1; pageNumber < 24; pageNumber += 1) {
      await pager.getByRole('button', { name: 'Next' }).click();
    }
    await expect(pager).toContainText('11,501–12,000 of 12,000');
    await page.mouse.wheel(0, 50_000);

    await expect(rows.last()).toContainText('Zebra Song');
    await expect(rows.last()).toBeInViewport({ ratio: 1 });
    await expect(pager).toBeInViewport({ ratio: 1 });
    const buttons = await pager.getByRole('button').all();
    const range = pager.getByText('11,501–12,000 of 12,000');
    expect(await readPartsLayout(page, [...buttons, range], pager)).toEqual(laidOut);
    expect(await isTextWholeOnOneLine(range)).toBe(true);
    expect(await isPageInsideScreenWidth(page)).toBe(true);
    await savePullRequestScreenshot(page, testInfo, '13-last-page-of-12000-tracks');
  });
});
