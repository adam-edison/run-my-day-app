import { expect, type Locator, type Page } from '@playwright/test';

import { hasNoOverlaps, readBox } from './boxes';

export async function readSettledTops(page: Page): Promise<number[]> {
  let tops = await readStepRowTops(page);
  await expect
    .poll(async () => {
      await page.waitForTimeout(200);
      const latest = await readStepRowTops(page);
      const isSettled = latest.join() === tops.join();
      tops = latest;
      return isSettled;
    })
    .toBe(true);
  return tops;
}

export async function isEachLineAbove(lines: Locator, bar: Locator): Promise<boolean> {
  const barBox = await readBox(bar);
  const boxes = await Promise.all((await lines.all()).map(line => readBox(line)));
  return boxes.every(box => box.y >= 0 && box.y + box.height <= barBox.y);
}

export async function hasNoPlusOverATitle(page: Page): Promise<boolean> {
  const list = page.getByRole('list', { name: 'Steps' });
  const pluses = list.getByRole('button', { name: /^Insert (before|in|at) / }).locator('svg');
  const titles = list.getByLabel(/^(Step \d+|Group name)$/);
  const plusBoxes = await Promise.all((await pluses.all()).map(plus => plus.boundingBox()));
  const titleBoxes = await titles.evaluateAll(elements =>
    elements.map(element => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const { x, y, width, height } = range.getBoundingClientRect();
      return { x, y, width, height };
    })
  );
  return titleBoxes.length > 0 && hasNoOverlaps([...plusBoxes, ...titleBoxes]);
}

async function readStepRowTops(page: Page): Promise<number[]> {
  const list = page.getByRole('list', { name: 'Steps' });
  const rows = list
    .getByRole('listitem')
    .or(list.getByRole('button', { name: /^(Collapse|Expand) / }));
  const boxes = await Promise.all((await rows.all()).map(row => row.boundingBox()));
  return boxes.map(box => Math.round(box?.y ?? Number.NaN));
}
