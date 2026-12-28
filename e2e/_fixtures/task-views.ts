import type { Page } from '@playwright/test';

const headers = { 'X-CSRF-Token': 'orpc' };

export async function createEmptyTaskView(page: Page, name: string): Promise<void> {
  await page.request.post('/api/task-views', { headers, data: { name }, failOnStatusCode: true });
}
