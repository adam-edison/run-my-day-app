import type { Locator } from '@playwright/test';

export async function bottomEdge(locator: Locator): Promise<number> {
  const box = await locator.boundingBox();
  return box === null ? 0 : box.y + box.height;
}
