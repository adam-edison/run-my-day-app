import { type APIRequestContext, type Page, request } from '@playwright/test';

import type { Account } from './account.domain';
import type { StepSeed } from './tasks.domain';

export async function addAndOpenTask(page: Page, title: string): Promise<void> {
  await page.getByLabel('Task title').fill(title);
  await page.getByLabel('Task title').press('Enter');
  await page.getByRole('link', { name: title, exact: true }).click();
}

export async function completeAllSteps(page: Page, status: string): Promise<void> {
  await page.getByRole('button', { name: `Status, ${status}` }).click();
  await page.getByRole('menuitem', { name: 'Done' }).click();
  await page.getByRole('button', { name: 'Complete all steps' }).click();
}

export async function openHistory(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Back to tasks' }).click();
  await page.getByRole('tablist', { name: 'Areas' }).getByRole('tab', { name: 'Progress' }).click();
}

export async function openPlan(page: Page): Promise<void> {
  await page.getByRole('tablist', { name: 'Areas' }).getByRole('tab', { name: 'Plan' }).click();
}

export async function createAccountWithTask(
  baseURL: string,
  account: Account,
  step: StepSeed
): Promise<void> {
  const headers = { Origin: baseURL, 'X-CSRF-Token': 'orpc' };
  const client = await request.newContext({ baseURL, extraHTTPHeaders: headers });
  try {
    await client.post('/api/auth/sign-up/email', { data: account, failOnStatusCode: true });
    await addTaskWithOneStep(client, step);
  } finally {
    await client.dispose();
  }
}

async function addTaskWithOneStep(client: APIRequestContext, step: StepSeed): Promise<void> {
  const created = await client.post('/api/tasks', {
    data: { title: step.title },
    failOnStatusCode: true,
  });
  const { id } = (await created.json()) as { id: string };
  const steps = [{ title: step.title, estimateSeconds: step.estimateSeconds }];
  await client.patch(`/api/tasks/${id}`, {
    data: { title: step.title, steps, due: null, repeat: null },
    failOnStatusCode: true,
  });
}
