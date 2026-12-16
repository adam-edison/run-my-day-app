import { expect, type Page } from '@playwright/test';

export async function addAndOpenTask(page: Page, title: string): Promise<void> {
  await addReadyTask(page, title);
  await page.getByRole('link', { name: title, exact: true }).click();
}

export async function addReadyTask(page: Page, title: string): Promise<void> {
  await page.getByLabel('Task title').fill(title);
  await page.getByRole('button', { name: 'Status, Inbox' }).click();
  await page.getByRole('menuitem', { name: 'Ready' }).click();
  await expect(page.getByRole('menu', { name: 'Status' })).toHaveCount(0);
  await page.getByLabel('Task title').press('Enter');
}

export async function completeAllSteps(page: Page, status: string): Promise<void> {
  await page.getByRole('button', { name: `Status, ${status}` }).click();
  await page.getByRole('menuitem', { name: 'Done' }).click();
  await page.getByRole('button', { name: 'Complete all steps' }).click();
}

export async function openHistory(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('tablist', { name: 'Areas' }).getByRole('tab', { name: 'Progress' }).click();
}

export async function openPlan(page: Page): Promise<void> {
  await page.getByRole('tablist', { name: 'Areas' }).getByRole('tab', { name: 'Plan' }).click();
}
