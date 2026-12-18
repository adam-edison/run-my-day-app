import type { Page } from '@playwright/test';

import { hasNoOverlaps, isTextWholeOnOneLine } from './boxes';
import type { RoutineHeaderLayout, RoutineHeaderParts } from './routine-layout.domain';

export async function readRoutineHeaderLayout(
  page: Page,
  { heading, summary, field }: RoutineHeaderParts
): Promise<RoutineHeaderLayout> {
  const parts = [heading, summary, field];
  const boxes = await Promise.all(parts.map(part => part.boundingBox()));
  const width = page.viewportSize()?.width ?? 0;

  return {
    arePartsInsideScreenWidth: boxes.every(
      box => box !== null && box.x >= 0 && box.x + box.width <= width
    ),
    arePartsApart: hasNoOverlaps(boxes),
    isHintWhole: await isTextWholeOnOneLine(field),
  };
}
