import { createAccount } from './_fixtures/account';
import {
  isEachInside,
  isEachInsideWidth,
  isPageInsideScreenWidth,
  isTextWholeOnOneLine,
} from './_fixtures/boxes';
import { chooseInMenu, openLibrary, scanAgain, scanMusicFolder } from './_fixtures/library';
import { useMusicFolders, writeTaggedSong } from './_fixtures/music-folders';
import { laidOut, readPartsLayout } from './_fixtures/parts-layout';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('library fit', () => {
  test('fits one short track, a very long title and artist, three filter levels, and all eleven sorts at phone width', async ({
    page,
  }, testInfo) => {
    await useMusicFolders(page, 'computer');
    await createAccount(page, 'library-fit@example.com');
    await writeTaggedSong(page, 'Music/a.flac', { title: 'Go' });
    await scanMusicFolder(page, '1 track');
    await openLibrary(page);
    const rows = page.getByRole('list', { name: 'Tracks' }).getByRole('listitem');
    const pager = page.getByRole('group', { name: 'Track pages' });
    const filters = page.getByLabel('Filters', { exact: true });
    const sorts = page.getByLabel('Sorts', { exact: true });
    const search = page.getByRole('textbox', { name: 'Search tracks' });
    const filterButton = page.getByRole('button', { name: /^Filter/ });
    const sortButton = page.getByRole('button', { name: /^Sort, / });

    await expect(rows).toHaveText(['Go3:20']);
    const pagerButtons = await pager.getByRole('button').all();
    const tools = [search, filterButton, sortButton];
    const texts = rows.getByText(/./);
    expect(
      await readPartsLayout(page, [...tools, ...(await texts.all()), ...pagerButtons])
    ).toEqual(laidOut);

    await writeTaggedSong(page, 'Music/b.flac', {
      title: 'The Long Song About Every Morning '.repeat(5),
      artist: 'The Very Long Named Orchestra Of The Northern Coast '.repeat(4),
      mood: 'energizing',
    });
    await scanAgain(page);
    await expect(rows).toHaveCount(2);
    expect(await readPartsLayout(page, await texts.all())).toEqual(laidOut);
    await savePullRequestScreenshot(page, testInfo, '08-long-title-and-artist');

    await filterButton.click();
    await filters.getByRole('button', { name: 'Add group' }).click();
    const outerGroup = filters.getByLabel('Filter group').first();
    await outerGroup.getByRole('button', { name: 'Add group' }).click();
    for (const field of await filters.getByRole('button', { name: /^Field/ }).all()) {
      await chooseInMenu(field, 'Missing metadata');
    }
    await filters.getByRole('button', { name: 'Language', exact: true }).last().click();
    expect(await isPageInsideScreenWidth(page)).toBe(true);
    expect(await isEachInside(filters.getByRole('button'), filters)).toBe(true);
    const deepestCondition = filters.getByRole('button', { name: /^Condition/ }).last();
    await chooseInMenu(deepestCondition, 'is none of');
    expect(await isTextWholeOnOneLine(deepestCondition)).toBe(true);
    await savePullRequestScreenshot(page, testInfo, '09-three-filter-levels');

    await sortButton.click();
    for (let count = 1; count < 11; count += 1) {
      await sorts.getByRole('button', { name: 'Add sort' }).click();
    }
    await expect(sorts.getByRole('button', { name: 'Add sort' })).toHaveCount(0);
    expect(await isPageInsideScreenWidth(page)).toBe(true);
    expect(await isEachInsideWidth(sorts.getByRole('button'), sorts)).toBe(true);
    await savePullRequestScreenshot(page, testInfo, '10-eleven-sorts');
  });
});
