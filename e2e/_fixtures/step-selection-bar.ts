import { expect, type Page } from '@playwright/test';

import { createAccount } from './account';
import { addToSteps } from './step-list';
import { addAndOpenTask } from './tasks';

export async function openTaskWithSteps(
  page: Page,
  email: string,
  [firstStep, ...otherSteps]: [string, ...string[]]
): Promise<void> {
  await createAccount(page, email);
  await addAndOpenTask(page, firstStep);
  for (const step of otherSteps) {
    await addToSteps(page, 'Step', step);
  }
  await expect(page.getByText('All changes saved')).toBeVisible();
}
