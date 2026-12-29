import { expect, type Locator, type Page } from '@playwright/test';

import { isAbove } from './boxes';
import { dayFromToday, toIsoDate } from './dates';
import { dueDateDialog } from './due';
import { addTask } from './routine-run';
import { checkScreen } from './screen-fit';
import { openPlan } from './tasks';

export async function checkTimeZoneInDueDialog(page: Page): Promise<void> {
  const dialog = dueDateDialog(page);

  await checkScreen(page, 'the time zones to choose from', async () => {
    await dialog.getByLabel('Time', { exact: true }).fill('23:45');
    await dialog.getByRole('button', { name: 'Time zone, Wherever I am' }).click();
    await expect(timeZoneSheet(page).getByRole('radio', { name: 'Wherever I am' })).toBeVisible();
  });

  await checkScreen(page, 'the due dialog in another time zone, with every row', async () => {
    await timeZoneSheet(page).getByLabel('Search time zones').fill('port-au-prince');
    await timeZoneSheet(page)
      .getByRole('radio', { name: /Port-au-Prince/ })
      .click();
    const button = dialog.getByRole('button', { name: 'Time zone, Port-au-Prince' });
    const line = dialog.getByText(/^Jun 1 2027 \d\d:45 in /);
    await expect(line).toBeVisible();
    expect(await isAbove(line, button)).toBe(true);
    expect(await isAbove(button, dialog.getByRole('button', { name: /^Repeat, / }))).toBe(true);
  });
  await dialog.getByLabel('Time', { exact: true }).fill('');
}

export async function checkDueTimeAfterZoneChange(page: Page): Promise<void> {
  const title = 'Call the Tokyo client';
  const date = toIsoDate(dayFromToday(30));
  const due = { date, time: '14:00', timeZone: 'Asia/Tokyo', isOptional: false };
  await addTask(page, { title, due, steps: [{ title: 'Call', estimateSeconds: 60 }] });

  await chooseSettingsTimeZone(page, 'Tokyo');
  await openPlan(page);
  await expect(page.getByRole('link', { name: new RegExp(`^${title}, .* 14:00`) })).toBeVisible();

  await chooseSettingsTimeZone(page, 'Mumbai');
  await openPlan(page);
  await expect(page.getByRole('link', { name: new RegExp(`^${title}, .* 10:30`) })).toBeVisible();
}

async function chooseSettingsTimeZone(page: Page, city: string): Promise<void> {
  await page.goto('/settings/day-and-time');
  await page.getByRole('button', { name: /^Time zone, / }).click();
  await timeZoneSheet(page).getByLabel('Search time zones').fill(city);
  const saved = page.waitForResponse('**/rpc/dayAndTime/**');
  await timeZoneSheet(page)
    .getByRole('radio', { name: new RegExp(`${city}$`) })
    .click();
  await saved;
}

function timeZoneSheet(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Time zone' });
}
