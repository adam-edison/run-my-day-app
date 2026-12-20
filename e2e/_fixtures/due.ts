import { expect, type Locator, type Page } from '@playwright/test';

import { fillNewAccount } from './account';
import { toDayLabel } from './dates';
import { addAndOpenTask } from './tasks';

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

export async function typeDueDateAndTime(page: Page, date: string, time: string): Promise<void> {
  await page.getByRole('button', { name: 'Open the due date dialog' }).click();
  await dueDateDialog(page).getByLabel('Date', { exact: true }).fill(date);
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

export function endDateDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Choose the end date' });
}

export function repeatCountDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Choose the repeat count' });
}

export async function setRepeatCount(page: Page, from: string, count: string): Promise<void> {
  await chooseRepeatEnds(page, from, 'End by a repeat count');
  await expect(
    repeatCountDialog(page).getByRole('textbox', { name: 'Number of times' })
  ).toBeFocused();
  await repeatCountDialog(page).getByRole('textbox', { name: 'Number of times' }).fill(count);
  await repeatCountDialog(page).getByRole('button', { name: 'Set', exact: true }).click();
}

export function repeatEndsBox(page: Page, shown: string): Locator {
  return dueDateDialog(page).getByRole('button', { name: `Repeat ends, ${shown}` });
}

export async function openDueDialogOnDate(page: Page, email: string, date: string): Promise<void> {
  const dialog = dueDateDialog(page);

  await page.goto('/create-account');
  await fillNewAccount(page, { name: 'Ada', email, password: 'a-long-test-password' });
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByLabel('Task title')).toBeVisible();
  await addAndOpenTask(page, 'Call the bank');

  await page.getByRole('button', { name: 'Open the due date dialog' }).click();
  await dialog.getByLabel('Date', { exact: true }).fill(date);
  await dialog.getByLabel('Date', { exact: true }).blur();
}

export async function openHardestDueDialog(page: Page, email: string): Promise<void> {
  const dialog = dueDateDialog(page);
  const endCalendar = endDateDialog(page);

  await openDueDialogOnDate(page, email, '2027-05-10');
  await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
  await page.getByRole('radio', { name: /^Every weekday/ }).click();
  await chooseRepeatEnds(page, 'Never', 'End by a date');
  await expect(endCalendar.getByText('Choose a date on or after May 10 2027')).toBeVisible();
  await endCalendar.getByRole('button', { name: 'May 30, 2027' }).click();
  await expect(endCalendar).toBeHidden();
  await expect(repeatEndsBox(page, 'Ends May 30 2027')).toBeVisible();

  await dialog.getByRole('button', { name: /^May 31, 2027/ }).click();
  await dialog.getByRole('button', { name: 'Set date' }).click();
  await expect(dialog.getByText('Choose an end date after the due date.')).toBeVisible();
}

export async function chooseDueDateWithRepeat(
  page: Page,
  date: string,
  repeat: string | RegExp
): Promise<void> {
  const dialog = dueDateDialog(page);
  await page.getByRole('button', { name: 'Open the due date dialog' }).click();
  await dialog.getByLabel('Date', { exact: true }).fill(date);
  await dialog.getByLabel('Date', { exact: true }).blur();
  await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
  await page.getByRole('radio', { name: repeat }).click();
}

export function readDueTextDecoration(page: Page): Promise<string> {
  return page
    .getByLabel('Due', { exact: true })
    .evaluate(element => getComputedStyle(element).textDecorationLine);
}

export async function reopenDueDialog(page: Page): Promise<void> {
  await page.reload();
  await expect(page.getByLabel('Due', { exact: true })).toHaveValue(/\d{4}-\d{2}-\d{2}/);
  await page.getByRole('button', { name: 'Open the due date dialog' }).click();
  await expect(dueDateDialog(page)).toBeVisible();
}
