import { expect, type Locator, type Page } from '@playwright/test';

import type { PageScroll } from './bottom-bar.domain';
import { bottomEdge } from './layout';

const scrollingOverflows = ['auto', 'scroll'];

export async function expectBarUsableUnderLastRow(page: Page, lastRow: Locator): Promise<void> {
  const areas = page.getByRole('tablist', { name: 'Areas' });
  await expect(areas).toBeInViewport({ ratio: 1 });
  const { visibleHeight } = await readPageScroll(lastRow);

  await page.mouse.move(200, 300);
  await page.mouse.wheel(0, 200);

  await expect(areas).toBeInViewport({ ratio: 1 });

  await page.mouse.wheel(0, 5000);

  await expect(areas).toBeVisible();
  const atEnd = await readPageScroll(lastRow);
  expect(atEnd.visibleHeight).toBe(visibleHeight);
  const barTop = (await areas.boundingBox())?.y ?? 0;
  await expect.poll(() => bottomEdge(lastRow)).toBeLessThanOrEqual(barTop);

  await page.getByRole('button', { name: 'Quick capture a task' }).click();

  const captureDialog = page.getByRole('dialog', { name: 'Capture a task' });
  await expect(captureDialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(captureDialog).toHaveCount(0);
}

function readPageScroll(content: Locator): Promise<PageScroll> {
  return content.evaluate((element, overflows) => {
    let scroller = element.parentElement;
    while (scroller !== null && !overflows.includes(getComputedStyle(scroller).overflowY)) {
      scroller = scroller.parentElement;
    }
    return {
      top: Math.round(scroller?.scrollTop ?? 0),
      visibleHeight: scroller?.clientHeight ?? 0,
    };
  }, scrollingOverflows);
}
