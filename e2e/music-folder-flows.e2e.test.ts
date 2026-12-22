import { chooseFromAccountMenu, createAccount, fillSignIn } from './_fixtures/account';
import {
  chooseNextMusicFolder,
  pickMusicFolder,
  useMusicFolders,
  writeMusicFile,
} from './_fixtures/music-folders';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('music folder flows', () => {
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

  test('adds, scans, opens the files not added, and removes a folder with the keyboard alone', async ({
    page,
  }) => {
    await useMusicFolders(page, 'computer');
    await createAccount(page, 'music-keyboard@example.com');
    await writeMusicFile(page, 'Music/one.flac', 'song');
    await writeMusicFile(page, 'Music/live.flac', 'noLength');
    await chooseFromAccountMenu(page, 'Settings');
    await chooseNextMusicFolder(page, 'Music');
    const remove = page.getByRole('button', { name: 'Remove Music' });
    const add = page.getByRole('button', { name: 'Add folder' });
    const scan = page.getByRole('button', { name: 'Scan', exact: true });
    const notAdded = page.getByRole('link', { name: '1 file not added' });

    await add.focus();
    await page.keyboard.press('Enter');
    await expect(remove).toBeEnabled();
    await remove.focus();
    await page.keyboard.press('Tab');
    await expect(add).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(scan).toBeFocused();
    await page.keyboard.press('Space');
    await expect(page.getByText('1 track', { exact: true })).toBeVisible();
    await scan.focus();
    await page.keyboard.press('Tab');
    await expect(notAdded).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByText('No length in its tags')).toBeVisible();
    await page.goBack();
    await remove.focus();
    await page.keyboard.press('Enter');

    await expect(page.getByText('No tracks yet')).toBeVisible();
    await expect(remove).toHaveCount(0);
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
