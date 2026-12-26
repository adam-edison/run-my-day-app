import type { Page } from '@playwright/test';

import { expect } from './test-with-server';

export async function openAdd(page: Page, kind: 'Step' | 'Step group' | 'Task'): Promise<void> {
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('tab', { name: kind, exact: true }).click();
}

export async function addToSteps(
  page: Page,
  kind: 'Step' | 'Step group',
  name: string
): Promise<void> {
  const isGroup = kind === 'Step group';
  await openAdd(page, kind);
  await fillNewStep(page, { isGroup, name });
}

export async function fillNewStep(
  page: Page,
  { isGroup = false, name }: { isGroup?: boolean; name: string }
): Promise<void> {
  const form = page.getByRole('dialog', { name: isGroup ? 'Add a step group' : 'Add a step' });
  await form.getByRole('textbox', { name: isGroup ? 'Group name' : 'Step name' }).fill(name);
  await form.getByRole('button', { name: isGroup ? 'Add step group' : 'Add step' }).click();
  await expect(form).toBeHidden();
}

export async function openStep(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name: `Settings of ${name}`, exact: true }).click();
  await expect(page.getByRole('button', { name: 'Back to the task' })).toBeVisible();
}

export async function closeStep(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Back to the task' }).click();
  await expect(page.getByRole('heading', { name: 'Steps', exact: true })).toBeVisible();
}

export async function renameItem(page: Page, from: string, to: string): Promise<void> {
  await openStep(page, from);
  await page.getByRole('textbox', { name: /^(Step|Group) name$/ }).fill(to);
  await closeStep(page);
}

export async function setLength(
  page: Page,
  { name, digits }: { name: string; digits: string }
): Promise<void> {
  const dialog = page.getByRole('dialog', { name: 'Step length' });
  await openStep(page, name);
  await page.getByRole('button', { name: /^Length, / }).click();
  await expect(dialog.getByLabel('Length', { exact: true })).toBeFocused();
  await page.keyboard.type(digits);
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await closeStep(page);
}

export async function setLoops(
  page: Page,
  { name, to }: { name: string; to: number }
): Promise<void> {
  const dialog = page.getByRole('dialog', { name: /^(Step|Group) loops$/ });
  await openStep(page, name);
  await page.getByRole('button', { name: /^Loops, / }).click();
  await expect(dialog).toBeVisible();
  await page.keyboard.type(String(to));
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await closeStep(page);
}

export async function moveRow(page: Page, name: string, way: 'up' | 'down'): Promise<void> {
  await page.getByLabel(`Move ${name}`, { exact: true }).focus();
  await page.keyboard.press(way === 'up' ? 'Alt+ArrowUp' : 'Alt+ArrowDown');
}
