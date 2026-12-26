import { randomUUID } from 'node:crypto';

import type { Locator, Page } from '@playwright/test';

import { expect } from './test-with-server';

export function notesRow(page: Page): Locator {
  return page.getByRole('button', { name: /^Notes, / });
}

export function notesField(page: Page): Locator {
  return page.getByPlaceholder('Write notes in Markdown');
}

export function commentField(page: Page): Locator {
  return page.getByPlaceholder('Write a comment in Markdown');
}

export function commentRows(page: Page): Locator {
  return page.getByRole('group', { name: 'Comments' }).getByRole('listitem');
}

export async function openNotesPage(page: Page): Promise<void> {
  await notesRow(page).click();
  await expect(page).toHaveURL(/\/notes$/);
}

export async function leaveNotesPage(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Back to the task' }).click();
  await expect(page).not.toHaveURL(/\/notes$/);
}

export async function expectSavedNotes(page: Page, text: string): Promise<void> {
  await expect
    .poll(async () => {
      const response = await page.request.get('/api/tasks', {
        headers: { 'x-csrf-token': 'orpc' },
      });
      const tasks: { notes: string }[] = await response.json();
      return tasks.map(task => task.notes);
    })
    .toContainEqual(expect.stringContaining(text));
}

export async function addCommentThroughApi(page: Page, text: string): Promise<void> {
  const [, taskId] = /\/tasks\/([^/]+)\/notes$/.exec(page.url()) ?? [];
  await page.request.post(`/api/tasks/${taskId}/comments`, {
    headers: { 'x-csrf-token': 'orpc' },
    data: { operationId: randomUUID(), text },
    failOnStatusCode: true,
  });
}

export async function writeComment(page: Page, text: string): Promise<void> {
  await page.getByRole('button', { name: 'Add comment', exact: true }).click();
  await expect(commentField(page)).toBeFocused();
  await commentField(page).fill(text);
  await commentField(page).press('Escape');
  await expect(commentRows(page).first()).toHaveText(/^[A-Z][a-z]{2} \d{1,2}/);
}
