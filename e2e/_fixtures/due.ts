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
  await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
}

export async function typeDueTime(page: Page, time: string): Promise<void> {
  await page.getByLabel('Due time', { exact: true }).click();
  await dueTimeDialog(page).getByLabel('Time', { exact: true }).fill(time);
  await dueTimeDialog(page).getByRole('button', { name: 'Set time' }).click();
}
