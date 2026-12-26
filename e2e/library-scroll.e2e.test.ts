import { createAccount } from './_fixtures/account';
import { openLibrary, openTrackSearch, scanMusicFolder } from './_fixtures/library';
import { useMusicFolders, writeNumberedSongs } from './_fixtures/music-folders';
import { closeSheet, openSorts } from './_fixtures/task-view-tools';
import { expect, test } from './_fixtures/test-with-server';

test.describe('the scroll place of the Library', () => {
  test('starts the first page at its top again after a sort, a search, and Clear', async ({
    page,
  }) => {
    await useMusicFolders(page, 'computer');
    await createAccount(page, 'library-scroll@example.com');
    await writeNumberedSongs(page, 'Music', 60);
    await scanMusicFolder(page, '60 tracks');
    await openLibrary(page);
    const first = page.getByText('Song 0001', { exact: true });
    const last = page.getByText('Song 0060', { exact: true });
    await expect(first).toBeInViewport();
    await page.mouse.move(200, 300);

    await page.mouse.wheel(0, 5000);
    await expect(last).toBeInViewport();
    const sorts = await openSorts(page);
    await sorts.getByRole('button', { name: 'Add sort' }).click();
    await closeSheet(page);
    await expect(first).toBeInViewport();

    await page.mouse.move(200, 300);
    await page.mouse.wheel(0, 5000);
    await expect(last).toBeInViewport();
    await page.getByRole('button', { name: 'Clear', exact: true }).click();
    await expect(first).toBeInViewport();

    await page.mouse.move(200, 300);
    await page.mouse.wheel(0, 5000);
    await expect(last).toBeInViewport();
    const search = await openTrackSearch(page);
    await search.fill('song');
    await expect(first).toBeInViewport();
  });
});
