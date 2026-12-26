import type { Page } from '@playwright/test';

import { expect } from './test-with-server';

export async function addToSteps(page: Page, choice: 'Step' | 'Step group'): Promise<void> {
  await page.getByRole('button', { name: 'Add a step' }).click();
  await page.getByRole('menuitem', { name: choice, exact: true }).click();
}

export async function openStep(page: Page, name: string): Promise<void> {
  const settings = page.getByRole('button', { name: `Settings of ${name}`, exact: true });
  const loops = page.getByRole('button', { name: `Change the loop count of ${name}, ` });
  await expect(settings).toBeVisible();
  if ((await loops.count()) === 0) {
    await settings.press('Enter');
  }
}

export async function pressRow(page: Page, name: string): Promise<void> {
  await page
    .getByRole('button', { name: `Settings of ${name}`, exact: true })
    .click({ position: { x: 265, y: 20 } });
}

export async function moveRow(page: Page, name: string, way: 'up' | 'down'): Promise<void> {
  await page.getByLabel(`Move ${name}`, { exact: true }).focus();
  await page.keyboard.press(way === 'up' ? 'Alt+ArrowUp' : 'Alt+ArrowDown');
}
