import { expect, type Page } from '@playwright/test';

import { createAccount } from './account';

export async function openTaskWithSteps(page: Page, email: string, steps: string[]): Promise<void> {
  await createAccount(page, email);
  await page.getByLabel('Task title').fill('Clean kitchen');
  await page.getByLabel('Task title').press('Enter');
  await page.getByRole('link', { name: 'Clean kitchen', exact: true }).click();
  for (const [index, step] of steps.entries()) {
    if (index > 0) {
      await page.getByRole('button', { name: 'Add step' }).click();
    }
    await page.getByRole('textbox', { name: `Step ${index + 1}`, exact: true }).fill(step);
  }
  await expect(page.getByText('All changes saved')).toBeVisible();
}
