import { chooseFromAccountMenu, createAccount, fillSignIn } from './_fixtures/account';
import { chooseInMenu, openLibrary, scanMusicFolder } from './_fixtures/library';
import { useMusicFolders, writeNumberedSongs, writeTaggedSong } from './_fixtures/music-folders';
import { closeSheet, tabToClose } from './_fixtures/task-view-tools';
import { expect, test } from './_fixtures/test-with-server';
import { addTask } from './_fixtures/tasks';

test.use({ hasTouch: true });

test.describe('library flows', () => {
  test('searches, filters, sorts, and turns the page with the keyboard alone', async ({ page }) => {
    await useMusicFolders(page, 'computer');
    await createAccount(page, 'library-keyboard@example.com');
    await writeNumberedSongs(page, 'Music', 101);
    await scanMusicFolder(page, '101 tracks');
    await openLibrary(page);
    const search = page.getByRole('textbox', { name: 'Search tracks' });
    const more = page.getByRole('button', { name: 'More', exact: true });
    const filters = page.getByLabel('Filters', { exact: true });
    const pager = page.getByRole('group', { name: 'Track pages' });
    await expect(pager).toContainText('1–100 of 101');

    await page.getByRole('button', { name: 'Search tracks' }).focus();
    await page.keyboard.press('Enter');
    await expect(search).toBeFocused();
    await page.keyboard.type('0101');
    await expect(pager).toContainText('1–1 of 1');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Search tracks' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(more).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: /^Filter/ })).toBeFocused();
    await page.keyboard.press('Enter');
    await tabToClose(page, 'Filter');
    await filters.getByRole('button', { name: 'Add filter' }).focus();
    await page.keyboard.press('Enter');
    await filters.getByLabel('Value').focus();
    await page.keyboard.type('song 000');
    await expect(pager).toContainText('1–9 of 9');
    await filters.getByRole('button', { name: 'Clear' }).focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await expect(filters).toBeHidden();
    await more.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: /^Filter/ })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menuitem', { name: /^Sort/ })).toBeFocused();
    await page.keyboard.press('Enter');
    await tabToClose(page, 'Sort');
    await page.getByRole('button', { name: 'Add sort' }).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Direction, Ascending' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Ascending' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.getByText('Song 0101')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Direction, Descending' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByLabel('Sorts', { exact: true })).toBeHidden();
    await pager.getByRole('button', { name: 'Next' }).focus();
    await page.keyboard.press('Enter');

    await expect(pager).toContainText('101–101 of 101');
    await expect(page.getByText('Song 0001')).toBeVisible();
  });

  test('chooses missing metadata by touch, keeps two tracks with one title, and keeps the filter after Settings and Back', async ({
    page,
  }) => {
    await useMusicFolders(page, 'computer');
    await createAccount(page, 'library-touch@example.com');
    await writeTaggedSong(page, 'Music/a.flac', { title: 'Same Song', artist: 'Ada' });
    await writeTaggedSong(page, 'Music/b.flac', { title: 'Same Song', artist: 'Zoe' });
    await writeTaggedSong(page, 'Music/c.flac', { title: 'No Artist' });
    await scanMusicFolder(page, '3 tracks');
    await openLibrary(page);
    const rows = page.getByText(/^(Same Song|No Artist)$/);
    const filters = page.getByLabel('Filters', { exact: true });
    await expect(rows).toHaveText(['No Artist', 'Same Song', 'Same Song']);

    await page.getByRole('button', { name: 'More', exact: true }).tap();
    await page.getByRole('menuitem', { name: /^Filter/ }).tap();
    await filters.getByRole('button', { name: 'Add filter' }).tap();
    await filters.getByRole('button', { name: 'Field, Title' }).tap();
    await page.getByRole('menuitem', { name: 'Missing metadata' }).tap();
    await filters.getByRole('button', { name: 'Artist', exact: true }).tap();

    await expect(rows).toHaveText(['No Artist']);

    await chooseInMenu(filters.getByRole('button', { name: /^Condition/ }), 'is none of');
    await expect(rows).toHaveText(['Same Song', 'Same Song']);
    await closeSheet(page);
    await chooseFromAccountMenu(page, 'Settings');
    await expect(page).toHaveURL('/settings');
    await page.goBack();

    await expect(page).toHaveURL('/library');
    await expect(rows).toHaveText(['Same Song', 'Same Song']);

    await page.goForward();
    await expect(page).toHaveURL('/settings');
  });

  test('shows a second account an empty Library after the session of the first account expires', async ({
    page,
    context,
  }) => {
    const second = {
      name: 'Ada',
      email: 'library-second@example.com',
      password: 'a-long-test-password',
    };
    await useMusicFolders(page, 'computer');
    await createAccount(page, second.email);
    await context.clearCookies();
    await page.evaluate(() => localStorage.clear());
    await createAccount(page, 'library-first@example.com');
    await writeTaggedSong(page, 'Music/a.flac', { title: 'Private Song' });
    await scanMusicFolder(page, '1 track');
    await openLibrary(page);
    await expect(page.getByText('Private Song')).toBeVisible();

    await page.getByRole('tab', { name: 'Plan', exact: true }).click();
    await context.clearCookies();
    await addTask(page, 'Call the bank');
    await expect(page).toHaveURL('/sign-in');
    await fillSignIn(page, second);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.getByRole('tab', { name: 'Music', exact: true }).click();

    await expect(page.getByText('No tracks yet. Add a music folder and scan it.')).toBeVisible();
    await expect(page.getByText('Private Song')).toHaveCount(0);
  });
});
