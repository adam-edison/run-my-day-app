import { expect, type Page } from '@playwright/test';

import { addRoutine, addTask } from './routine-run';
import { checkScreen } from './screen-fit';

export async function checkMusicSettingScreens(page: Page): Promise<void> {
  const task = await addTask(page, { title: 'Cook dinner' });
  const routineId = await addRoutine(page, 'Evening routine', [task]);

  await checkRoutineMusicScreens(page, routineId);
  await checkStepMusicScreens(page, `/tasks/${task.id}/steps/${task.steps[0]?.id}`);
  await page.goto('/library');
}

async function checkRoutineMusicScreens(page: Page, routineId: string): Promise<void> {
  const music = page
    .getByRole('button', { name: 'Music, What is already playing' })
    .filter({ visible: true });

  await checkScreen(page, 'a routine with what is already playing', async () => {
    await page.goto(`/routines/${routineId}`);
    await expect(music).toBeVisible();
  });

  await checkScreen(page, 'the music of a routine with what is already playing', async () => {
    await music.click();
    await expect(page.getByRole('button', { name: 'Back to the routine' })).toBeVisible();
  });

  await checkScreen(page, 'the number of the lower music with an error', async () => {
    await page.getByRole('button', { name: 'Lower it to, 40 %' }).click();
    await page.getByRole('textbox', { name: 'Lower it to' }).fill('101');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Use a number from 0 to 100.')).toBeVisible();
  });

  await checkScreen(page, 'the music of a routine that pauses it', async () => {
    await page.getByRole('button', { name: 'Close' }).click();
    await page.getByRole('button', { name: 'During announcements, Lower the music' }).click();
    await page.getByRole('menuitem', { name: 'Pause the music' }).click();
    await expect(
      page.getByRole('button', { name: 'During announcements, Pause the music' })
    ).toBeVisible();
  });

  await checkScreen(page, 'the choice of music for a routine with 20 playlists', async () => {
    await page.getByRole('button', { name: 'During announcements, Pause the music' }).click();
    await page.getByRole('menuitem', { name: 'Lower the music' }).click();
    await music.click();
    await expect(page.getByRole('button', { name: 'No music' })).toBeVisible();
  });

  await checkScreen(page, 'the music of a routine with a very long playlist name', async () => {
    await page.getByRole('button', { name: /^averylong/ }).click();
    await expect(page.getByRole('button', { name: /^Remove averylong/ })).toBeVisible();
  });

  await checkScreen(page, 'a routine with a very long playlist name', async () => {
    await page.getByRole('button', { name: 'Back to the routine' }).click();
    await expect(page.getByRole('button', { name: /^Music, averylong/ })).toBeVisible();
  });
}

async function checkStepMusicScreens(page: Page, address: string): Promise<void> {
  const search = page.getByRole('textbox', { name: 'Search playlists and tracks' });

  await checkScreen(page, 'the choice of music for a step', async () => {
    await page.goto(address);
    await page.getByRole('button', { name: 'Music, What is already playing' }).click();
    await expect(page.getByRole('button', { name: 'No music' })).toBeVisible();
  });

  await checkScreen(page, 'the choice of music without a match', async () => {
    await search.fill('polka');
    await expect(page.getByText('No music matches.')).toBeVisible();
  });

  await checkScreen(page, 'the choice of music with a very long track', async () => {
    await search.fill('zebra');
    await expect(page.getByRole('button', { name: /^Zebra Song/ })).toBeVisible();
  });

  await checkScreen(page, 'a step with a very long track', async () => {
    await page.getByRole('button', { name: /^Zebra Song/ }).click();
    await expect(page.getByRole('button', { name: /^Music, Zebra Song/ })).toBeVisible();
  });
}
