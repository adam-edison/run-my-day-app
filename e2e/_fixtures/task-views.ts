import type { APIResponse, Page } from '@playwright/test';

const headers = { 'X-CSRF-Token': 'orpc' };

export async function createTaskView(page: Page, name: string, filter: unknown): Promise<void> {
  const created = await page.request.post('/api/task-views', { headers, data: { name } });
  checkAnswer(created, name);
  const { id } = (await created.json()) as { id: string };
  const data = { name, filter, sorts: [] };
  const updated = await page.request.patch(`/api/task-views/${id}`, { headers, data });
  checkAnswer(updated, name);
}

function checkAnswer(answer: APIResponse, name: string): void {
  if (!answer.ok()) {
    throw new Error(`The server refused the task view "${name}" with ${answer.status()}`);
  }
}
