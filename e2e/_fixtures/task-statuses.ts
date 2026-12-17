import { expect, type Page } from '@playwright/test';

export async function chooseDoneInStatusMenu(page: Page): Promise<void> {
  await page.getByRole('button', { name: /^Status, / }).click();
  await page.getByRole('menuitem', { name: 'Done' }).click();
  await expect(
    page.getByRole('dialog', { name: 'Complete all steps of this task?' })
  ).toBeVisible();
}
