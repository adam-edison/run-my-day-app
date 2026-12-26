import { expect, type Locator, type Page } from '@playwright/test';

import { dueDateDialog } from './due';

export async function chooseCustom(page: Page, shown: string): Promise<void> {
  await dueDateDialog(page)
    .getByRole('button', { name: `Repeat, ${shown}` })
    .click();
  await page.getByRole('menuitem', { name: 'Custom', exact: true }).click();
  await expect(dueDateDialog(page).getByText('Custom repeat', { exact: true })).toBeVisible();
}

export async function chooseInField(page: Page, box: Locator, choice: string): Promise<void> {
  await box.click();
  await page.getByRole('menuitem', { name: choice, exact: true }).click();
}

export function setRepeatButton(page: Page): Locator {
  return dueDateDialog(page).getByRole('button', { name: 'Set repeat' });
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
