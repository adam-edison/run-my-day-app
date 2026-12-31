import { expect, type Page } from '@playwright/test';

import { openViews } from './task-view-tools';

export async function useTasksByTouch(page: Page): Promise<void> {
  const rows = page.getByRole('list', { name: 'Tasks', exact: true }).getByRole('link');
  const addWindow = page.getByRole('dialog', { name: 'Add a task' });
  const menu = page.getByRole('menu', { name: 'More' });
  const title = addWindow.getByLabel('Task title');
  for (const opener of ['Add a task', 'Add']) {
    await page.getByRole('button', { name: opener, exact: true }).tap();
    await title.fill('Buy milk');
    await addWindow.getByRole('button', { name: 'Add task' }).tap();
    await expect(addWindow.getByText('Added "Buy milk".')).toBeVisible();
    await expect(title).toHaveValue('');
    await expect(title).toBeFocused();
    await addWindow.getByRole('button', { name: 'Close' }).tap();
    await expect(addWindow).toBeHidden();
  }
  await expect(rows).toHaveText(['Buy milk', 'Buy milk']);

  const drawer = await openViews(page);
  await page.touchscreen.tap(370, 400);
  await expect(drawer).toBeHidden();
  await page.getByRole('button', { name: 'More', exact: true }).tap();
  await expect(menu).toBeVisible();
  await page.touchscreen.tap(100, 500);
  await expect(menu).toBeHidden();

  await moveTaskToTomorrow(page);
}

async function moveTaskToTomorrow(page: Page): Promise<void> {
  const rows = page.getByRole('list', { name: 'Tasks', exact: true }).getByRole('link');
  const title = page.getByLabel('Title', { exact: true });
  const taskMenu = page.getByRole('dialog', { name: 'Buy milk' });
  await rows.last().click({ button: 'right' });
  await expect(taskMenu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(taskMenu).toBeHidden();
  await rows.last().click({ button: 'right' });
  await taskMenu.getByRole('menuitem', { name: 'Tomorrow' }).tap();
  await expect(page.getByText(/^Due Tomorrow \(/)).toBeVisible();

  await rows.last().tap();
  await expect(title).toHaveValue('Buy milk');
  const address = page.url();
  await page.goBack();
  await expect(rows).toHaveCount(2);
  await page.goForward();
  await expect(title).toHaveValue('Buy milk');
  expect(page.url()).toBe(address);
  await page.goBack();
  await page.getByRole('button', { name: 'Undo', exact: true }).tap();
  await expect(rows).toHaveText(['Buy milk', 'Buy milk']);
  await page.getByRole('button', { name: 'Redo', exact: true }).tap();
  await expect(rows).toHaveText(['Buy milk', 'Buy milkTomorrow']);
  await page.reload();
  await expect(rows).toHaveText(['Buy milk', 'Buy milkTomorrow']);
}
