import { expect, type Page } from '@playwright/test';

import type { PartsLayout } from './layout.domain';
import { laidOut, readPartsLayout } from './parts-layout';
import { readDigitDialogLayout } from './step-layout';
import { pauseDialogLaidOut } from './timed-pause';

export async function readRunButtonsLayout(page: Page): Promise<PartsLayout> {
  const card = page.getByRole('region', { name: 'Current step' });
  return readPartsLayout(page, await card.getByRole('button').all(), card);
}

export async function checkAddTimeLayout(page: Page): Promise<void> {
  const menu = page.getByRole('menu', { name: 'Add more time' });
  const lengths = menu.getByRole('menuitem');
  const dialog = page.getByRole('dialog', { name: 'Add more time' });
  await page.getByRole('button', { name: 'Add more time' }).click();
  await expect(lengths).toHaveCount(5);
  await expect.poll(async () => readPartsLayout(page, await lengths.all(), menu)).toEqual(laidOut);
  await lengths.last().click();
  await dialog.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Enter at least 1 second.');
  await expect
    .poll(() => readDigitDialogLayout(page, 'Add more time', 'Length'))
    .toEqual(pauseDialogLaidOut);
}

export async function addLongestTime(page: Page): Promise<void> {
  const dialog = page.getByRole('dialog', { name: 'Add more time' });
  await page.keyboard.type('999999');
  await dialog.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(dialog).toBeHidden();
}
