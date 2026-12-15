import { expect, type Locator, type Page } from '@playwright/test';

import { fillNewAccount } from './account';
import { dayFromToday } from './dates';
import { chooseTodayAndDaily, dueDateDialog, setRepeatCount } from './due';
import { addAndOpenTask } from './tasks';

export async function createAccountWithDailyTask(page: Page, email: string): Promise<void> {
  await page.goto('/create-account');
  await fillNewAccount(page, { name: 'Ada', email, password: 'a-long-test-password' });
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByLabel('Task title')).toBeVisible();
  await addAndOpenTask(page, 'Vitamins');
  await chooseTodayAndDaily(page, dayFromToday(0));
  await setRepeatCount(page, 'Never', '3');
  await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
  await expect(page.getByText('All changes saved')).toBeVisible();
}

export function repeatIcon(page: Page): Locator {
  return page.getByRole('form', { name: 'Edit task' }).getByRole('img', { name: /^Repeats / });
}

export async function pressTabUntilFocused(page: Page, target: Locator): Promise<void> {
  await expect(async () => {
    await page.keyboard.press('Tab');
    await expect(target).toBeFocused({ timeout: 50 });
  }).toPass({ timeout: 15_000, intervals: [0] });
}
