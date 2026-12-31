import { expect, type Page } from '@playwright/test';

import { createManualView } from './manual-views';
import { addRoutine, addTask, startRoutine } from './routine-run';
import { openAddPicker } from './routines';
import { checkScreen } from './screen-fit';

export async function checkViewsInRoutine(page: Page, longName: string): Promise<void> {
  const viewId = await createManualView(page, longName, []);
  await createManualView(page, 'Home', []);
  const routineId = await addRoutine(page, 'Views only', [{ taskViewId: viewId }]);
  const picker = page.getByRole('dialog', { name: 'Add to Views only' });

  await checkScreen(page, 'a routine with a view that has a long name', async () => {
    await page.goto(`/routines/${routineId}`);
    const row = page.getByRole('link', { name: `${longName}, Task view` });
    await expect(row).toBeVisible();
  });

  await checkScreen(page, 'the views in the page to add to a routine', async () => {
    await openAddPicker(page);
    await expect(picker.getByText('Task views', { exact: true })).toBeAttached();
    await page.getByRole('combobox', { name: 'Task, routine, or view' }).fill(longName);
    await expect(picker.getByRole('option', { name: `Add ${longName}` })).toBeVisible();
  });

  await checkScreen(page, 'the Tasks page opened from the row of a view', async () => {
    await page.keyboard.press('Escape');
    await page.getByRole('link', { name: `${longName}, Task view` }).click();
    await expect(page.getByRole('button', { name: `View, ${longName}` })).toBeVisible();
  });
}

export async function checkTooLongStepInRoutine(page: Page, longName: string): Promise<void> {
  await addTask(page, {
    title: longName,
    status: 'ready',
    steps: [{ title: longName, estimateSeconds: 86_400 }],
  });
  const bed = await addTask(page, { title: 'Make bed', status: 'ready' });
  const taskViewId = await addLimitedView(page, longName);
  await addRoutine(page, 'Long step', [{ taskViewId }, bed]);
  const row = page.getByRole('link', { name: /, Task view, 1 step won't fit/ });
  const unfinished = page.getByRole('list', { name: 'Not finished' });

  await checkScreen(page, 'a routine with a view whose step does not fit', async () => {
    await page.goto('/routines');
    await page.getByRole('link', { name: 'Long step' }).click();
    await expect(row).toBeVisible();
  });

  await checkScreen(page, 'a step that needs more time than its view has', async () => {
    await startRoutine(page, 'Long step');
    const line = page.getByRole('group', { name: /ends in less than 1 min, this needs 24 h$/ });
    await expect(line).toBeVisible();
  });

  await checkScreen(page, 'the message about a step that its view stopped', async () => {
    await page.clock.fastForward('01:01');
    await expect(page.getByText(/^Stopped "/).filter({ visible: true })).toBeVisible();
  });

  await checkScreen(page, 'the last page of a run with a step that is not finished', async () => {
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(unfinished.getByText(longName)).toBeVisible();
  });
}

async function addLimitedView(page: Page, title: string): Promise<string> {
  const condition = { type: 'condition', property: 'title', operator: 'is', value: title };
  const response = await page.request.post('/api/task-views', {
    headers: { 'X-CSRF-Token': 'orpc' },
    data: {
      name: `Limit ${title}`.slice(0, 200).trim(),
      filter: { type: 'group', match: 'all', conditions: [condition] },
      sorts: [],
      limit: { unit: 'minutes', count: 1 },
    },
    failOnStatusCode: true,
  });
  const { id } = (await response.json()) as { id: string };
  return id;
}
