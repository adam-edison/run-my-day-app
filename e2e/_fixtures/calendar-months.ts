import { expect, type Locator, type Page } from '@playwright/test';

import { endDateDialog } from './due';
import { checkScreen } from './screen-fit';

export async function chooseMonthByKeyboard(page: Page, calendar: Locator): Promise<void> {
  const years = calendarList(page, 'Choose a year');
  const months = calendarList(page, 'Choose a month in 2100');

  await calendarTitle(calendar, 'January 2099').focus();
  await page.keyboard.press('Enter');
  await expect(years.getByRole('radio', { name: '2099' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(calendarTitle(calendar, 'January 2099')).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(years.getByRole('radio', { name: '2099' })).toBeFocused();
  await expectEveryChoiceInView(years, 11);
  await page.keyboard.press('Tab');
  await expect(years.getByRole('radio', { name: '2100' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(months.getByRole('radio', { name: 'January' })).toBeFocused();
  await expectEveryChoiceInView(months, 12);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(calendarTitle(calendar, 'February 2100')).toBeFocused();
}

export async function checkEndDateMonths(page: Page): Promise<void> {
  const calendar = endDateDialog(page);

  await checkScreen(page, 'the years of the end date calendar', async () => {
    await calendarTitle(calendar, 'May 2038').click();
    await expectEveryChoiceInView(calendarList(page, 'Choose a year'), 11);
  });

  await checkScreen(page, 'the months of the end date calendar', async () => {
    await page.getByRole('radio', { name: '2039' }).click();
    await expectEveryChoiceInView(calendarList(page, 'Choose a month in 2039'), 12);
  });

  await checkScreen(page, 'the end date calendar with its longest title', async () => {
    await page.getByRole('radio', { name: 'September' }).click();
    await expect(calendarTitle(calendar, 'September 2039')).toBeVisible();
  });
}

async function expectEveryChoiceInView(list: Locator, count: number): Promise<void> {
  const choices = list.getByRole('radio');

  await expect(choices).toHaveCount(count);
  await expect(choices.first()).toBeInViewport({ ratio: 1 });
  await expect(choices.last()).toBeInViewport({ ratio: 1 });
}

function calendarTitle(calendar: Locator, title: string): Locator {
  return calendar.getByRole('button', { name: `${title}, choose a year and a month` });
}

function calendarList(page: Page, title: string): Locator {
  return page.getByRole('dialog', { name: title });
}
