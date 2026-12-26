import { expect, type Locator, type Page } from '@playwright/test';

import type { DigitDialogLayout } from './layout.domain';
import { readDigitDialogLayout } from './step-layout';

export const pauseDialogLaidOut = {
  isDialogOnScreen: true,
  arePartsInsideDialog: true,
  arePartsApart: true,
  isFieldTextWhole: true,
};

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

export async function readPauseLengthDialogLayout(page: Page): Promise<DigitDialogLayout> {
  return readDigitDialogLayout(page, 'Pause for', 'Length');
}
