import type { Locator, Page } from '@playwright/test';

import { toDayLabel } from './dates';

export function dueDateDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Choose the due date' });
}

export function dueTimeDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Choose the due time' });
}

export async function typeDueDate(page: Page, date: string): Promise<void> {
  await page.getByLabel('Due', { exact: true }).click();
  await dueDateDialog(page).getByLabel('Date', { exact: true }).fill(date);
  await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
}

export async function dragClockHandTo(page: Page, x: number, y: number): Promise<void> {
  const minuteFace = dueTimeDialog(page).getByRole('radiogroup', { name: 'Minute' });
  const face = await minuteFace.boundingBox();
  const centerX = (face?.x ?? 0) + (face?.width ?? 0) / 2;
  const centerY = (face?.y ?? 0) + (face?.height ?? 0) / 2;

  await page.mouse.move(centerX - 35, centerY + 20);
  await page.mouse.down();
  await page.mouse.move(centerX + x, centerY + y, { steps: 5 });
  await page.mouse.up();
}

export async function typeDueTime(page: Page, time: string): Promise<void> {
  await page.getByRole('button', { name: 'Open the due date dialog' }).click();
  await dueDateDialog(page).getByLabel('Time', { exact: true }).fill(time);
  await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
}

export async function chooseTodayAndDaily(page: Page, today: Date): Promise<void> {
  const dialog = dueDateDialog(page);
  await page.getByRole('button', { name: 'Open the due date dialog' }).click();
  await dialog.getByRole('button', { name: toDayLabel(today) }).click();
  await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
  await page.getByRole('radio', { name: 'Daily' }).click();
}

export async function chooseRepeatEnds(page: Page, from: string, to: string): Promise<void> {
  await dueDateDialog(page)
    .getByRole('button', { name: `Repeat ends, ${from}` })
    .click();
  await page.getByRole('radio', { name: to }).click();
}

export async function pressCalendarDay(calendar: Locator, date: Date): Promise<void> {
  if (date.getMonth() !== new Date().getMonth()) {
    await calendar.getByRole('button', { name: 'Show the next month' }).click();
  }
  await calendar.getByRole('button', { name: toDayLabel(date) }).click();
}
