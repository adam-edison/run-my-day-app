import { expect, type Page } from '@playwright/test';

import { dueRow } from './detail-rows';
import { dueDateDialog, repeatCountDialog } from './due';

export async function setRepeatCountByKeyboard(page: Page): Promise<void> {
  const dialog = dueDateDialog(page);
  const countWindow = repeatCountDialog(page);
  const times = countWindow.getByRole('textbox', { name: 'Number of times' });
  const endsBox = dialog.getByRole('button', { name: /^Repeat ends, / });
  const endless = page.getByRole('menuitem', { name: 'Endless' });
  const byCount = page.getByRole('menuitem', { name: 'End by a repeat count' });
  await dueRow(page).focus();
  await page.keyboard.press('Enter');

  await endsBox.focus();
  await page.keyboard.press('Enter');
  await expect(endless).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(byCount).toBeHidden();
  await expect(dialog).toBeVisible();
  await expect(endsBox).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(endless).toBeFocused();
  await byCount.focus();
  await page.keyboard.press('Enter');
  await expect(times).toBeFocused();
  await page.keyboard.type('3');
  await page.keyboard.press('Escape');
  await expect(countWindow).toBeHidden();
  await expect(dialog).toBeVisible();
  await expect(endsBox).toHaveAccessibleName('Repeat ends, Endless');

  await endsBox.focus();
  await page.keyboard.press('Enter');
  await expect(endless).toBeFocused();
  await byCount.focus();
  await page.keyboard.press('Enter');
  await expect(times).toBeFocused();
  await page.keyboard.type('6');
  await page.keyboard.press('Enter');
  await expect(countWindow).toBeHidden();
  await expect(endsBox).toHaveAccessibleName('Repeat ends, After 6 times, 6 left');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(dueRow(page)).toBeFocused();
}
