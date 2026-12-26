import type { Page } from '@playwright/test';

export async function blockChangeStream(page: Page): Promise<void> {
  await page.route('**/rpc/deviceSync/watchChanges', route => route.abort('internetdisconnected'));
}
