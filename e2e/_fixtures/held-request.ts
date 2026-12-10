import assert from 'node:assert/strict';

import { expect, type Page, type Route } from '@playwright/test';

export async function holdNextRequest(page: Page, url: string): Promise<() => Promise<void>> {
  const requests: Route[] = [];
  await page.route(
    url,
    route => {
      requests.push(route);
    },
    { times: 1 }
  );

  async function releaseRequest(): Promise<void> {
    await expect.poll(() => requests.length).toBe(1);
    const [route] = requests;
    assert(route);
    await route.continue();
  }

  return releaseRequest;
}
