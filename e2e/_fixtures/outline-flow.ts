import { expect, type Page } from '@playwright/test';

import { readPageShift } from './outline-layout';

export async function expectPageNotShifted(page: Page, isAtTop: boolean): Promise<void> {
  await page.waitForTimeout(600);
  const shift = await readPageShift(page);
  expect(shift.scrolls).toEqual([0, 0, 0]);
  expect(shift.unexpectedScrolls).toEqual([]);
  if (isAtTop) {
    expect(shift.topBarTop).toBeGreaterThanOrEqual(0);
  }

  expect(shift.barBottom).toBe(shift.height);
}
