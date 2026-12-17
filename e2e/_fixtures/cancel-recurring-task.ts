import type { Page } from '@playwright/test';

export async function chooseCanceled(page: Page, from: string): Promise<void> {
  await page.getByRole('button', { name: `Status, ${from}` }).click();
  await page.getByRole('menuitem', { name: 'Canceled' }).click();
}
