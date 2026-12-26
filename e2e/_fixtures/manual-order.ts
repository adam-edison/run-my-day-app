import { expect, type Locator, type Page } from '@playwright/test';

import { readBox } from './boxes';
import { closeSheet, openSorts } from './task-view-tools';

export function findTaskRows(page: Page): Locator {
  return page.getByRole('list', { name: 'Tasks', exact: true }).getByRole('link');
}

export function findHandles(page: Page): Locator {
  return page.getByRole('list', { name: 'Tasks', exact: true }).getByLabel(/^Move /);
}

export async function chooseSortField(page: Page, from: string, to: string): Promise<Locator> {
  const sorts = await openSorts(page);
  await sorts.getByRole('button', { name: `Sort field, ${from}` }).click();
  await page.getByRole('menuitem', { name: to, exact: true }).click();
  return sorts;
}

export async function addFirstSort(page: Page): Promise<Locator> {
  const sorts = await openSorts(page);
  await sorts.getByRole('button', { name: 'Add sort' }).click();
  return sorts;
}

export async function makeViewManual(page: Page): Promise<void> {
  const sorts = await addFirstSort(page);
  await sorts.getByRole('button', { name: 'Sort field, Title' }).click();
  await page.getByRole('menuitem', { name: 'Manual', exact: true }).click();
  await closeSheet(page);
  await expect(findHandles(page).first()).toBeVisible();
}

export async function dragTaskOnto(page: Page, title: string, onto: string): Promise<void> {
  const from = await readBox(page.getByLabel(`Move ${title}`, { exact: true }));
  const to = await readBox(page.getByLabel(`Move ${onto}`, { exact: true }));
  const x = from.x + from.width / 2;
  await page.mouse.move(x, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(x, to.y + to.height / 2, { steps: 10 });
  await page.mouse.up();
  await expect(page.getByLabel(`Move ${title}`, { exact: true })).toHaveCount(1);
}
