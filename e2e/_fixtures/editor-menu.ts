import type { Page } from '@playwright/test';

import { expect } from './test-with-server';

export async function openEditorMenu(page: Page): Promise<void> {
  const more = page.getByRole('button', { name: 'More', exact: true }).filter({ visible: true });
  await expect(
    page.getByRole('navigation', { name: 'Breadcrumbs' }).filter({ visible: true })
  ).toBeVisible();
  await expect(() => more.click({ timeout: 1000 })).toPass();
}

export async function chooseInEditorMenu(page: Page, name: string): Promise<void> {
  const item = page.getByRole('menuitem', { name, exact: true });
  await openEditorMenu(page);
  await expect(page.getByRole('menu', { name: 'More' })).toBeVisible();
  if ((await item.count()) === 0) {
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu', { name: 'More' })).toHaveCount(0);
    await openEditorMenu(page);
  }
  await item.click();
}

export async function expectInEditorMenu(page: Page, name: string): Promise<void> {
  await openEditorMenu(page);
  await expect(page.getByRole('menuitem', { name, exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu', { name: 'More' })).toHaveCount(0);
}
