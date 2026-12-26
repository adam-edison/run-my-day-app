import type { APIResponse, Page } from '@playwright/test';

import type { TaskViewAnswer } from './task-views.domain';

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

export async function renameTaskViewElsewhere(page: Page, id: string, name: string): Promise<void> {
  const renamed = await page.request.patch(`/api/task-views/${id}/name`, {
    headers,
    data: { name },
  });
  checkAnswer(renamed, name);
}

export async function deleteTaskViewElsewhere(page: Page, id: string): Promise<void> {
  const deleted = await page.request.delete(`/api/task-views/${id}`, { headers });
  checkAnswer(deleted, id);
}

export async function listTaskViewNames(page: Page): Promise<string[]> {
  const listed = await page.request.get('/api/task-views', { headers });
  checkAnswer(listed, 'list');
  const views = (await listed.json()) as { name: string }[];
  return views.map(view => view.name);
}

export async function readTaskViewSorts(page: Page, name: string): Promise<string[]> {
  const listed = await page.request.get('/api/task-views', { headers });
  checkAnswer(listed, 'list');
  const views = (await listed.json()) as TaskViewAnswer[];
  const view = views.find(item => item.name === name);
  return (view?.sorts ?? []).map(sort => `${sort.property} ${sort.direction}`);
}

function checkAnswer(answer: APIResponse, name: string): void {
  if (!answer.ok()) {
    throw new Error(`The server refused the task view "${name}" with ${answer.status()}`);
  }
}
