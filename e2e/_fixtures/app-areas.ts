import type { Locator } from '@playwright/test';

import { hasLevelCenters, isBoxLeftOf } from './boxes';

export async function isLevelLeftOf(left: Locator, right: Locator): Promise<boolean> {
  const boxes = await Promise.all([left.boundingBox(), right.boundingBox()]);
  return isBoxLeftOf(boxes[0], boxes[1]) && hasLevelCenters(boxes);
}
