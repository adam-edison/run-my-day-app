import type { Locator, Page } from '@playwright/test';

import type { Box } from './layout.domain';

export function hasLevelCenters(boxes: (Box | null)[]): boolean {
  const centers = boxes.map(box => (box === null ? Number.NaN : box.y + box.height / 2));
  return centers.every(center => Math.abs(center - (centers[0] ?? Number.NaN)) <= 2);
}

export function isBoxLeftOf(left: Box | null, right: Box | null): boolean {
  return left !== null && right !== null && left.x + left.width <= right.x;
}

export async function isInsideScreen(page: Page, locator: Locator): Promise<boolean> {
  const box = await locator.boundingBox();
  const size = page.viewportSize();
  return box !== null && size !== null && isBoxInside(box, { x: 0, y: 0, ...size });
}

export function isBoxWithin(inner: Box | null, outer: Box | null): boolean {
  return inner !== null && outer !== null && isBoxInside(inner, outer);
}

export function isBoxAbove(upper: Box | null, lower: Box | null): boolean {
  return upper !== null && lower !== null && upper.y + upper.height <= lower.y;
}

export function hasNoOverlaps(boxes: (Box | null)[]): boolean {
  return boxes.every((box, index) =>
    boxes.slice(index + 1).every(other => box !== null && other !== null && !isOverlap(box, other))
  );
}

function isBoxInside(inner: Box, outer: Box): boolean {
  const isLeftInside = inner.x >= outer.x && inner.y >= outer.y;
  const isRightInside = inner.x + inner.width <= outer.x + outer.width;
  return isLeftInside && isRightInside && inner.y + inner.height <= outer.y + outer.height;
}

function isOverlap(first: Box, second: Box): boolean {
  const isAcross = first.x < second.x + second.width && second.x < first.x + first.width;
  return isAcross && first.y < second.y + second.height && second.y < first.y + first.height;
}
