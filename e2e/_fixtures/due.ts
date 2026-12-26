import { expect, type Locator, type Page } from '@playwright/test';

import { fillNewAccount } from './account';
import { toDayLabel } from './dates';
import { addAndOpenTask, openPlan } from './tasks';
import { dueRow } from './detail-rows';

export function dueDateDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Choose the due date' });
}

export function dueTimeDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Choose the due time' });
}

export async function typeDueDate(page: Page, date: string): Promise<void> {
  await dueRow(page).click();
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
  await dueRow(page).click();
  await dueDateDialog(page).getByLabel('Time', { exact: true }).fill(time);
  await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
}

export async function typeDueDateAndTime(page: Page, date: string, time: string): Promise<void> {
  await dueRow(page).click();
  await dueDateDialog(page).getByLabel('Date', { exact: true }).fill(date);
  await dueDateDialog(page).getByLabel('Time', { exact: true }).fill(time);
  await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();
}

export async function chooseTodayAndDaily(page: Page, today: Date): Promise<void> {
  const dialog = dueDateDialog(page);
  await dueRow(page).click();
  await dialog.getByRole('button', { name: toDayLabel(today) }).click();
  await dialog.getByRole('button', { name: "Repeat, Doesn't repeat" }).click();
  await page.getByRole('menuitem', { name: 'Daily' }).click();
}

export async function chooseRepeatEnds(page: Page, from: string, to: string): Promise<void> {
  await dueDateDialog(page)
    .getByRole('button', { name: `Repeat ends, ${from}` })
    .click();
  await page.getByRole('menuitem', { name: to }).click();
}

export async function pressCalendarDay(calendar: Locator, date: Date): Promise<void> {
  if (date.getMonth() !== new Date().getMonth()) {
    await calendar.getByRole('button', { name: 'Show the next month' }).click();
  }
  await calendar.getByRole('button', { name: toDayLabel(date) }).click();
}

export async function removeRepeat(page: Page): Promise<void> {
  await dueDateDialog(page)
    .getByRole('button', { name: /^Repeat, / })
    .click();
  await page.getByRole('menuitem', { name: "Doesn't repeat" }).click();
}

export function endDateDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Choose the end date' });
}

export function repeatCountDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Number of times' });
}

export async function setRepeatCount(page: Page, from: string, count: string): Promise<void> {
  await chooseRepeatEnds(page, from, 'End by a repeat count');
  await expect(
    repeatCountDialog(page).getByRole('textbox', { name: 'Number of times' })
  ).toBeFocused();
  await repeatCountDialog(page)
    .getByRole('textbox', { name: 'Number of times' })
    .pressSequentially(count);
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
  await openPlan(page);
  await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();
  await addAndOpenTask(page, 'Call the bank');

  await dueRow(page).click();
  await dialog.getByLabel('Date', { exact: true }).fill(date);
  await dialog.getByLabel('Date', { exact: true }).blur();
}

export async function openHardestDueDialog(page: Page, email: string): Promise<void> {
  const dialog = dueDateDialog(page);
  const endCalendar = endDateDialog(page);

  await openDueDialogOnDate(page, email, '2027-05-10');
  await dialog.getByRole('button', { name: "Repeat, Doesn't repeat" }).click();
  await page.getByRole('menuitem', { name: /^Every weekday/ }).click();
  await chooseRepeatEnds(page, 'Endless', 'End by a date');
  await expect(endCalendar.getByText('Choose a date on or after May 10 2027')).toBeVisible();
  await endCalendar.getByRole('button', { name: 'May 30, 2027' }).click();
  await expect(endCalendar).toBeHidden();
  await expect(repeatEndsBox(page, 'On May 30 2027')).toBeVisible();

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
  await dueRow(page).click();
  await dialog.getByLabel('Date', { exact: true }).fill(date);
  await dialog.getByLabel('Date', { exact: true }).blur();
  await dialog.getByRole('button', { name: "Repeat, Doesn't repeat" }).click();
  await page.getByRole('menuitem', { name: repeat }).click();
}

export function readDueTextDecoration(page: Page): Promise<string> {
  return dueRow(page)
    .getByText(/./)
    .last()
    .evaluate(element => getComputedStyle(element).textDecorationLine);
}

export async function reopenDueDialog(page: Page): Promise<void> {
  await page.reload();
  await expect(dueRow(page)).toHaveAccessibleName(/^Due, (?!No due date)/);
  await dueRow(page).click();
  await expect(dueDateDialog(page)).toBeVisible();
}
