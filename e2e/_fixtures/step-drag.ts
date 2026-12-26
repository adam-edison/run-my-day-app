import type { Page } from '@playwright/test';

import { readBox } from './boxes';
import { expect } from './test-with-server';

const edges = { top: 62, bottom: 604 };

export async function dragRowThroughEdge(
  page: Page,
  { name, edge, target }: { name: string; edge: 'top' | 'bottom'; target: string }
): Promise<void> {
  const handle = page.getByLabel(`Move ${name}`, { exact: true });
  const targetHandle = page.getByLabel(`Move ${target}`, { exact: true });
  await handle.evaluate(element => element.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(400);
  const start = await readBox(handle);
  const x = start.x + 10;
  const y = start.y + 15;
  const step = edge === 'top' ? -10 : 10;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.waitForTimeout(400);
  await page.mouse.move(x, y + step, { steps: 3 });
  await page.waitForTimeout(300);
  await page.mouse.move(x, edges[edge], { steps: 15 });
  await expect(async () => {
    await page.mouse.move(x + 1, edges[edge]);
    await page.mouse.move(x, edges[edge]);
    const box = await readBox(targetHandle);
    expect(box.y).toBeGreaterThan(edges.top - 10);
    expect(box.y + box.height).toBeLessThan(edges.bottom + 10);
  }).toPass({ timeout: 15_000, intervals: [100] });
  await page.waitForTimeout(500);
  const end = await readBox(targetHandle);
  await page.mouse.move(x, end.y + (edge === 'top' ? 2 : end.height - 2), { steps: 10 });
  await page.waitForTimeout(500);
  await page.mouse.up();
}
