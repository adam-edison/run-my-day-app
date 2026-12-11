import type { Page, Route } from '@playwright/test';

export async function holdNextRequest(page: Page, url: string): Promise<() => Promise<void>> {
  const heldRequest = Promise.withResolvers<Route>();
  await page.route(url, heldRequest.resolve, { times: 1 });
  return releaseRequest.bind(undefined, heldRequest.promise);
}

async function releaseRequest(heldRequest: Promise<Route>): Promise<void> {
  const route = await heldRequest;
  await route.continue();
}
