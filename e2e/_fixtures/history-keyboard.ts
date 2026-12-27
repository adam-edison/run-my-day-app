import { expect, type Page } from '@playwright/test';

import { historyRow } from './history';
import { pressTabUntilFocused } from './repeat-count';

export async function useHistoryByKeyboard(page: Page): Promise<void> {
  const range = page.getByRole('button', { name: /^Date range, / });
  const search = page.getByRole('button', { name: 'Search history' });
  const tasks = page.getByRole('button', { name: 'Tasks', exact: true });
  const details = page.getByRole('dialog', { name: 'Buy milk' });
  const row = historyRow(page, { title: 'Buy milk', change: 'Added' });
  await page.goto('/history');
  await expect(row).toBeVisible();
  await pressTabUntilFocused(page, range);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Last 7 days' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(range).toHaveAccessibleName('Date range, All time');
  await expect(range).toBeFocused();

  await pressTabUntilFocused(page, search);
  await page.keyboard.press('Enter');
  await page.keyboard.type('milk');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Close search' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(search).toBeFocused();

  await pressTabUntilFocused(page, tasks);
  await page.keyboard.press('Enter');
  await expect(tasks).toHaveAttribute('aria-pressed', 'true');
  await pressTabUntilFocused(page, row);
  await page.keyboard.press('Enter');
  await expect(details).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(details).toBeHidden();
  await expect(row).toBeFocused();
}
