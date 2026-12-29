import { expect, type Page } from '@playwright/test';

import { useMusicFolders } from './music-folders';
import { checkScreen } from './screen-fit';

export async function checkBraveScreens(page: Page): Promise<void> {
  await checkScreen(page, 'the notice for Brave', async () => {
    await useMusicFolders(page, 'brave');
    await page.goto('/settings/music-library');
    await expect(page.getByRole('link', { name: 'Show me how' })).toBeVisible();
  });

  await checkScreen(page, 'the instructions for Brave', async () => {
    await page.goto('/brave-music-folders');
    await expect(page.getByRole('heading', { name: 'Music folders in Brave' })).toBeVisible();
    await expect(page.getByRole('listitem')).toHaveCount(4);
  });
}
