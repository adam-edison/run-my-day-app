import { expect, type Locator, type Page } from '@playwright/test';

import { isAbove } from './boxes';
import { dueDateDialog } from './due';
import { checkScreen } from './screen-fit';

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

function timeZoneSheet(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Time zone' });
}
