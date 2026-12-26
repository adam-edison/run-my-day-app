import { expect, type Locator, type Page } from '@playwright/test';

import { readBox } from './boxes';

export async function scrollDownUntilVisible(page: Page, title: string): Promise<number> {
  const list = page.getByRole('list', { name: 'Tasks', exact: true });
  const target = list.getByRole('link', { name: title, exact: true });
  let mostRows = 0;

  for (let step = 0; step < 400 && (await target.count()) === 0; step += 1) {
    await list.evaluate(scroller => {
      scroller.scrollTop = scroller.scrollHeight;
    });
    await page.waitForTimeout(100);
    mostRows = Math.max(mostRows, await list.getByRole('listitem').count());
  }

  await target.scrollIntoViewIfNeeded();

  return mostRows;
}

export async function holdTaskAtBottomEdge(page: Page, title: string): Promise<void> {
  const list = page.getByRole('list', { name: 'Tasks', exact: true });
  const listBox = await readBox(list);
  const handle = await readBox(page.getByLabel(`Move ${title}`, { exact: true }));
  const x = handle.x + handle.width / 2;
  await page.mouse.move(x, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(x, listBox.y + listBox.height - 10, { steps: 10 });
  await expect.poll(() => readScrollTop(list), { timeout: 15_000 }).toBeGreaterThan(2000);
  await page.mouse.move(x, listBox.y + listBox.height / 2, { steps: 5 });
  const stopped = await readScrollTop(list);
  await page.waitForTimeout(500);
  expect(await readScrollTop(list)).toBe(stopped);
}

function readScrollTop(list: Locator): Promise<number> {
  return list.evaluate(scroller => scroller.scrollTop);
}
