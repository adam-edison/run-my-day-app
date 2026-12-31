import { randomUUID } from 'node:crypto';

import { expect, type Locator, type Page } from '@playwright/test';
import type { RunningDevice } from '@run-my-day/core/running-device';

import type {
  ArchivableTask,
  CreatedTask,
  IncludedRoutine,
  IncludedView,
  RoutineSetup,
  SavedTask,
  TaskSetup,
} from './routine-run.domain';

const CSRF_HEADERS = { 'x-csrf-token': 'orpc' };

export async function addTask(page: Page, setup: TaskSetup): Promise<CreatedTask> {
  const created = await page.request.post('/api/tasks', {
    data: { title: setup.title },
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
  const task: CreatedTask = await created.json();
  return saveTask(page, task, setup);
}

export async function saveTask(
  page: Page,
  task: CreatedTask,
  setup: TaskSetup
): Promise<CreatedTask> {
  const [firstStep] = task.steps;
  const steps = setup.steps?.map((step, index) => ({
    ...(index === 0 ? { id: firstStep?.id } : {}),
    ...step,
  }));
  const updated = await page.request.patch(`/api/tasks/${task.id}`, {
    data: {
      title: setup.title,
      steps: steps ?? [{ id: firstStep?.id, title: setup.title, estimateSeconds: 300 }],
      ...(setup.groups === undefined ? {} : { groups: setup.groups }),
      due: setup.due ?? null,
      repeat: setup.repeat ?? null,
      ...(setup.status === undefined ? {} : { status: setup.status }),
      ...(setup.priority === undefined ? {} : { priority: setup.priority }),
      ...(setup.notes === undefined ? {} : { notes: setup.notes }),
      extraCompletions: setup.extraCompletions,
    },
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
  const saved: { task: CreatedTask } = await updated.json();
  return saved.task;
}

export async function addRoutine(
  page: Page,
  name: string,
  contents: (CreatedTask | IncludedRoutine | IncludedView)[]
): Promise<string> {
  const created = await page.request.post('/api/routines', {
    data: { name },
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
  const routine: { id: string } = await created.json();
  await saveRoutine(page, { id: routine.id, name, contents });
  return routine.id;
}

export async function readTask(page: Page, task: CreatedTask): Promise<SavedTask> {
  const response = await page.request.get(`/api/tasks/${task.id}`, {
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
  return response.json();
}

export async function startRoutine(page: Page, name: string): Promise<void> {
  await page.goto('/routines');
  await page.getByRole('button', { name: `Start ${name}` }).click();
}

export async function pauseMoreRuns(page: Page, routineNames: string[]): Promise<void> {
  const answer = await page.request.get('/api/running-device', { headers: CSRF_HEADERS });
  const { runningDevice } = (await answer.json()) as { runningDevice: RunningDevice };
  const now = Date.now();
  const [run] = runningDevice.runs;
  const added = routineNames.map((routineName, index) => ({
    ...run!,
    runId: randomUUID(),
    name: routineName,
    pausedAt: now + index,
  }));
  const data = {
    ...runningDevice,
    savedAt: now,
    runs: [...runningDevice.runs, ...added],
  };
  await page.request.put('/api/running-device', {
    headers: CSRF_HEADERS,
    data,
    failOnStatusCode: true,
  });
}

export async function openRunSteps(page: Page): Promise<Locator> {
  const steps = page.getByRole('list', { name: 'Steps in this run' });
  await findNextStep(page).click();
  await expect(steps).toBeVisible();
  return steps;
}

export async function archiveTask(page: Page, task: CreatedTask): Promise<void> {
  const response = await page.request.get(`/api/tasks/${task.id}`, {
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
  const saved: ArchivableTask = await response.json();
  await page.request.patch(`/api/tasks/${task.id}`, {
    data: {
      title: saved.title,
      steps: saved.steps.map(({ id, title, estimateSeconds }) => ({ id, title, estimateSeconds })),
      due: saved.due,
      repeat: saved.repeat,
      status: 'archived',
    },
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
}

async function saveRoutine(page: Page, { id, name, contents }: RoutineSetup): Promise<void> {
  await page.request.patch(`/api/routines/${id}`, {
    data: { name, entries: contents.map(toEntryRequest) },
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
}

function toEntryRequest(content: CreatedTask | IncludedRoutine | IncludedView) {
  return 'id' in content ? { taskId: content.id } : content;
}

function findNextStep(page: Page): Locator {
  return page.getByRole('button', { name: /^(Next .+|All steps)$/ });
}
