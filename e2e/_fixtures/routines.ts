import { expect, type Page } from '@playwright/test';

import { fillNewAccount } from './account';
import { isAbove } from './boxes';

export async function openRoutineWithTasks(
  page: Page,
  email: string,
  titles: string[]
): Promise<void> {
  const account = { name: 'Ada', email, password: 'a-long-test-password' };
  const taskField = page.getByLabel('Task title');
  const entries = page.getByRole('list', { name: 'Tasks in this routine' });
  await page.goto('/create-account');
  await fillNewAccount(page, account);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(taskField).toBeVisible();
  await page.goto('/routines');
  await page.getByLabel('Routine name').fill('Morning routine');
  await page.getByLabel('Routine name').press('Enter');
  await page.getByRole('link', { name: 'Morning routine' }).click();
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Morning routine');
  for (const title of titles) {
    await taskField.fill(title);
    await taskField.press('Enter');
    await expect(entries.getByText(title, { exact: true })).toBeVisible();
  }
  await expect(page.getByText('All changes saved')).toBeVisible();
  await expect
    .poll(() =>
      isAbove(entries.getByRole('listitem').last(), page.getByRole('form', { name: 'Add a task' }))
    )
    .toBe(true);
}

export async function addTasksAndOpenRoutine(
  page: Page,
  email: string,
  titles: string[]
): Promise<void> {
  const account = { name: 'Ada', email, password: 'a-long-test-password' };
  const taskField = page.getByLabel('Task title');
  await page.goto('/create-account');
  await fillNewAccount(page, account);
  await page.getByRole('button', { name: 'Create account' }).click();
  for (const title of titles) {
    await taskField.fill(title);
    await taskField.press('Enter');
    await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
  }
  await page.goto('/routines');
  await page.getByLabel('Routine name').fill('Morning routine');
  await page.getByLabel('Routine name').press('Enter');
  await page.getByRole('link', { name: 'Morning routine' }).click();
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Morning routine');
}
