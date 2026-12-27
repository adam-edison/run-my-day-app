import { expect, type Locator, type Page } from '@playwright/test';

import { readBox } from './boxes';

const DAY_HEADER_HEIGHT = 31;

export async function moveThroughHistoryByTab(page: Page): Promise<void> {
  const list = page.getByRole('list', { name: 'History' });
  const rows = list.getByRole('listitem').getByRole('button');
  const focused = list.locator(':focus');
  const headerBottom = (await readBox(list)).y + DAY_HEADER_HEIGHT;
  const barTop = (await readBox(page.getByRole('tablist', { name: 'Areas' }))).y;
  const steps = (await rows.count()) - 1;
  await rows.first().focus();

  for (let step = 0; step < steps; step += 1) {
    await page.keyboard.press('Tab');
    await expect.poll(() => readBottom(focused)).toBeLessThanOrEqual(barTop);
  }

  await expect(rows.last()).toBeFocused();

  for (let step = 0; step < steps; step += 1) {
    await page.keyboard.press('Shift+Tab');
    await expect
      .poll(async () => (await readBox(focused)).y)
      .toBeGreaterThanOrEqual(headerBottom - 1);
  }

  await expect(rows.first()).toBeFocused();
}

async function readBottom(locator: Locator): Promise<number> {
  const box = await readBox(locator);
  return box.y + box.height;
}
