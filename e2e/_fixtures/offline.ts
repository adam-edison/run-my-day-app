import type { Page } from '@playwright/test';

import type { ServerTask } from './offline.domain';

const csrf = { 'X-CSRF-Token': 'orpc' };

export async function readServerTasks(page: Page): Promise<ServerTask[]> {
  const response = await page.request.get('/api/tasks', { headers: csrf });
  return (await response.json()) as ServerTask[];
}
