import type { Locator, Page } from '@playwright/test';

import type { InboxRowParts } from './inbox-layout';

const csrf = { 'X-CSRF-Token': 'orpc' };

export interface ListedTask {
  title: string;
  status: string;
}

export interface NewTaskFields {
  status?: string;
  due?: { date: string; time: string } | null;
}

export async function createTaskThroughApi(
  page: Page,
  title: string,
  { status = 'inbox', due = null }: NewTaskFields = {}
): Promise<string> {
  const answer = await page.request.post('/api/tasks', {
    headers: csrf,
    data: { title, status, due },
    failOnStatusCode: true,
  });
  const { id } = (await answer.json()) as { id: string };
  return id;
}

export async function deleteTaskThroughApi(page: Page, id: string): Promise<void> {
  await page.request.delete(`/api/tasks/${id}`, { headers: csrf, failOnStatusCode: true });
}

export async function acceptThroughApi(page: Page, id: string): Promise<void> {
  await page.request.post(`/api/tasks/${id}/review`, {
    headers: csrf,
    data: { review: { action: 'accept' } },
    failOnStatusCode: true,
  });
}

export async function listTasksThroughApi(page: Page): Promise<ListedTask[]> {
  const answer = await page.request.get('/api/tasks', { headers: csrf });
  return (await answer.json()) as ListedTask[];
}

export async function openInbox(page: Page): Promise<void> {
  const viewTitle = page.getByRole('button', { name: /^View, / });
  await page
    .getByRole('button', { name: /^(View, .*|All tasks)$/ })
    .first()
    .waitFor();

  if (await viewTitle.isVisible()) {
    await viewTitle.click();
  }

  await page.getByRole('button', { name: 'Inbox', exact: true }).click();
}

export async function openAllTasks(page: Page): Promise<void> {
  const viewTitle = page.getByRole('button', { name: /^View, / });
  await page
    .getByRole('button', { name: /^(View, .*|All tasks)$/ })
    .first()
    .waitFor();

  if (await viewTitle.isVisible()) {
    await viewTitle.click();
  }

  await page.getByRole('button', { name: 'All tasks', exact: true }).click();
}

export function toInboxRowParts(row: Locator, title: string): InboxRowParts {
  return {
    row,
    parts: [
      row.getByRole('link', { name: title, exact: true }),
      row.getByRole('button', { name: `Accept ${title}` }),
      row.getByRole('button', { name: `More actions for ${title}` }),
    ],
  };
}
