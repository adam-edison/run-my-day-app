import { expect, type Locator, type Page } from '@playwright/test';

import type { PageScroll } from './bottom-bar.domain';
import { bottomEdge } from './layout';

const scrollingOverflows = new Set(['auto', 'scroll']);

export async function expectLastRowClearOfBottomBar(page: Page, lastRow: Locator): Promise<void> {
  const areas = page.getByRole('tablist', { name: 'Areas' });
  await expect(areas).toBeVisible();
  const { visibleHeight } = await readPageScroll(lastRow);

  await page.mouse.move(200, 300);
  await page.mouse.wheel(0, 5000);

  await expect(areas).toHaveCount(0);
  const atEnd = await readPageScroll(lastRow);
  await page.waitForTimeout(1000);
  await expect(areas).toHaveCount(0);
  expect(await readPageScroll(lastRow)).toEqual(atEnd);
  expect(atEnd.visibleHeight).toBe(visibleHeight);
  expect(await bottomEdge(lastRow)).toBeLessThanOrEqual(659);

  await page.mouse.wheel(0, -40);

  await expect(areas).toBeVisible();
  const barTop = (await areas.boundingBox())?.y ?? 0;
  expect(await bottomEdge(lastRow)).toBeLessThanOrEqual(barTop);
  expect((await readPageScroll(lastRow)).visibleHeight).toBe(visibleHeight);

  await page.mouse.wheel(0, 5000);

  await expect(areas).toHaveCount(0);
  await page.waitForTimeout(1000);
  await expect(areas).toHaveCount(0);
}

function readPageScroll(content: Locator): Promise<PageScroll> {
  return content.evaluate(
    (element, overflows) => {
      let scroller = element.parentElement;
      while (scroller !== null && !overflows.includes(getComputedStyle(scroller).overflowY)) {
        scroller = scroller.parentElement;
      }
      return {
        top: Math.round(scroller?.scrollTop ?? 0),
        visibleHeight: scroller?.clientHeight ?? 0,
      };
    },
    [...scrollingOverflows]
  );
}
