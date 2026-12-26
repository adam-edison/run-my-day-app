import { expect, type Page } from '@playwright/test';

import { createAccount } from './account';
import { addAndOpenTask } from './tasks';
import { addToSteps } from './step-list';

export async function openTaskWithSteps(page: Page, email: string, steps: string[]): Promise<void> {
  await createAccount(page, email);
  await addAndOpenTask(page, 'Clean kitchen');
  for (const [index, step] of steps.entries()) {
    if (index > 0) {
      await addToSteps(page, 'Step');
    }
    await page.getByRole('textbox', { name: `Step ${index + 1}`, exact: true }).fill(step);
  }
  await expect(page.getByText('All changes saved')).toBeVisible();
}
