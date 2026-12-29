import { expect, type Locator, type Page } from '@playwright/test';

export async function openRoutineAddWindow(page: Page): Promise<Locator> {
  const dialog = page.getByRole('dialog', { name: 'Add a routine' });
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('tab', { name: 'Routine', exact: true }).click();
  await expect(dialog.getByLabel('Routine name')).toBeFocused();
  return dialog;
}

export async function openAddPicker(
  page: Page,
  input: 'mouse' | 'keyboard' = 'mouse'
): Promise<void> {
  const opener = page.getByRole('button', { name: 'Add a task, routine, or view' });
  await (input === 'mouse' ? opener.click() : opener.press('Enter'));
  await expect(page.getByRole('combobox', { name: 'Task, routine, or view' })).toBeFocused();
}
