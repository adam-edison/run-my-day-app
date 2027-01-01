import type { Page } from '@playwright/test';

import { expect } from './test-with-server';
import { checkScreen } from './screen-fit';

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

export async function checkTaskMenu(page: Page): Promise<void> {
  await checkScreen(page, 'the menu of the task', async () => {
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await expect(page.getByRole('menuitem', { name: 'Archive task' })).toBeVisible();
  });
}

export async function checkTaskSettings(page: Page): Promise<void> {
  const name = 'Announce this task when it resumes';
  await checkScreen(page, 'the settings of the task', async () => {
    await chooseInEditorMenu(page, 'Task settings');
    await expect(page.getByRole('switch', { name })).toBeVisible();
  });
  await page.getByRole('button', { name: 'Back to the task' }).click();
}

async function openEditorMenu(page: Page): Promise<void> {
  const more = page.getByRole('button', { name: 'More', exact: true }).filter({ visible: true });
  await expect(
    page.getByRole('navigation', { name: 'Breadcrumbs' }).filter({ visible: true })
  ).toBeVisible();
  await expect(() => more.click({ timeout: 1000 })).toPass();
}
