import type { Page } from '@playwright/test';

import {
  countTextLines,
  hasNoOverlaps,
  isEachInside,
  isInsideScreen,
  isPageInsideScreenWidth,
} from './boxes';
import type { TaskViewsLayout, TaskViewsParts } from './layout.domain';

export const viewsLaidOut = {
  arePartsOnScreen: true,
  isPageInsideScreenWidth: true,
  arePartsApart: true,
  isEachViewRowOnOneLine: true,
  areViewRowsApart: true,
  areViewRowsInsideTheList: true,
};

export async function readTaskViewsLayout(
  page: Page,
  { parts, list, rows }: TaskViewsParts
): Promise<TaskViewsLayout> {
  const boxes = await Promise.all(parts.map(part => part.boundingBox()));
  const onScreen = await Promise.all(parts.map(part => isInsideScreen(page, part)));
  const rowList = await rows.all();
  const rowLineCounts = await Promise.all(rowList.map(countTextLines));
  const rowBoxes = await Promise.all(rowList.map(row => row.boundingBox()));

  return {
    arePartsOnScreen: onScreen.every(Boolean),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    arePartsApart: hasNoOverlaps(boxes),
    isEachViewRowOnOneLine: rowLineCounts.every(count => count === 1),
    areViewRowsApart: hasNoOverlaps(rowBoxes),
    areViewRowsInsideTheList: await isEachInside(rows, list),
  };
}
