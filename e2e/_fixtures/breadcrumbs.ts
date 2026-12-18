import { expect, type Page } from '@playwright/test';

import { createAccount } from './account';
import type { NestedRoutines } from './breadcrumbs.domain';
import { addRoutineThroughApi, addTaskThroughApi } from './routines';

export async function addNestedRoutines(page: Page, email: string): Promise<NestedRoutines> {
  await createAccount(page, email);
  const wipe = await addTaskThroughApi(page, 'Wipe counters', 300);
  const kitchen = await addRoutineThroughApi(page, 'Kitchen routine', [{ taskId: wipe }]);
  const cleaning = await addRoutineThroughApi(page, 'Cleaning routine', [{ routineId: kitchen }]);
  const house = await addRoutineThroughApi(page, 'House reset', [{ routineId: cleaning }]);
  return { house, cleaning, kitchen };
}

export async function openIncluded(page: Page, name: string): Promise<void> {
  await page.getByRole('link', { name: new RegExp(`^${name}, Included routine`) }).click();
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
}

export async function openKitchenFromRoutines(page: Page): Promise<void> {
  await page.goto('/routines');
  await page.getByRole('link', { name: 'House reset' }).click();
  await expect(page.getByRole('heading', { name: 'House reset', exact: true })).toBeVisible();
  await openIncluded(page, 'Cleaning routine');
  await openIncluded(page, 'Kitchen routine');
}

export async function openWipeFromKitchen(page: Page): Promise<void> {
  await page.getByRole('link', { name: /^Wipe counters/ }).click();
  await expect(page.getByRole('heading', { name: 'Wipe counters', exact: true })).toBeVisible();
}

export function readCrumbNames(page: Page): Promise<string[]> {
  return page.getByRole('navigation', { name: 'Breadcrumbs' }).getByRole('link').allInnerTexts();
}
