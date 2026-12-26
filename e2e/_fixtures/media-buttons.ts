import type { Page } from '@playwright/test';

import { expect } from './test-with-server';

export async function openMediaButtonMenu(page: Page, button: string): Promise<void> {
  await page.getByRole('button', { name: new RegExp(`^${button}, `) }).click();
  const menu = page.getByRole('menu', { name: button });
  await expect(menu.getByRole('menuitem')).toHaveCount(9);
}

export async function chooseLongestPause(page: Page, button: string): Promise<void> {
  await openMediaButtonMenu(page, button);
  await page.getByRole('menuitem', { name: 'Pause for a set time' }).click();
  const dialog = page.getByRole('dialog', { name: 'Pause for a set time' });
  await page.keyboard.type('999999');
  await dialog.getByRole('button', { name: 'Choose' }).click();
  const field = page.getByRole('button', { name: `${button}, Pause for 100 h 40 min 39 s` });
  await expect(field).toBeVisible();
}
