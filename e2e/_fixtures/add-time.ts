import { expect, type Page } from '@playwright/test';

export async function addLongestTime(page: Page): Promise<void> {
  const dialog = page.getByRole('dialog', { name: 'Add more time' });
  await page.keyboard.type('999999');
  await dialog.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(dialog).toBeHidden();
}
