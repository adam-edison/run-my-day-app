import { randomUUID } from 'node:crypto';

import { expect, type Page, test } from '@playwright/test';

import { historyRow } from './history';
import { moveThroughHistoryByTab } from './history-focus';
import { readRowLines, scrollList } from './history-layout';
import type { LoggedRun } from './history-runs.domain';
import { addTask } from './routine-run';
import { checkScreen } from './screen-fit';

const CSRF_HEADERS = { 'x-csrf-token': 'orpc' };
const LOOP_COUNT = 999;

export async function checkRunsInHistory(page: Page, longName: string): Promise<void> {
  const list = page.getByRole('list', { name: 'History' });
  const lastLoop = page.getByRole('button', { name: `Loop ${LOOP_COUNT} of ${LOOP_COUNT}, 1 s` });
  await addShortRun(page);
  await addLongRun(page, longName);
  await addLoopedRun(page);
  await page.goto('/history');

  await checkScreen(page, 'an open run with one round of two steps', async () => {
    await historyRow(page, { title: 'Tabata', change: 'Complete, 10 s' }).click();
    await expect(page.getByRole('button', { name: 'Rest, 5 s' })).toBeVisible();
  });

  await test.step('the row with the focus stays clear of the bars in an open run', () =>
    moveThroughHistoryByTab(page));
  await historyRow(page, { title: 'Tabata', change: 'Complete, 10 s' }).click();

  await checkScreen(page, 'an open run of the longest names on six levels', async () => {
    await historyRow(page, { title: longName, change: 'Stopped, 47 h 59 min' }).click();
    await list.getByRole('button', { name: /, 47 h 59 min$/, expanded: false }).click();
    await list.getByRole('button', { name: /, 47 h 59 min$/, expanded: false }).click();
    await expect(
      page.getByRole('button', { name: 'Loop 2 of 2, Stopped at 23 h 59 min' })
    ).toBeVisible();
  });

  await test.step('each level of an open run has one line without a gap between the rows', async () => {
    const rows = list.getByRole('listitem').filter({ hasNotText: /^\d+:\d\d/ });
    const lines = await readRowLines(rows);
    expect(lines.map(line => line.length)).toEqual([1, 2, 3, 4, 5, 6, 6]);
    lines.slice(1).forEach((line, index) =>
      lines[index]?.forEach(({ left, bottom }, level) => {
        expect(line[level]?.left).toBe(left);
        expect((line[level]?.top ?? Infinity) - bottom).toBeLessThanOrEqual(1);
      })
    );
  });

  await checkScreen(page, 'the details of a step of a run with every field', async () => {
    await page.getByRole('button', { name: 'Loop 1 of 2, 24 h' }).click();
    await expect(page.getByRole('dialog').getByRole('group', { name: 'Result' })).toBeAttached();
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'the details of a stopped step with every field', async () => {
    await page.getByRole('button', { name: 'Loop 2 of 2, Stopped at 23 h 59 min' }).click();
    const reason = page.getByRole('dialog').getByRole('group', { name: 'Reason' });
    await expect(reason.getByText("The view's time was up")).toBeAttached();
  });
  await page.keyboard.press('Escape');
  await historyRow(page, { title: longName, change: 'Stopped, 47 h 59 min' }).click();

  await test.step(`a run of ${LOOP_COUNT} loops draws only the rows near the screen`, async () => {
    await historyRow(page, { title: 'Jump', change: 'Complete, 16 min 39 s' }).click();
    await expect(page.getByRole('button', { name: `Loop 1 of ${LOOP_COUNT}, 1 s` })).toBeVisible();
    expect(await page.getByRole('listitem').count()).toBeLessThanOrEqual(45);
    await scrollList(list, LOOP_COUNT * 42);
    await expect(lastLoop).toBeInViewport();
    await scrollList(list, 0);
    await historyRow(page, { title: 'Jump', change: 'Complete, 16 min 39 s' }).click();
  });
}

export async function logRun(
  page: Page,
  { runId, source, outcome, steps }: LoggedRun
): Promise<void> {
  const startedAt = new Date().toISOString();
  const run = { runId, ...source };
  const stepRuns = steps.map(({ task, place, ...step }, position) => ({
    taskId: task.id,
    stepId: task.steps[0]?.id,
    startedAt,
    estimateSeconds: 60,
    outcome: 'done',
    pausedSeconds: 0,
    addedSeconds: 0,
    ...step,
    place: { position, routines: [], groups: [], loopNumber: 1, loopCount: 1, ...place },
  }));
  await postRun(page, 'start', { ...run, startedAt });
  await postRun(page, 'end', { ...run, endedAt: startedAt, outcome, stepRuns });
}

async function addShortRun(page: Page): Promise<void> {
  const groups = [{ id: randomUUID(), name: 'Set', roundNumber: 1, roundCount: 1 }];
  const steps = ['Work', 'Rest'].map(title => ({ title, estimateSeconds: 5 }));
  const task = await addTask(page, { title: 'Tabata', steps });
  const [work, rest] = task.steps;
  const step = { place: { entryKey: 'tabata', groups }, realSeconds: 5 };
  await logRun(page, {
    runId: randomUUID(),
    source: { taskId: task.id },
    outcome: 'complete',
    steps: [work, rest].map(only => ({ ...step, task: { ...task, steps: [only!] } })),
  });
}

async function addLongRun(page: Page, longName: string): Promise<void> {
  const task = await addTask(page, {
    title: longName,
    steps: [{ title: longName, estimateSeconds: 43_200, loopCount: 2 }],
  });
  const groups = [1, 2].map(() => ({
    id: randomUUID(),
    name: longName,
    roundNumber: 998,
    roundCount: 999,
  }));
  const routines = [{ key: 'inner', name: longName }];
  const place = { entryKey: 'long', routines, groups, loopCount: 2 };
  await logRun(page, {
    runId: randomUUID(),
    source: { routineId: randomUUID(), routineName: longName },
    outcome: 'incomplete',
    steps: [
      {
        task,
        place: { ...place, loopNumber: 1 },
        realSeconds: 86_400,
        pausedSeconds: 86_399,
        addedSeconds: 43_200,
      },
      {
        task,
        place: { ...place, loopNumber: 2 },
        realSeconds: 86_340,
        pausedSeconds: 86_399,
        addedSeconds: 43_200,
        outcome: 'interrupted',
        stopReason: 'viewTimeUp',
      },
    ],
  });
}

async function addLoopedRun(page: Page): Promise<void> {
  const steps = [{ title: 'Jump', estimateSeconds: 1, loopCount: LOOP_COUNT }];
  const task = await addTask(page, { title: 'Jump', steps });
  await logRun(page, {
    runId: randomUUID(),
    source: { taskId: task.id },
    outcome: 'complete',
    steps: Array.from({ length: LOOP_COUNT }, (_, index) => ({
      task,
      place: { entryKey: 'jump', loopNumber: index + 1, loopCount: LOOP_COUNT },
      realSeconds: 1,
    })),
  });
}

async function postRun(page: Page, moment: 'start' | 'end', data: object): Promise<void> {
  await page.request.post(`/api/activity-log/routine-runs/${moment}`, {
    data,
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
}
