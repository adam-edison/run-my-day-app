import { expect, type Page } from '@playwright/test';

import { readMenuLayout } from './menu-layout';

const SCROLLED = { isMenuOnScreen: true, areItemsInsideMenu: false, isFocusedItemInsideMenu: true };

export async function openStatusesInLowWindow(page: Page): Promise<void> {
  const size = page.viewportSize() ?? { width: 393, height: 659 };
  const status = page.getByRole('button', { name: /^Status, / });
  await page.setViewportSize({ width: size.width, height: 240 });
  await status.evaluate(element => element.scrollIntoView({ block: 'start' }));
  await status.focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => readMenuLayout(page, 'Status')).toEqual(SCROLLED);
  await page.keyboard.press('End');
  await expect(page.getByRole('menuitem', { name: 'Archived', exact: true })).toBeFocused();
  await expect.poll(() => readMenuLayout(page, 'Status')).toEqual(SCROLLED);
  await page.keyboard.press('Escape');
  await expect(status).toBeFocused();
  await page.setViewportSize(size);
}
