import { chooseFromAccountMenu, createAccount } from './_fixtures/account';
import { hasNoOverlaps, isEachInsideWidth, isPageInsideScreenWidth } from './_fixtures/boxes';
import {
  deleteMusicEntry,
  pickMusicFolder,
  refuseMusicFolder,
  useMusicFolders,
  writeMusicFile,
} from './_fixtures/music-folders';
import { saveThemeScreenshots } from './_fixtures/screenshots';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('music folders on a phone screen', () => {
  test('fits one short folder name', async ({ page }, testInfo) => {
    await useMusicFolders(page, 'computer');
    await createAccount(page, 'music-short@example.com');
    await writeMusicFile(page, 'M/one.flac', 'song');
    await chooseFromAccountMenu(page, 'Settings');
    await pickMusicFolder(page, 'M');
    await page.getByRole('button', { name: 'Scan', exact: true }).click();
    await expect(page.getByText('1 track', { exact: true })).toBeVisible();
    const section = page.getByRole('region', { name: 'Music Library' });

    expect(await isPageInsideScreenWidth(page)).toBe(true);
    expect(await isEachInsideWidth(section.getByRole('button'), section)).toBe(true);
    await saveThemeScreenshots(page, testInfo, 'music-one-folder');
  });

  test('fits 20 long folder names with both marks, the limit message, and a long path of a file not added', async ({
    page,
  }, testInfo) => {
    test.setTimeout(120_000);
    const longName = 'Workout mixes from the summer of 2019 with every spin class playlist';
    const longPath = `${'averylongfilenamewithoutanyspaces'.repeat(4)}.flac`;
    await useMusicFolders(page, 'computer');
    await createAccount(page, 'music-long@example.com');
    await chooseFromAccountMenu(page, 'Settings');
    for (let number = 1; number <= 20; number += 1) {
      const folder = `${number} ${longName}`;
      await writeMusicFile(page, `${folder}/${number}-${longPath}`, 'noLength');
      await pickMusicFolder(page, folder);
      await expect(page.getByRole('button', { name: `Remove ${folder}` })).toBeEnabled();
    }
    await deleteMusicEntry(page, `1 ${longName}`);
    await refuseMusicFolder(page, `2 ${longName}`);
    await page.getByRole('button', { name: 'Scan', exact: true }).click();
    await expect(page.getByRole('link', { name: '18 files not added' })).toBeVisible();
    await expect(page.getByText('Not found')).toBeVisible();
    await expect(page.getByText('No access')).toBeVisible();

    await pickMusicFolder(page, null);

    const section = page.getByRole('region', { name: 'Music Library' });
    const rows = section.getByRole('listitem');
    await expect(section.getByRole('alert')).toHaveText('You can add up to 20 music folders.');
    await expect(rows).toHaveCount(20);
    expect(await isPageInsideScreenWidth(page)).toBe(true);
    expect(await isEachInsideWidth(rows, section)).toBe(true);
    expect(await isEachInsideWidth(section.getByRole('button'), section)).toBe(true);
    const firstRowParts = [
      rows.first().getByText(`1 ${longName}`),
      rows.first().getByText('Not found'),
      rows.first().getByRole('button'),
    ];
    const boxes = await Promise.all(firstRowParts.map(part => part.boundingBox()));
    expect(hasNoOverlaps(boxes)).toBe(true);
    await saveThemeScreenshots(page, testInfo, 'music-20-folders');

    await page.getByRole('link', { name: '18 files not added' }).click();

    const files = page.getByRole('list', { name: 'Files not added' });
    await expect(files.getByRole('listitem')).toHaveCount(18);
    expect(await isPageInsideScreenWidth(page)).toBe(true);
    expect(await isEachInsideWidth(files.getByRole('listitem'), files)).toBe(true);
    await saveThemeScreenshots(page, testInfo, 'files-not-added');
  });
});
