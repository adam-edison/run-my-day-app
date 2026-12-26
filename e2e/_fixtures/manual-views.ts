import type { Page } from '@playwright/test';

import type { TaskViewAnswer } from './task-views.domain';

const headers = { 'X-CSRF-Token': 'orpc' };

export async function createManualView(
  page: Page,
  name: string,
  taskIds: string[]
): Promise<string> {
  const created = await page.request.post('/api/task-views', {
    headers,
    data: {
      name,
      filter: { type: 'group', match: 'all', conditions: [] },
      sorts: [{ property: 'manual', direction: 'ascending' }],
      manualOrder: taskIds,
    },
    failOnStatusCode: true,
  });
  const { id } = (await created.json()) as { id: string };
  return id;
}

export async function readServerOrder(page: Page, name: string): Promise<string[]> {
  const listedViews = await page.request.get('/api/task-views', { headers });
  const listedTasks = await page.request.get('/api/tasks', { headers });
  const views = (await listedViews.json()) as TaskViewAnswer[];
  const tasks = (await listedTasks.json()) as { id: string; title: string }[];
  const view = views.find(item => item.name === name);
  const order = view?.manualOrder ?? [];
  return order.map(id => tasks.find(task => task.id === id)?.title ?? id);
}
