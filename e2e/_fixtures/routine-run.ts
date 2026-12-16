import { expect, type Locator, type Page } from '@playwright/test';

import { fillNewAccount } from './account';
import { hasNoOverlaps, isEachInside, isInsideScreen, isPageInsideScreenWidth } from './boxes';
import type { CreatedTask, RunScreenLayout, TaskSetup } from './routine-run.domain';

const CSRF_HEADERS = { 'x-csrf-token': 'orpc' };

export async function createAccount(page: Page, email: string): Promise<void> {
  const account = { name: 'Ada', email, password: 'a-long-test-password' };
  await page.goto('/create-account');
  await fillNewAccount(page, account);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByLabel('Task title')).toBeVisible();
}

export async function addTask(page: Page, setup: TaskSetup): Promise<CreatedTask> {
  const created = await page.request.post('/api/tasks', {
    data: { title: setup.title },
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
  const task: CreatedTask = await created.json();
  const [firstStep] = task.steps;
  const steps = setup.steps?.map((step, index) => ({
    ...(index === 0 ? { id: firstStep?.id } : {}),
    ...step,
  }));
  const updated = await page.request.patch(`/api/tasks/${task.id}`, {
    data: {
      title: setup.title,
      steps: steps ?? [{ id: firstStep?.id, title: setup.title, estimateSeconds: 300 }],
      due: setup.due ?? null,
      repeat: setup.repeat ?? null,
      ...(setup.status === undefined ? {} : { status: setup.status }),
    },
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
  const saved: { task: CreatedTask } = await updated.json();
  return saved.task;
}

export async function addRoutine(page: Page, name: string, tasks: CreatedTask[]): Promise<string> {
  const created = await page.request.post('/api/routines', {
    data: { name },
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
  const routine: { id: string } = await created.json();
  await page.request.patch(`/api/routines/${routine.id}`, {
    data: { name, entries: tasks.map(task => ({ taskId: task.id })) },
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
  return routine.id;
}

export async function markFirstStepDone(page: Page, task: CreatedTask): Promise<void> {
  const [step] = task.steps;
  await page.request.post(`/api/tasks/${task.id}/steps/${step?.id ?? ''}/done`, {
    data: { timeSpentSeconds: 60 },
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
}

export async function readTaskStatus(page: Page, task: CreatedTask): Promise<string> {
  const response = await page.request.get(`/api/tasks/${task.id}`, {
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
  const body: { status: string } = await response.json();
  return body.status;
}

export async function readTimesSpent(page: Page, task: CreatedTask): Promise<(number | null)[]> {
  const response = await page.request.get(`/api/tasks/${task.id}`, {
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
  const body: { steps: { timeSpentSeconds: number | null }[] } = await response.json();
  return body.steps.map(step => step.timeSpentSeconds);
}

export async function readDueDate(page: Page, task: CreatedTask): Promise<string | null> {
  const response = await page.request.get(`/api/tasks/${task.id}`, {
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
  const body: { due: { date: string } | null } = await response.json();
  return body.due?.date ?? null;
}

export async function startRoutine(page: Page, name: string): Promise<void> {
  await page.goto('/routines');
  await page.getByRole('button', { name: `Start ${name}` }).click();
}

export async function readRunScreenLayout(page: Page): Promise<RunScreenLayout> {
  const step = page.getByRole('heading', { level: 2 }).first();
  const parts: Locator[] = [
    page.getByText(/^Step \d+ of \d+$/),
    step,
    page.getByRole('timer', { name: 'Time left' }),
    page.getByRole('button', { name: 'Done', exact: true }),
  ];
  const side = page
    .getByRole('region', { name: 'Up next' })
    .or(page.getByRole('list', { name: 'Steps in this run' }));
  const allParts = [...parts, side];
  const boxes = await Promise.all(allParts.map(part => part.boundingBox()));
  const onScreen = await Promise.all(parts.map(part => isInsideScreen(page, part)));
  const card = page.getByRole('region', { name: 'Current step' });

  return {
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    arePartsOnScreen: onScreen.every(Boolean),
    arePartsApart: hasNoOverlaps(boxes),
    areTextsInsideTheirCards: await isEachInside(card.getByText(/./), card),
  };
}

export async function deleteTask(page: Page, task: CreatedTask): Promise<void> {
  await page.request.delete(`/api/tasks/${task.id}`, {
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
}

export async function failNextRequest(page: Page, url: string): Promise<void> {
  await page.route(url, route => route.abort('internetdisconnected'), { times: 1 });
}
