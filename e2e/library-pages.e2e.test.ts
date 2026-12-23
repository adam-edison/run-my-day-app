import { chooseFromAccountMenu, createAccount } from './_fixtures/account';
import { bottomEdge } from './_fixtures/layout';
import { chooseInMenu, openLibrary, scanMusicFolder } from './_fixtures/library';
import { useMusicFolders, writeNumberedSongs } from './_fixtures/music-folders';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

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

    await page.getByRole('textbox', { name: 'Search tracks' }).fill('song 4');

    await expect(page.getByText('1,000 of 5,000 tracks')).toBeVisible();
    await expect(pager).toContainText('1–100 of 1,000');

    await page.getByRole('textbox', { name: 'Search tracks' }).fill('song 499');
    await expect(pager).toContainText('1–10 of 10');
    await expect(next).toBeDisabled();
    await page.getByRole('textbox', { name: 'Search tracks' }).fill('');

    await chooseInMenu(perPage, '50 per page');
    await expect(pager).toContainText('1–50 of 5,000');
    await next.click();
    await expect(list.getByText('Song 0051')).toBeInViewport();
    await page.reload();
    await expect(pager).toContainText('1–50 of 5,000');

    await chooseFromAccountMenu(page, 'Settings');

    await expect(perPage).toHaveText('50');
    await perPage.scrollIntoViewIfNeeded();
    await savePullRequestScreenshot(page, testInfo, '07-tracks-per-page-in-settings');
  });
});
