import { expect, type Locator, type Page } from '@playwright/test';

export async function openViews(page: Page): Promise<Locator> {
  const drawer = page.getByRole('dialog', { name: 'Choose a view' });
  await page.getByRole('button', { name: /^View, / }).click();
  await expect(drawer).toBeVisible();
  return drawer;
}

export async function chooseView(page: Page, name: string): Promise<void> {
  const drawer = await openViews(page);
  await drawer.getByRole('button', { name, exact: true }).click();
  await expect(drawer).toBeHidden();
}

export async function openFilters(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: /^Filter/ }).click();
  const filters = page.getByLabel('Filters', { exact: true });
  await expect(filters).toBeVisible();
  return filters;
}

export async function openSorts(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: /^Sort/ }).click();
  const sorts = page.getByLabel('Sorts', { exact: true });
  await expect(sorts).toBeVisible();
  return sorts;
}

export async function openLimit(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: /^Limit/ }).click();
  const limits = page.getByRole('radiogroup', { name: 'Limit by' });
  const focusedSheet = page.locator('[role="dialog"]:focus-within').filter({ has: limits });
  await expect(limits).toBeVisible();
  await expect(focusedSheet.first()).toBeVisible();
  return limits;
}

export async function closeSheet(page: Page): Promise<void> {
  const sheet = page.getByRole('dialog', { name: /^(Filter|Sort|Limit)$/ });
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(sheet).toBeHidden();
}

export async function showDoneAndCanceled(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByText('Show Done and Canceled tasks', { exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu', { name: 'More' })).toBeHidden();
}
