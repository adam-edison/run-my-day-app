import { expect, type Page } from '@playwright/test';

import { isTextWholeOnOneLine } from './boxes';
import { chooseInMenu } from './library';
import { checkScreen } from './screen-fit';
import { closeSheet, openFilters } from './task-view-tools';

export async function checkEmptyRangeScreen(page: Page): Promise<void> {
  const filters = page.getByLabel('Filters', { exact: true });

  await checkScreen(page, 'an empty range of BPM', async () => {
    await openFilters(page);
    await filters.getByRole('button', { name: 'Add filter' }).click();
    await chooseInMenu(filters.getByRole('button', { name: /^Field/ }), 'BPM');
    await chooseInMenu(filters.getByRole('button', { name: /^Condition/ }), 'is between');
    await expect(filters.getByRole('textbox')).toHaveCount(2);
  });
  await filters.getByRole('button', { name: 'Remove filter BPM is between' }).click();
  await closeSheet(page);
}

export async function checkLongRangesScreen(page: Page): Promise<void> {
  const filters = page.getByLabel('Filters', { exact: true });
  const boxes = filters.getByRole('textbox');

  await checkScreen(page, 'ranges of length with long numbers in every group', async () => {
    for (const field of await filters.getByRole('button', { name: /^Field/ }).all()) {
      await chooseInMenu(field, 'Length');
    }
    for (const condition of await filters.getByRole('button', { name: /^Condition/ }).all()) {
      await chooseInMenu(condition, 'is between');
      expect(await isTextWholeOnOneLine(condition)).toBe(true);
    }
    for (const box of await boxes.all()) {
      await box.fill('123456789.5');
    }
    await expect(boxes).toHaveCount(4);
  });
}
