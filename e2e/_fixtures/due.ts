import type { Locator, Page } from '@playwright/test';

export function dueDateDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Choose the due date' });
}

export function dueTimeDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Choose the due time' });
}

export async function typeDueDate(page: Page, date: string): Promise<void> {
  await page.getByLabel('Due date', { exact: true }).click();
  await dueDateDialog(page).getByLabel('Date', { exact: true }).fill(date);
  await page.getByRole('button', { name: 'Close the date picker' }).click();
}

export async function typeDueTime(page: Page, time: string): Promise<void> {
  await page.getByLabel('Due time', { exact: true }).click();
  await dueTimeDialog(page).getByLabel('Time', { exact: true }).fill(time);
  await page.getByRole('button', { name: 'Close the time picker' }).click();
}
