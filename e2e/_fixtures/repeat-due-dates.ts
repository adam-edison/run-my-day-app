import type { Page } from '@playwright/test';

import { dueDateDialog } from './due';

const shortMonthNames = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function toHistoryDayText(date: Date): string {
  const year = date.getFullYear() === new Date().getFullYear() ? '' : ` ${date.getFullYear()}`;
  return `${date.getDate()} ${shortMonthNames[date.getMonth()] ?? ''}${year}`;
}

export async function setDueDateWithRepeat(
  page: Page,
  date: string,
  repeat: string
): Promise<void> {
  const dialog = dueDateDialog(page);
  await page.getByRole('button', { name: 'Open the due date dialog' }).click();
  await dialog.getByLabel('Date', { exact: true }).fill(date);
  await dialog.getByLabel('Date', { exact: true }).blur();
  await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
  await page.getByRole('radio', { name: repeat, exact: true }).click();
  await dialog.getByRole('button', { name: 'Set date' }).click();
}
