import type { Locator, Page } from '@playwright/test';

export async function bottomEdge(locator: Locator): Promise<number> {
  const box = await locator.boundingBox();
  return box === null ? 0 : box.y + box.height;
}

export async function rightEdge(locator: Locator): Promise<number> {
  const box = await locator.boundingBox();
  return box === null ? Number.POSITIVE_INFINITY : box.x + box.width;
}

export async function scrollToEndAndMeasureGap(
  page: Page,
  upper: Locator,
  lower: Locator
): Promise<number> {
  await page.mouse.wheel(0, 5000);
  const upperBox = await upper.boundingBox();
  const lowerBox = await lower.boundingBox();
  const width = page.viewportSize()?.width ?? 0;
  const isUpperOnScreen = upperBox !== null && upperBox.x >= 0 && upperBox.x < width;

  return isUpperOnScreen && lowerBox !== null ? lowerBox.y - (upperBox.y + upperBox.height) : 0;
}
