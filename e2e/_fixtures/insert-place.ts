import { expect, type Locator, type Page } from '@playwright/test';

import { readBox } from './boxes';
import { addTask } from './routine-run';
import type { CreatedTask } from './routine-run.domain';

export const tabataSteps = [
  'Tabata',
  'Jumping jacks',
  'Push-ups',
  'Squats',
  'Lunges',
  'Work',
  'Rest',
];

export function addTabataSteps(page: Page): Promise<CreatedTask> {
  return addTask(page, {
    title: 'Tabata',
    steps: tabataSteps.map(title => ({ title, estimateSeconds: 60 })),
  });
}

export async function scrollToBottom(page: Page): Promise<void> {
  await page.getByRole('list', { name: 'Steps' }).hover();
  await page.mouse.wheel(0, 10000);
}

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

export async function readTopShift(page: Page, before: number[]): Promise<number> {
  const after = await readStepRowTops(page);
  if (after.length !== before.length) {
    return Number.POSITIVE_INFINITY;
  }
  return Math.max(...after.map((top, index) => Math.abs(top - (before[index] ?? Number.NaN))));
}

export async function readCenterGap(upper: Locator, lower: Locator): Promise<number> {
  const upperBox = await readBox(upper);
  const lowerBox = await readBox(lower);
  return lowerBox.y + lowerBox.height / 2 - (upperBox.y + upperBox.height / 2);
}

export async function isCenterInside(inner: Locator, outer: Locator): Promise<boolean> {
  const innerBox = await readBox(inner);
  const outerBox = await readBox(outer);
  const center = innerBox.y + innerBox.height / 2;
  return center > outerBox.y && center < outerBox.y + outerBox.height;
}

export async function isEachLineTappable(lines: Locator): Promise<boolean> {
  const boxes = await Promise.all((await lines.all()).map(line => readBox(line)));
  return boxes.every(box => box.height >= 44 && box.width > 250);
}

export async function isEachLineAbove(lines: Locator, bar: Locator): Promise<boolean> {
  const barBox = await readBox(bar);
  const boxes = await Promise.all((await lines.all()).map(line => readBox(line)));
  return boxes.every(box => box.y >= 0 && box.y + box.height <= barBox.y);
}

export async function tapLowerEdge(page: Page, line: Locator): Promise<void> {
  await line.evaluate(element => element.scrollIntoView({ block: 'center' }));
  const box = await readBox(line);
  await page.mouse.click(box.x + box.width / 2 + 60, box.y + box.height - 4);
}

async function readStepRowTops(page: Page): Promise<number[]> {
  const list = page.getByRole('list', { name: 'Steps' });
  const rows = list
    .getByRole('listitem')
    .or(list.getByRole('button', { name: /^(Collapse|Expand) / }));
  const boxes = await Promise.all((await rows.all()).map(row => row.boundingBox()));
  return boxes.map(box => Math.round(box?.y ?? Number.NaN));
}
