import { chooseFromAccountMenu, createAccount, fillSignIn } from './_fixtures/account';
import { isAbove } from './_fixtures/boxes';
import {
  deleteMusicEntry,
  holdMusicFiles,
  pickMusicFolder,
  refuseMusicFolder,
  releaseMusicFiles,
  useMusicFolders,
  writeMusicFile,
} from './_fixtures/music-folders';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('music folders', () => {
  test('adds a folder, scans it, lists the files not added, keeps all of it after a reload, follows changed files, and removes the folder', async ({
    page,
    context,
  }) => {
    await useMusicFolders(page, 'computer');
    await createAccount(page, 'music-folders@example.com');
    await writeMusicFile(page, 'Music/one.flac', 'song');
    await writeMusicFile(page, 'Music/Rock/two.flac', 'song');
    await writeMusicFile(page, 'Music/Rock/live.flac', 'noLength');
    await writeMusicFile(page, 'Music/broken.m4a', 'broken');
    await writeMusicFile(page, 'Music/notes.txt', 'text');
    await chooseFromAccountMenu(page, 'Settings');
    const musicHeading = page.getByRole('heading', { name: 'Music Library' });
    const dayHeading = page.getByRole('heading', { name: 'Day and time' });
    const scan = page.getByRole('button', { name: 'Scan', exact: true });
    const notAdded = page.getByRole('list', { name: 'Files not added' });

    await expect(page.getByText('No tracks yet')).toBeVisible();
    expect(await isAbove(musicHeading, dayHeading)).toBe(true);
    await expect(scan).toBeDisabled();

    await pickMusicFolder(page, null);

    await expect(page.getByRole('button', { name: 'Add folder' })).toBeEnabled();
    await expect(page.getByRole('alert')).toHaveCount(0);

    await pickMusicFolder(page, 'Music');
    await expect(page.getByRole('button', { name: 'Remove Music' })).toBeVisible();
    await scan.click();

    await expect(page.getByText('2 tracks')).toBeVisible();

    await page.getByRole('link', { name: '2 files not added' }).click();

    await expect(page).toHaveURL('/settings/files-not-added');
    await expect(notAdded.getByRole('listitem')).toHaveText([
      'Music/Rock/live.flacNo length in its tags',
      'Music/broken.m4aIts tags could not be read',
    ]);

    await page.reload();

    await expect(notAdded.getByRole('listitem')).toHaveCount(2);

    await page.getByRole('button', { name: 'Back' }).click();

    await expect(page).toHaveURL('/settings');
    await expect(page.getByText('2 tracks')).toBeVisible();

    await writeMusicFile(page, 'Music/Rock/live.flac', 'song');
    await writeMusicFile(page, 'Music/three.flac', 'song');
    await deleteMusicEntry(page, 'Music/one.flac');
    await context.setOffline(true);
    await scan.click();

    await expect(page.getByText('3 tracks')).toBeVisible();
    await expect(page.getByRole('link', { name: '1 file not added' })).toBeVisible();

    await page.getByRole('button', { name: 'Remove Music' }).click();

    await expect(page.getByText('No tracks yet')).toBeVisible();
    await expect(page.getByRole('link', { name: /not added/ })).toHaveCount(0);
  });

  test('keeps a scan running while the tasks list is open, and leaves the library unchanged when the page reloads during a scan', async ({
    page,
  }) => {
    await useMusicFolders(page, 'computer');
    await createAccount(page, 'music-scan-away@example.com');
    await writeMusicFile(page, 'Music/one.flac', 'song');
    await chooseFromAccountMenu(page, 'Settings');
    await pickMusicFolder(page, 'Music');
    const scan = page.getByRole('button', { name: 'Scan', exact: true });
    await expect(scan).toBeEnabled();
    await holdMusicFiles(page);
    await scan.click();
    await expect(page.getByText('0 / 1 files')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Remove Music' })).toBeDisabled();

    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('tab', { name: 'Tasks' }).click();
    await expect(page).toHaveURL('/tasks');
    await chooseFromAccountMenu(page, 'Settings');

    await expect(page.getByRole('progressbar', { name: 'Scan progress' })).toBeVisible();

    await releaseMusicFiles(page);

    await expect(page.getByText('1 track', { exact: true })).toBeVisible();

    await writeMusicFile(page, 'Music/two.flac', 'song');
    await holdMusicFiles(page);
    await scan.click();
    await expect(page.getByText('0 / 2 files')).toBeVisible();
    await page.reload();

    await expect(page.getByText('1 track', { exact: true })).toBeVisible();
    await expect(scan).toBeEnabled();
  });

  test('refuses the same folder, an inner folder, and an outer folder where the browser cannot compare folders, and accepts another folder of the same name', async ({
    page,
  }) => {
    await useMusicFolders(page, 'android');
    await createAccount(page, 'music-overlap@example.com');
    await writeMusicFile(page, 'Storage/Music/one.flac', 'song');
    await writeMusicFile(page, 'Storage/Music/Rock/two.flac', 'song');
    await writeMusicFile(page, 'Card/Rock/other.flac', 'song');
    await chooseFromAccountMenu(page, 'Settings');
    await pickMusicFolder(page, 'Storage/Music');
    await expect(page.getByRole('button', { name: 'Remove Music' })).toBeVisible();
    const message = page.getByRole('alert');
    const folders = page.getByRole('list', { name: 'Music folders' }).getByRole('listitem');

    await pickMusicFolder(page, 'Storage/Music');
    await expect(message).toHaveText('"Music" is already on your list.');

    await pickMusicFolder(page, 'Storage/Music/Rock');
    await expect(message).toHaveText(
      'This folder is already included, because it is inside "Music".'
    );

    await pickMusicFolder(page, 'Storage');
    await expect(message).toHaveText(
      'This folder contains "Music", which is already on your list. Remove "Music" first.'
    );
    await expect(folders).toHaveCount(1);

    await pickMusicFolder(page, 'Card/Rock');
    await expect(page.getByRole('button', { name: 'Remove Rock' })).toBeVisible();
    await expect(message).toHaveCount(0);
  });

  test('marks a missing folder and a refused folder, keeps their tracks, and scans the third folder', async ({
    page,
  }) => {
    await useMusicFolders(page, 'computer');
    await createAccount(page, 'music-marks@example.com');
    await writeMusicFile(page, 'Card/one.flac', 'song');
    await writeMusicFile(page, 'Private/two.flac', 'song');
    await writeMusicFile(page, 'Calm/three.flac', 'song');
    await chooseFromAccountMenu(page, 'Settings');
    await pickMusicFolder(page, 'Card');
    await expect(page.getByRole('button', { name: 'Remove Card' })).toBeEnabled();
    await pickMusicFolder(page, 'Private');
    await expect(page.getByRole('button', { name: 'Remove Private' })).toBeEnabled();
    await pickMusicFolder(page, 'Calm');
    await expect(page.getByRole('button', { name: 'Remove Calm' })).toBeEnabled();
    await page.getByRole('button', { name: 'Scan', exact: true }).click();
    await expect(page.getByText('3 tracks')).toBeVisible();

    await deleteMusicEntry(page, 'Card');
    await refuseMusicFolder(page, 'Private');
    await writeMusicFile(page, 'Calm/four.flac', 'song');
    await page.getByRole('button', { name: 'Scan', exact: true }).click();

    await expect(page.getByText('4 tracks')).toBeVisible();
    const folders = page.getByRole('list', { name: 'Music folders' }).getByRole('listitem');
    await expect(folders).toHaveText([
      'CardNot foundRemove',
      'PrivateNo accessRemove',
      'CalmRemove',
    ]);
  });

  test('shows a second account no folders after the first account signs out by an expired session', async ({
    page,
    context,
  }) => {
    const second = {
      name: 'Ada',
      email: 'music-second@example.com',
      password: 'a-long-test-password',
    };
    await useMusicFolders(page, 'computer');
    await createAccount(page, second.email);
    await context.clearCookies();
    await page.evaluate(() => localStorage.clear());
    await createAccount(page, 'music-first@example.com');
    await writeMusicFile(page, 'Music/one.flac', 'song');
    await chooseFromAccountMenu(page, 'Settings');
    await pickMusicFolder(page, 'Music');
    await expect(page.getByRole('button', { name: 'Remove Music' })).toBeVisible();
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('tab', { name: 'Tasks' }).click();

    await context.clearCookies();
    const titleField = page.getByLabel('Task title');
    await titleField.fill('Call the bank');
    await titleField.press('Enter');
    await expect(page).toHaveURL('/sign-in');
    await fillSignIn(page, second);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await chooseFromAccountMenu(page, 'Settings');

    await expect(page.getByText('No tracks yet')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Remove Music' })).toHaveCount(0);
  });

  test('says to use Chrome, with no buttons, in a browser without a folder picker', async ({
    page,
  }) => {
    await useMusicFolders(page, 'unsupported');
    await createAccount(page, 'music-unsupported@example.com');

    await chooseFromAccountMenu(page, 'Settings');

    await expect(
      page.getByText("This browser can't read music folders. Use Chrome on Android or a computer.")
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Add folder' })).toHaveCount(0);
  });
});
