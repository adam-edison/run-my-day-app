import { expect, type Page } from '@playwright/test';

import { readBox } from './boxes';

export async function dragStepByTouch(page: Page, name: string, onto: string): Promise<void> {
  const target = await readBox(page.getByLabel(`Move ${onto}`, { exact: true }));
  await dragHandleByTouch(page, name, { y: target.y + 5, right: 0 });
}

export async function dragHandleByTouch(
  page: Page,
  name: string,
  { y: end, right }: { y: number; right: number }
): Promise<void> {
  const touch = await page.context().newCDPSession(page);
  const handle = await readBox(page.getByLabel(`Move ${name}`, { exact: true }));
  const start = handle.x + 10;
  const from = handle.y + 15;
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: start, y: from }],
  });
  await page.waitForTimeout(400);
  for (let part = 1; part <= 10; part += 1) {
    const x = start + (right * part) / 10;
    const y = from + ((end - from) * part) / 10;
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
    await page.waitForTimeout(30);
  }
  await page.waitForTimeout(400);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

export async function dropTaskAtTopEdge(page: Page, title: string): Promise<void> {
  const list = page.getByRole('list', { name: 'Tasks', exact: true });
  const handle = page.getByLabel(`Move ${title}`, { exact: true });
  await list.evaluate(scroller => {
    scroller.scrollTop = 1200;
  });
  await expect(handle).toBeInViewport({ ratio: 1 });
  const listBox = await readBox(list);
  const start = await readBox(handle);
  const x = start.x + start.width / 2;
  await page.mouse.move(x, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(x, listBox.y + 10, { steps: 10 });
  await expect
    .poll(() => list.evaluate(scroller => scroller.scrollTop), { timeout: 15_000 })
    .toBe(0);
  await page.mouse.up();
}

export async function pressAndReleaseTogether(page: Page, title: string): Promise<void> {
  await page.getByLabel(`Move ${title}`, { exact: true }).evaluate(handle => {
    const box = handle.getBoundingClientRect();
    const point = { clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 };
    const press = { ...point, bubbles: true, pointerId: 1, isPrimary: true, button: 0 };
    handle.dispatchEvent(new PointerEvent('pointerdown', { ...press, buttons: 1 }));
    handle.dispatchEvent(new PointerEvent('pointerup', { ...press, buttons: 0 }));
  });
}
