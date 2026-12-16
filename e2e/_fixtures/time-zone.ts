import type { Page } from '@playwright/test';

import { fillNewAccount } from './account';
import { countTextLines, isEachInside, isInsideScreen, isPageInsideScreenWidth } from './boxes';

export async function createAccount(page: Page, email: string): Promise<void> {
  await page.goto('/create-account');
  await fillNewAccount(page, { name: 'Ada', email, password: 'a-long-test-password' });
  await page.getByRole('button', { name: 'Create account' }).click();
}

export async function readTimeZoneListLayout(page: Page, choiceLabel: string) {
  const dialog = page.getByRole('dialog', { name: 'Time zone' });
  const matchingChoices = dialog.getByRole('radio').filter({ hasText: choiceLabel });
  const choice = dialog.getByRole('radio', { name: choiceLabel, exact: true });
  return {
    isDialogInsideScreen: await isInsideScreen(page, dialog),
    areChoicesInsideDialog: await isEachInside(matchingChoices, dialog),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    choiceLineCount: await countTextLines(choice),
  };
}
