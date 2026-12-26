import { expect, type Locator, type Page } from '@playwright/test';

export function pauseLengthDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Pause for' });
}

export async function openPauseLengthDialog(page: Page): Promise<Locator> {
  const dialog = pauseLengthDialog(page);
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Pause for a set time' }).click();
  await expect(dialog).toBeVisible();
  return dialog;
}
