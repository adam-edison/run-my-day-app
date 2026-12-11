import type { Page, Route } from '@playwright/test';

export async function holdNextRequest(page: Page, url: string): Promise<() => Promise<void>> {
  const heldRequest = Promise.withResolvers<Route>();
  await page.route(url, heldRequest.resolve, { times: 1 });

  async function releaseRequest(): Promise<void> {
    const route = await heldRequest.promise;
    await route.continue();
  }

  return releaseRequest;
}
