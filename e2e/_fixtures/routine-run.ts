import type { Locator, Page } from '@playwright/test';

import {
  hasNoOverlaps,
  isEachInside,
  isEachInsideWidth,
  isInsideScreen,
  isPageInsideScreenWidth,
} from './boxes';
import type {
  ArchivableTask,
  CreatedTask,
  IncludedRoutine,
  RoutineSetup,
  RunScreenLayout,
  RunStepSheetLayout,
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
  contents: (CreatedTask | IncludedRoutine)[]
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

export async function saveRoutine(page: Page, { id, name, contents }: RoutineSetup): Promise<void> {
  await page.request.patch(`/api/routines/${id}`, {
    data: { name, entries: contents.map(toEntryRequest) },
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
}

export async function markFirstStepDone(page: Page, task: CreatedTask): Promise<void> {
  const [step] = task.steps;
  await page.request.post(`/api/tasks/${task.id}/steps/${step?.id ?? ''}/done`, {
    data: { timeSpentSeconds: 60 },
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
}

export async function readTask(page: Page, task: CreatedTask): Promise<SavedTask> {
  const response = await page.request.get(`/api/tasks/${task.id}`, {
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
  return response.json();
}

export function toTimesSpent(task: SavedTask): (number | null)[] {
  return task.steps.map(step => step.timeSpentSeconds);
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
    page.getByRole('timer'),
    page.getByRole('button', { name: 'Done', exact: true }),
  ];
  const side = page
    .getByRole('button', { name: /Up next|Last step/ })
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

export async function readRunStepSheetLayout(
  page: Page,
  routineName: string
): Promise<RunStepSheetLayout> {
  const sheet = page.getByRole('dialog', { name: `${routineName} steps` });
  const header = [
    sheet.getByRole('heading', { name: routineName }),
    sheet.getByRole('button', { name: 'Close steps' }),
    sheet.getByRole('progressbar', { name: 'Run progress' }),
  ];
  const sheetBox = await sheet.boundingBox();
  const size = page.viewportSize();
  const headerInside = await Promise.all(header.map(part => isEachInside(part, sheet)));

  return {
    isSheetFullScreen:
      sheetBox !== null &&
      size !== null &&
      (await isInsideScreen(page, sheet)) &&
      Math.abs(sheetBox.width - size.width) <= 1 &&
      Math.abs(sheetBox.height - size.height) <= 1,
    isHeaderInsideSheet: headerInside.every(Boolean),
    areRowTextsInsideSheetWidth: await isEachInsideWidth(
      sheet.getByRole('listitem').getByText(/./),
      sheet
    ),
  };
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

function toEntryRequest(content: CreatedTask | IncludedRoutine) {
  return 'routineId' in content ? { routineId: content.routineId } : { taskId: content.id };
}
