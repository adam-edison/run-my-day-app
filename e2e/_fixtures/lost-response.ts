import type { Page, Route } from '@playwright/test';

export async function loseNextResponse(page: Page, url: string): Promise<void> {
  await page.route(url, sendAndLoseResponse, { times: 1 });
}

async function sendAndLoseResponse(route: Route): Promise<void> {
  await route.fetch();
  await route.abort('failed');
}
