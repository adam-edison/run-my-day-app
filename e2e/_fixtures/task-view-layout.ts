import type { Page } from '@playwright/test';

import {
  countTextLines,
  hasNoOverlaps,
  isEachInside,
  isInsideScreen,
  isPageInsideScreenWidth,
} from './boxes';
import type { TaskViewsLayout, TaskViewsParts } from './layout.domain';

export async function readTaskViewsLayout(
  page: Page,
  { parts, list, rows }: TaskViewsParts
): Promise<TaskViewsLayout> {
  const boxes = await Promise.all(parts.map(part => part.boundingBox()));
  const onScreen = await Promise.all(parts.map(part => isInsideScreen(page, part)));
  const rowList = await rows.all();
  const rowLineCounts = await Promise.all(rowList.map(countTextLines));

  return {
    arePartsOnScreen: onScreen.every(Boolean),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    arePartsApart: hasNoOverlaps(boxes),
    isEachViewRowOnOneLine: rowLineCounts.every(count => count === 1),
    areViewRowsInsideTheList: await isEachInside(rows, list),
  };
}

export async function createTaskView(page: Page, name: string, filter: unknown): Promise<void> {
  const headers = { 'X-CSRF-Token': 'orpc' };
  const created = await page.request.post('/api/task-views', { headers, data: { name } });
  const { id } = (await created.json()) as { id: string };
  const data = { name, filter, sorts: [] };
  const updated = await page.request.patch(`/api/task-views/${id}`, { headers, data });

  if (!updated.ok()) {
    throw new Error(`The server refused the task view "${name}" with ${updated.status()}`);
  }
}
