import { expect, type Locator, type Page } from '@playwright/test';

import { readBox } from './boxes';

const DAY_HEADER_HEIGHT = 31;

export async function moveThroughHistoryByTab(page: Page): Promise<void> {
  const list = page.getByRole('list', { name: 'History' });
  const rows = list.getByRole('listitem').getByRole('button');
  const focused = list.locator(':focus');
  const headerBottom = (await readBox(list)).y + DAY_HEADER_HEIGHT;
  const barTop = (await readBox(page.getByRole('tablist', { name: 'Areas' }))).y;
  let steps = 0;
  await rows.first().focus();

  while (await hasRowBelow(list)) {
    await expect.poll(() => isRowDrawnBeside(list, 'below')).toBe(true);
    await page.keyboard.press('Tab');
    await expect.poll(() => readBottom(focused)).toBeLessThanOrEqual(barTop);
    steps += 1;
  }

  await expect(rows.last()).toBeFocused();

  for (let step = 0; step < steps; step += 1) {
    await expect.poll(() => isRowDrawnBeside(list, 'above')).toBe(true);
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

function hasRowBelow(list: Locator): Promise<boolean> {
  return list.evaluate((element, headerHeight) => {
    const listTop = element.getBoundingClientRect().top - element.scrollTop;
    const focusedBottom = document.activeElement?.getBoundingClientRect().bottom ?? 0;
    return listTop + element.scrollHeight - focusedBottom > headerHeight;
  }, DAY_HEADER_HEIGHT);
}

function isRowDrawnBeside(list: Locator, side: 'above' | 'below'): Promise<boolean> {
  return list.evaluate(
    (element, { side: wantedSide, largestGap }) => {
      const rows = [...element.querySelectorAll('[role="listitem"]')];
      const boxes = rows.map(row => row.getBoundingClientRect());
      const focused = boxes[rows.findIndex(row => row.contains(document.activeElement))];
      return boxes.some(({ top, bottom }) => {
        const gap =
          wantedSide === 'below'
            ? top - (focused?.bottom ?? Infinity)
            : (focused?.top ?? Infinity) - bottom;
        return Math.abs(gap) <= largestGap;
      });
    },
    { side, largestGap: DAY_HEADER_HEIGHT }
  );
}
