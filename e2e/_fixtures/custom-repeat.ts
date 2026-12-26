import { expect, type Locator, type Page } from '@playwright/test';

import { fillNewAccount } from './account';
import { dueDateDialog } from './due';
import { addAndOpenTask, openPlan } from './tasks';
import { dueRow } from './detail-rows';

export async function openDateDialogOnNewTask(page: Page, email: string, date: string) {
  const dialog = dueDateDialog(page);

  await page.goto('/create-account');
  await fillNewAccount(page, { name: 'Ada', email, password: 'a-long-test-password' });
  await page.getByRole('button', { name: 'Create account' }).click();
  await openPlan(page);
  await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();
  await addAndOpenTask(page, 'Water plants');
  await dueRow(page).click();
  await dialog.getByLabel('Date', { exact: true }).fill(date);
  await dialog.getByLabel('Date', { exact: true }).blur();
}

export async function chooseCustom(page: Page, shown: string): Promise<void> {
  await dueDateDialog(page)
    .getByRole('button', { name: `Repeat, ${shown}` })
    .click();
  await page.getByRole('radio', { name: 'Custom', exact: true }).click();
  await expect(dueDateDialog(page).getByText('Custom repeat', { exact: true })).toBeVisible();
}

export async function chooseInField(page: Page, box: Locator, choice: string): Promise<void> {
  await box.click();
  await page.getByRole('radio', { name: choice, exact: true }).click();
}

export function backToDateDialog(page: Page): Locator {
  return dueDateDialog(page).getByRole('button', { name: 'Back to the date dialog' });
}

export function everyField(page: Page): Locator {
  return dueDateDialog(page).getByLabel('Every', { exact: true });
}

export function unitBox(page: Page, shown: string): Locator {
  return dueDateDialog(page).getByRole('button', { name: `Unit, ${shown}` });
}

export function repeatByBox(page: Page, shown: string): Locator {
  return dueDateDialog(page).getByRole('button', { name: `Repeat by, ${shown}` });
}
