import { expect, type Page } from '@playwright/test';

import { pressTabUntilFocused } from './repeat-count';

export async function limitViewByKeyboard(page: Page): Promise<void> {
  const more = page.getByRole('button', { name: 'More', exact: true });
  const tasks = page.getByRole('radio', { name: 'Tasks', exact: true });
  const limit = page.getByRole('textbox', { name: 'Limit', exact: true });
  await more.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Filter' })).toBeFocused();
  await page.getByRole('menuitem', { name: 'Limit' }).focus();
  await page.keyboard.press('Enter');
  await pressTabUntilFocused(page, tasks);
  await page.keyboard.press('Space');
  await expect(tasks).toBeChecked();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(limit).toBeFocused();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('2');
  await page.keyboard.press('Escape');
  await expect(tasks).toBeHidden();
  await expect(more).toBeFocused();
  await expect(page.getByRole('button', { name: '2 tasks', exact: true })).toBeVisible();
}

export async function deleteViewByKeyboard(page: Page): Promise<void> {
  const viewTitle = page.getByRole('button', { name: /^View, / });
  const rename = page.getByRole('dialog', { name: 'Rename view' });
  const question = page.getByRole('dialog', { name: 'Delete this view?' });
  const more = page.getByRole('button', { name: 'More for My order' });
  await viewTitle.focus();
  await page.keyboard.press('Enter');
  await more.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(rename.getByLabel('Name')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(rename).toBeHidden();
  await expect(viewTitle).toBeFocused();
  await page.keyboard.press('Enter');
  await more.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeFocused();
  await page.getByRole('menuitem', { name: 'Delete' }).focus();
  await page.keyboard.press('Enter');
  await question.getByRole('button', { name: 'Delete', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(question).toBeHidden();
  await expect(viewTitle).toBeFocused();
}
