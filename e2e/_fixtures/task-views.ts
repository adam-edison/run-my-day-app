import type { APIResponse, Page } from '@playwright/test';

const headers = { 'X-CSRF-Token': 'orpc' };

export async function createEmptyTaskView(page: Page, name: string): Promise<string> {
  const created = await page.request.post('/api/task-views', { headers, data: { name } });
  checkAnswer(created, name);
  const { id } = (await created.json()) as { id: string };
  return id;
}

export async function createTaskView(page: Page, name: string, filter: unknown): Promise<string> {
  const id = await createEmptyTaskView(page, name);
  const data = { filter, sorts: [] };
  const updated = await page.request.patch(`/api/task-views/${id}`, { headers, data });
  checkAnswer(updated, name);
  return id;
}

function checkAnswer(answer: APIResponse, name: string): void {
  if (!answer.ok()) {
    throw new Error(`The server refused the task view "${name}" with ${answer.status()}`);
  }
}
