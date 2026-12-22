import type { Page } from '@playwright/test';

import {
  countTextLines,
  hasLevelCenters,
  isBoxAbove,
  isBoxLeftOf,
  isBoxWithin,
  isInsideScreen,
  isPageInsideScreenWidth,
} from './boxes';
import type { TaskRowLayout, TaskRowParts } from './layout.domain';

export async function readTaskRowLayout(
  page: Page,
  { row, lines }: TaskRowParts
): Promise<TaskRowLayout> {
  const parts = lines.flat();
  const rowBox = await row.boundingBox();
  const lineBoxes = await Promise.all(
    lines.map(line => Promise.all(line.map(part => part.boundingBox())))
  );
  const lineCounts = await Promise.all(parts.map(countTextLines));

  return {
    isRowOnScreen: await isInsideScreen(page, row),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    arePartsInsideRow: lineBoxes.flat().every(box => isBoxWithin(box, rowBox)),
    arePartsSideBySide: lineBoxes.every(boxes =>
      boxes.slice(1).every((right, index) => isBoxLeftOf(boxes[index] ?? null, right))
    ),
    areLinePartsCentered: lineBoxes.every(hasLevelCenters),
    areLinesStacked: lineBoxes
      .slice(1)
      .every((lower, index) => isBoxAbove(lineBoxes[index]?.[0] ?? null, lower[0] ?? null)),
    isEachPartOnOneLine: lineCounts.every(count => count <= 1),
  };
}
