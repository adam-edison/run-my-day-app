import { expect, type Locator, type Page } from '@playwright/test';

const csrf = { 'X-CSRF-Token': 'orpc' };

export async function addAndOpenTask(page: Page, title: string): Promise<void> {
  await addTask(page, title);
  await page.getByRole('link', { name: title, exact: true }).click();
  await expect(page).toHaveURL(/\/tasks\/[0-9a-f-]{36}$/);
}

export async function openAddWindow(page: Page): Promise<Locator> {
  const dialog = page.getByRole('dialog', { name: 'Add a task' });
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(dialog.getByLabel('Task title')).toBeFocused();
  return dialog;
}

export async function addTask(page: Page, title: string): Promise<void> {
  const dialog = await openAddWindow(page);
  await dialog.getByLabel('Task title').fill(title);
  await dialog.getByRole('button', { name: 'Add task' }).click();
  await expect(dialog.getByText(`Added "${title}".`)).toBeVisible();
  await dialog.getByRole('button', { name: 'Close' }).click();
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

export async function openPlan(page: Page): Promise<void> {
  await page.getByRole('tablist', { name: 'Areas' }).getByRole('tab', { name: 'Plan' }).click();
}

export async function readTaskTitlesThroughApi(page: Page): Promise<string[]> {
  const response = await page.request.get('/api/tasks', { headers: csrf });
  const tasks: { title: string }[] = await response.json();
  return tasks.map(task => task.title);
}

export async function completeTaskThroughApi(page: Page, id: string): Promise<void> {
  await page.request.post(`/api/tasks/${id}/complete`, { headers: csrf, failOnStatusCode: true });
}

export async function changeTaskThroughApi(page: Page, id: string, data: object): Promise<void> {
  await page.request.patch('/api/tasks/' + id, { headers: csrf, data, failOnStatusCode: true });
}

export function readStepTitles(page: Page): Promise<string[]> {
  return page
    .getByRole('list', { name: 'Steps' })
    .getByLabel(/^(Step \d+|Group name)$/)
    .allTextContents();
}
