import type { APIResponse, Page } from '@playwright/test';

const headers = { 'X-CSRF-Token': 'orpc' };

export async function createTaskView(page: Page, name: string, filter: unknown): Promise<string> {
  const created = await page.request.post('/api/task-views', { headers, data: { name } });
  checkAnswer(created, name);
  const { id } = (await created.json()) as { id: string };
  const data = { filter, sorts: [] };
  const updated = await page.request.patch(`/api/task-views/${id}`, { headers, data });
  checkAnswer(updated, name);
  return id;
}

export async function listTaskViewNames(page: Page): Promise<string[]> {
  const listed = await page.request.get('/api/task-views', { headers });
  checkAnswer(listed, 'list');
  const views = (await listed.json()) as { name: string }[];
  return views.map(view => view.name);
}

function checkAnswer(answer: APIResponse, name: string): void {
  if (!answer.ok()) {
    throw new Error(`The server refused the task view "${name}" with ${answer.status()}`);
  }
}
