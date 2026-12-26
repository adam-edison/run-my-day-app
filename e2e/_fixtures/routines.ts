import { expect, type Locator, type Page } from '@playwright/test';

import { fillNewAccount } from './account';
import { isAbove } from './boxes';
import type { TaskRowParts } from './layout.domain';
import type { RoutineSave } from './routines.domain';
import { addTask } from './tasks';

export async function openRoutineAddWindow(page: Page): Promise<Locator> {
  const dialog = page.getByRole('dialog', { name: 'Add a routine' });
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('tab', { name: 'Routine', exact: true }).click();
  await expect(dialog.getByLabel('Routine name')).toBeFocused();
  return dialog;
}

export async function addRoutine(page: Page, name: string): Promise<void> {
  const dialog = await openRoutineAddWindow(page);
  await dialog.getByLabel('Routine name').fill(name);
  await dialog.getByLabel('Routine name').press('Enter');
  await expect(dialog).toBeHidden();
}

export async function openRoutineWithTasks(
  page: Page,
  email: string,
  titles: string[]
): Promise<void> {
  const account = { name: 'Ada', email, password: 'a-long-test-password' };
  const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
  await page.goto('/create-account');
  await fillNewAccount(page, account);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();
  await page.goto('/routines');
  await addRoutine(page, 'Morning routine');
  await page.getByRole('link', { name: 'Morning routine' }).click();
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Morning routine');
  for (const title of titles) {
    await addThroughPicker(page, title);
    await expect(entries.getByText(title, { exact: true })).toBeVisible();
  }
  await expect(page.getByText('All changes saved')).toBeVisible();
  await expect
    .poll(() =>
      isAbove(
        entries.getByRole('listitem').last(),
        page.getByRole('button', { name: 'Add a task or routine' })
      )
    )
    .toBe(true);
}

export async function addTasksAndOpenRoutine(
  page: Page,
  email: string,
  titles: string[]
): Promise<void> {
  const account = { name: 'Ada', email, password: 'a-long-test-password' };
  await page.goto('/create-account');
  await fillNewAccount(page, account);
  await page.getByRole('button', { name: 'Create account' }).click();
  for (const title of titles) {
    await addTask(page, title);
    await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible();
  }
  await page.goto('/routines');
  await addRoutine(page, 'Morning routine');
  await page.getByRole('link', { name: 'Morning routine' }).click();
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Morning routine');
}

const csrf = { 'X-CSRF-Token': 'orpc' };

export function addTaskThroughApi(
  page: Page,
  title: string,
  estimateSeconds: number
): Promise<string> {
  return addTaskWithStepsThroughApi(page, title, [estimateSeconds]);
}

export async function addTaskWithStepsThroughApi(
  page: Page,
  title: string,
  stepSeconds: number[]
): Promise<string> {
  const created = await page.request.post('/api/tasks', { headers: csrf, data: { title } });
  const { id } = await created.json();
  const steps = stepSeconds.map((estimateSeconds, index) => ({
    title: `${title} ${index + 1}`,
    estimateSeconds,
  }));
  const data = { title, steps, due: null, repeat: null, editEventId: null };
  await page.request.patch('/api/tasks/' + id, { headers: csrf, data, failOnStatusCode: true });
  return id;
}

export async function addRoutineThroughApi(
  page: Page,
  name: string,
  entries: object[]
): Promise<string> {
  const created = await page.request.post('/api/routines', { headers: csrf, data: { name } });
  const { id } = await created.json();
  await saveRoutineThroughApi(page, { id, name, entries });
  return id;
}

export function saveRoutineThroughApi(page: Page, routine: RoutineSave) {
  const { id, ...data } = routine;
  return page.request.patch('/api/routines/' + id, { headers: csrf, data });
}

export async function removeEntry(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name: 'Select tasks and routines' }).click();
  await page.getByRole('checkbox', { name: `Select ${name}` }).click();
  await page.getByRole('button', { name: 'Remove from routine' }).click();
  await page.getByRole('button', { name: 'Done' }).click();
}

export async function openEmptyRoutine(page: Page, email: string): Promise<void> {
  const account = { name: 'Ada', email, password: 'a-long-test-password' };
  await page.goto('/create-account');
  await fillNewAccount(page, account);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('No tasks yet.')).toBeVisible();
  await page.goto('/routines');
  await addRoutine(page, 'Morning routine');
  await page.getByRole('link', { name: 'Morning routine' }).click();
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Morning routine');
}

export async function openTasksPage(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Back to routines' }).click();
  await page.getByRole('tab', { name: /Tasks/ }).click();
  await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible();
}

export function toDailyEntryParts(page: Page, title: string): TaskRowParts {
  const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
  const row = entries.getByRole('listitem', { name: title, exact: true });
  const due = row.getByRole('img', { name: 'Today', exact: true });
  const repeat = row.getByRole('img', { name: 'Repeats daily', exact: true });
  return {
    row,
    lines: [
      [row.getByText(title, { exact: true })],
      [due.getByText('Today', { exact: true }), row.getByText('1 step · 5 min')],
      [repeat.locator('svg'), repeat.getByText('daily', { exact: true })],
    ],
  };
}

export async function openAddPicker(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Add a task or routine' }).click();
  await expect(page.getByRole('combobox', { name: 'Task or routine' })).toBeFocused();
}

export async function addThroughPicker(page: Page, text: string): Promise<void> {
  const field = page.getByRole('combobox', { name: 'Task or routine' });
  await openAddPicker(page);
  await field.fill(text);
  await field.press('Enter');
  await expect(field).toBeHidden();
}
