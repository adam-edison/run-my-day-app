import type { Page } from '@playwright/test';

export async function failNextRequest(page: Page, url: string): Promise<void> {
  await page.route(url, route => route.abort('internetdisconnected'), { times: 1 });
}
