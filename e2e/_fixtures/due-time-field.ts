import { expect, type Locator, type Page } from '@playwright/test';

import { hasLevelCenters, isBoxLeftOf, isBoxWithin, readBox } from './boxes';
import { dueDateDialog } from './due';
import { checkTimeZoneInDueDialog } from './due-time-zone';
import { checkScreen } from './screen-fit';

const SMALLEST_PRESS_AREA = 24;

export async function checkTimeZoneAndTimeErrorInDueDialog(page: Page): Promise<void> {
  const dialog = dueDateDialog(page);
  const field = dialog.getByLabel('Time', { exact: true });

  await checkTimeZoneInDueDialog(page);

  for (const time of ['09:00', '12:34 pm']) {
    await field.fill(time);
    await expect.poll(() => isTimeFieldLaidOut(page)).toBe(true);
  }

  await checkScreen(page, 'the due dialog with an error under the time', async () => {
    await field.fill('25:99');
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(dialog.getByText(/^Enter a time, /)).toBeVisible();
    await expect.poll(() => isTimeFieldLaidOut(page)).toBe(true);
  });

  await field.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Clear the time' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(field).toHaveValue('');
}

async function isTimeFieldLaidOut(page: Page): Promise<boolean> {
  const dialog = dueDateDialog(page);
  const input = dialog.getByLabel('Time', { exact: true });
  const field = await readBox(input);
  const clear = await readBox(dialog.getByRole('button', { name: 'Clear the time' }));
  const clock = await readBox(dialog.getByRole('button', { name: 'Open the clock' }));
  const text = { ...field, width: await readTextEnd(input) };

  const isEachInField = isBoxWithin(clear, field) && isBoxWithin(clock, field);
  const isInOrder = isBoxLeftOf(text, clear) && isBoxLeftOf(clear, clock);
  const isEachLargeEnough = [clear, clock].every(
    ({ width, height }) => width >= SMALLEST_PRESS_AREA && height >= SMALLEST_PRESS_AREA
  );
  return isEachInField && isInOrder && isEachLargeEnough && hasLevelCenters([field, clear, clock]);
}

async function readTextEnd(input: Locator): Promise<number> {
  return input.evaluate((field: HTMLInputElement) => {
    const { paddingLeft, font } = getComputedStyle(field);
    const canvas = new OffscreenCanvas(1, 1).getContext('2d');
    if (canvas === null) {
      throw new Error('The browser cannot measure the text of the field');
    }
    canvas.font = font;
    return Number.parseFloat(paddingLeft) + canvas.measureText(field.value).width;
  });
}
