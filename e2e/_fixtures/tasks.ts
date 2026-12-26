import { expect, type Locator, type Page } from '@playwright/test';

import type { TaskProgress } from './saved-task.domain';
import { openStep } from './step-list';

const csrf = { 'X-CSRF-Token': 'orpc' };

export async function addAndOpenTask(page: Page, title: string): Promise<void> {
  await addReadyTask(page, title);
  await page.getByRole('link', { name: title, exact: true }).click();
  await expect(page).toHaveURL(/\/tasks\/[0-9a-f-]{36}$/);
}

export async function openAddWindow(page: Page): Promise<Locator> {
  const dialog = page.getByRole('dialog', { name: 'Capture a task' });
  await page.getByRole('button', { name: 'Quick capture a task' }).click();
  await expect(dialog.getByLabel('Task title')).toBeFocused();
  return dialog;
}

export async function addTask(page: Page, title: string): Promise<void> {
  const dialog = await openAddWindow(page);
  await dialog.getByLabel('Task title').fill(title);
  await dialog.getByLabel('Task title').press('Enter');
  await expect(dialog).toBeHidden();
}

export async function addReadyTask(page: Page, title: string): Promise<void> {
  const dialog = await openAddWindow(page);
  await dialog.getByLabel('Task title').fill(title);
  await page.getByRole('button', { name: 'Status, Inbox' }).click();
  await page.getByRole('menuitem', { name: 'Ready' }).click();
  await expect(page.getByRole('menu', { name: 'Status' })).toHaveCount(0);
  await dialog.getByLabel('Task title').press('Enter');
  await expect(dialog).toBeHidden();
}

export async function chooseStatus(page: Page, from: string, to: string): Promise<void> {
  await page.getByRole('button', { name: `Status, ${from}` }).click();
  await page.getByRole('menuitem', { name: to }).click();
}

export async function completeAllSteps(page: Page, status: string): Promise<void> {
  await chooseStatus(page, status, 'Done');
  await page.getByRole('button', { name: 'Complete all steps' }).click();
}

export async function openHistory(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('tablist', { name: 'Areas' }).getByRole('tab', { name: 'Progress' }).click();
}

export async function openPlan(page: Page): Promise<void> {
  await page.getByRole('tablist', { name: 'Areas' }).getByRole('tab', { name: 'Plan' }).click();
}

export async function readTaskTitlesThroughApi(page: Page): Promise<string[]> {
  const response = await page.request.get('/api/tasks', { headers: csrf });
  const tasks: { title: string }[] = await response.json();
  return tasks.map(task => task.title);
}

export function recordOperationIds(page: Page, url: string): string[] {
  const operationIds: string[] = [];
  page.on('request', request => {
    if (request.url().endsWith(url)) {
      operationIds.push(request.postDataJSON().json.operationId);
    }
  });
  return operationIds;
}

export async function readTaskThroughApi(page: Page, id: string): Promise<TaskProgress> {
  const response = await page.request.get('/api/tasks/' + id, { headers: csrf });
  return response.json();
}

export async function completeTaskThroughApi(page: Page, id: string): Promise<void> {
  await page.request.post(`/api/tasks/${id}/complete`, { headers: csrf, failOnStatusCode: true });
}

export async function markStepDoneThroughApi(
  page: Page,
  { id, stepId, timeSpentSeconds }: { id: string; stepId: string; timeSpentSeconds: number }
): Promise<void> {
  await page.request.post(`/api/tasks/${id}/steps/${stepId}/done`, {
    headers: csrf,
    data: { timeSpentSeconds },
    failOnStatusCode: true,
  });
}

export async function saveTaskStepsThroughApi(
  page: Page,
  { id, title, steps }: { id: string; title: string; steps: object[] }
): Promise<void> {
  const data = { title, steps, due: null, repeat: null, editEventId: null };
  await page.request.patch('/api/tasks/' + id, { headers: csrf, data, failOnStatusCode: true });
}

export async function addTaskWithLoopedStepsThroughApi(
  page: Page,
  title: string,
  steps: object[]
): Promise<string> {
  const created = await page.request.post('/api/tasks', { headers: csrf, data: { title } });
  const { id } = await created.json();
  await saveTaskStepsThroughApi(page, { id, title, steps });
  return id;
}

export async function setStepLoops(
  page: Page,
  { stepTitle, from, to }: { stepTitle: string; from: number; to: number }
): Promise<void> {
  const dialog = page.getByRole('dialog', { name: 'Step loops' });
  const name = `Change the loop count of ${stepTitle}, ${from} loops`;
  await openStep(page, stepTitle);
  await page.getByRole('button', { name }).click();
  await expect(dialog).toBeVisible();
  await page.keyboard.type(String(to));
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
}

export function readStepTitles(page: Page): Promise<string[]> {
  return page
    .getByRole('list', { name: 'Steps' })
    .getByLabel(/^(Step \d+|Group name)$/)
    .evaluateAll(names =>
      names.map(name => ('value' in name ? String(name.value) : (name.textContent ?? '')))
    );
}

export async function readTaskStatusesThroughApi(page: Page): Promise<Record<string, string>> {
  const response = await page.request.get('/api/tasks', { headers: csrf });
  const tasks: { title: string; status: string }[] = await response.json();
  return Object.fromEntries(tasks.map(task => [task.title, task.status]));
}
