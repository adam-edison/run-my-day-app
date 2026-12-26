import type { Locator } from '@playwright/test';

export function readShownStyle(
  part: Locator,
  property: 'color' | 'backgroundColor'
): Promise<string> {
  return part.evaluate((element, name) => getComputedStyle(element)[name], property);
}
