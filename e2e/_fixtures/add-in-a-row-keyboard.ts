import { expect, type Locator, type Page } from '@playwright/test';

export async function addThreeTasks(page: Page): Promise<void> {
  const window = page.getByRole('dialog', { name: 'Add a task' });
  const add = page.getByRole('button', { name: 'Add', exact: true });
  const field = window.getByLabel('Task title');
  await add.focus();
  await page.keyboard.press('Enter');
  await expect(field).toBeFocused();
  await addInARow(page, field, ['Water plants', 'Sweep floor', 'Pay gas']);
  await page.keyboard.press('Escape');
  await expect(window).toBeHidden();
  await expect(add).toBeFocused();
  await expect(page.getByRole('link', { name: 'Water plants', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sweep floor', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Pay gas', exact: true })).toBeVisible();
}

export async function addInARow(page: Page, field: Locator, names: string[]): Promise<void> {
  await field.fill('');

  for (const name of names) {
    await page.keyboard.type(name);
    await page.keyboard.press('Enter');
    await expect(page.getByText(`Added "${name}".`)).toBeVisible();
    await expect(field).toHaveValue('');
    await expect(field).toBeFocused();
  }
}

export async function createTagByKeyboard(page: Page): Promise<void> {
  const search = page.getByLabel('Search tags');
  await expect(page.getByRole('button', { name: 'Tags, None' })).toBeFocused();
  await page.keyboard.press('Enter');
  await search.focus();
  await page.keyboard.type('Garden');
  await page.getByRole('button', { name: 'Create "Garden"' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('checkbox', { name: 'Garden' })).toBeChecked();
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Tags, Garden' })).toBeFocused();
}
