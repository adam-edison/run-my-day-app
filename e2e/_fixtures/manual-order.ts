import { expect, type Locator, type Page } from '@playwright/test';

import { readBox } from './boxes';
import { openSorts } from './task-view-tools';
import { checkScreen } from './screen-fit';

export function findTaskRows(page: Page): Locator {
  return page.getByRole('list', { name: 'Tasks', exact: true }).getByRole('link');
}

export async function dragTaskOnto(page: Page, title: string, onto: string): Promise<void> {
  const from = await readBox(page.getByLabel(`Move ${title}`, { exact: true }));
  const to = await readBox(page.getByLabel(`Move ${onto}`, { exact: true }));
  const x = from.x + from.width / 2;
  await page.mouse.move(x, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(x, to.y + to.height / 2, { steps: 10 });
  await page.mouse.up();
  await expect(page.getByLabel(`Move ${title}`, { exact: true })).toHaveCount(1);
}

export async function dragTaskByTouch(page: Page, title: string, onto: string): Promise<void> {
  const from = await readBox(page.getByLabel(`Move ${title}`, { exact: true }));
  const to = await readBox(page.getByLabel(`Move ${onto}`, { exact: true }));
  const devTools = await page.context().newCDPSession(page);
  const x = from.x + from.width / 2;
  const startY = from.y + from.height / 2;
  const endY = to.y + to.height / 2;
  const start = { x, y: startY };
  await devTools.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
  for (let step = 1; step <= 8; step += 1) {
    const point = { x, y: startY + ((endY - startY) * step) / 8 };
    await devTools.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] });
  }
  await devTools.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.getByLabel(`Move ${title}`, { exact: true })).toHaveCount(1);
}

export async function checkLastManualOrder(page: Page): Promise<void> {
  await checkScreen(page, 'the question about the last manual order', async () => {
    const sorts = await chooseSortField(page, 'Manual', 'Title');
    await sorts.getByRole('button', { name: 'Sort field, Title' }).click();
    await page.getByRole('menuitem', { name: 'Manual', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Use your last manual order?' })).toBeVisible();
  });
}

async function chooseSortField(page: Page, from: string, to: string): Promise<Locator> {
  const sorts = await openSorts(page);
  await sorts.getByRole('button', { name: `Sort field, ${from}` }).click();
  await page.getByRole('menuitem', { name: to, exact: true }).click();
  return sorts;
}
