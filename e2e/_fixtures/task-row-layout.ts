import type { Locator, Page } from '@playwright/test';

import {
  countTextLines,
  hasLevelCenters,
  hasNoOverlaps,
  isBoxWithin,
  isInsideScreen,
  isPageInsideScreenWidth,
} from './boxes';
import type { CrowdedTaskRowLayout, CrowdedTaskRowParts } from './layout.domain';

export async function readCrowdedTaskRowLayout(
  page: Page,
  { row, parts }: CrowdedTaskRowParts
): Promise<CrowdedTaskRowLayout> {
  const rowBox = await row.boundingBox();
  const boxes = await Promise.all(parts.map(part => part.boundingBox()));
  const lineCounts = await Promise.all(parts.map(countTextLines));

  return {
    isRowOnScreen: await isInsideScreen(page, row),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    arePartsInsideRow: boxes.every(box => isBoxWithin(box, rowBox)),
    arePartsApart: hasNoOverlaps(boxes),
    isEachPartOnOneLine: lineCounts.every(count => count <= 1),
  };
}

export async function isLevelWithRow(row: Locator, part: Locator): Promise<boolean> {
  const boxes = await Promise.all([row.boundingBox(), part.boundingBox()]);
  return hasLevelCenters(boxes);
}
