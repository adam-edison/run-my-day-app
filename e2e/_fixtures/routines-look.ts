import { expect, type Page } from '@playwright/test';

import { countTextLines, isInsideScreen, readBox } from './boxes';
import { openAddPicker } from './routines';

const highlight = 'rgb(239, 211, 162)';
const noColor = 'rgba(0, 0, 0, 0)';

export async function expectEvenRoutineRows(page: Page): Promise<void> {
  const rows = page.getByRole('list', { name: 'Routines' }).getByRole('listitem');
  const plan = page.getByRole('tablist', { name: 'Plan pages' });
  const areas = await readBox(page.getByRole('tablist', { name: 'Areas' }));
  const boxes = await Promise.all((await rows.all()).map(readBox));
  expect(new Set(boxes.map(box => box.height))).toEqual(new Set([50]));
  expect(boxes.filter(box => box.y + box.height <= areas.y).length).toBeGreaterThanOrEqual(9);

  await expect(page.getByText('Connecting…')).toBeHidden();
  const top = await readBox(plan);
  await rows.first().hover();
  await page.mouse.wheel(0, 5000);
  await expect(rows.first()).not.toBeInViewport({ ratio: 0.9 });
  expect(await readBox(plan)).toEqual(top);
}

export async function expectNameOnTwoLines(
  page: Page,
  { name, length }: { name: string; length: string }
): Promise<void> {
  const list = page.getByRole('list', { name: 'Tasks and routines in this routine' });
  const row = list.getByRole('listitem', { name });
  await expect.poll(async () => (await readBox(row.getByText(name))).height).toBe(40);
  expect(await countTextLines(row.getByText(length))).toBe(1);
}

export async function expectGroupTitleStays(page: Page, task: string): Promise<void> {
  const picker = page.getByRole('dialog', { name: /^Add to / });
  const title = picker.getByText('Tasks', { exact: true });
  const option = picker.getByRole('option', { name: `Add ${task}`, exact: true });
  const top = (await readBox(title)).y;

  await option.hover();
  await page.mouse.wheel(0, 300);

  await expect(option).not.toBeInViewport({ ratio: 0.9 });
  await expect.poll(async () => (await readBox(title)).y).toBeCloseTo(top, 0);
  expect(await isInsideScreen(page, page.getByRole('combobox'))).toBe(true);
}

export async function expectColorOnlyUnderMovingPointer(page: Page, name: string): Promise<void> {
  const options = page.getByRole('option');
  const match = page.getByRole('option', { name: `Add ${name}` });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('combobox')).toBeHidden();
  await page.mouse.move(40, 165);
  await openAddPicker(page, 'keyboard');
  await expect
    .poll(async () => {
      const boxes = await Promise.all((await options.all()).map(readBox));
      return boxes.some(box => box.y <= 165 && box.y + box.height >= 165);
    })
    .toBe(true);
  for (const option of await options.all()) {
    await expect(option).toHaveCSS('background-color', noColor);
  }

  await page.keyboard.type(name.slice(0, 4));
  await match.hover();
  await expect(match).toHaveCSS('background-color', highlight);
  await page.keyboard.type(name.slice(4, 5));
  await expect(match).toHaveCSS('background-color', noColor);
}
